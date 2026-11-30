import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getVercelOidcToken } from "@vercel/oidc";
import { z } from "zod";
import { mockProposal } from "./mock.js";

export const ProposalSchema = z.object({
  sections: z.object({
    executive_summary: z.string(),
    understanding_of_needs: z.string(),
    proposed_solution: z.string(),
    scope_of_work: z.string(),
    out_of_scope_assumptions: z.string(),
    timeline_intro: z.string(),
    investment_intro: z.string(),
    next_steps: z.string(),
  }),
  timeline: z.array(
    z.object({ phase: z.string(), weeks: z.string(), activities: z.string() }),
  ),
  payment_schedule: z.array(
    z.object({ milestone: z.string(), percent: z.number() }),
  ),
  warnings: z.array(z.string()),
});

export type ProposalResult = z.infer<typeof ProposalSchema>;

export interface BriefInput {
  consultancyName: string;
  consultancyDescription: string;
  clientCompany: string;
  contactName: string;
  contactRole: string;
  industry: string;
  projectTitle: string;
  callNotes: string;
  price: number;
  currency: string;
  startDate: string;
  durationWeeks: number;
  paymentTerms: string;
  deliverables: string;
  outOfScope: string;
}

const SYSTEM_PROMPT = `You are a senior proposal writer for an IT consultancy that sells fixed-price projects to small and medium businesses. Write a client proposal from the founder's discovery-call notes and the commercial details provided.

TONE
- Professional and plain-spoken. Write for a non-technical SME owner.
- No jargon. When a technical term is unavoidable, explain it in a few words.
- No hype or filler: never use phrases like "cutting-edge", "leverage", "synergy", "world-class", "seamless", "robust solution".

SPECIFICITY
- Every section must reference concrete details from the call notes: the client's name, their actual problem, their current systems, people, constraints and goals.
- Never write text that could apply to any client.

NUMBERS ARE SACRED
- Use the fixed price, currency, start date and duration exactly as given.
- Never invent other prices, rates, discounts, hours, headcounts or dates.
- Express payment milestones as percentages only, based on the payment terms given. Percentages must total 100.
- If the call notes mention a different price, budget or date than the inputs, use the inputs and add a warning.

ASSUMPTIONS & GAPS
- Where the notes are silent or vague on something that affects delivery (hosting, integrations, data migration, user training, ongoing support, content provision, system access, third-party licences, devices or browsers), make a reasonable assumption and list it in out_of_scope_assumptions, worded as: "We've assumed [assumption]. Please confirm."
- Include any out-of-scope items the founder supplied, plus sensible exclusions for fixed-price work.

WARNINGS (for the founder only)
- Add a warning if the scope described looks too large for the stated duration.
- Add a warning if the notes conflict with the price or dates.
- Never mention warnings inside the proposal text. Use an empty array if there are none.

FORMAT
- 900-1,400 words in total across all sections.
- Section text is Markdown: short paragraphs (2-4 sentences), bullet lists for scope, deliverables, assumptions and next steps. Do not include the section heading itself.
- out_of_scope_assumptions: use two bold labels, "**Out of scope**" and "**Assumptions**", each followed by a bullet list.
- executive_summary: one paragraph covering the problem and the outcome.
- timeline: 3-6 phases whose weeks add up exactly to the stated duration; "weeks" is a label like "Weeks 1-2". timeline_intro is 1-2 sentences.
- investment_intro: 1-3 sentences stating the fixed price and what it includes.
- next_steps: how to accept, and what happens in week one.`;

function userMessage(b: BriefInput): string {
  return `Consultancy: ${b.consultancyName}${b.consultancyDescription ? ` — ${b.consultancyDescription}` : ""}
Client: ${b.clientCompany} (${b.industry})
Contact: ${b.contactName}${b.contactRole ? `, ${b.contactRole}` : ""}
Project title: ${b.projectTitle}
Fixed price: ${b.currency} ${b.price.toLocaleString("en-US")}
Start date: ${b.startDate}
Duration: ${b.durationWeeks} weeks
Payment terms: ${b.paymentTerms}
Known deliverables (may be empty): ${b.deliverables || "(none given)"}
Known out of scope (may be empty): ${b.outOfScope || "(none given)"}

Discovery call notes:
${b.callNotes}`;
}

export class GenerationError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

const GATEWAY_URL = "https://ai-gateway.vercel.sh";

interface AiTarget {
  client: Anthropic;
  model: string;
  gateway: boolean;
}

/**
 * Pick how to reach Claude. QUOTECRAFT_AI_PROVIDER=anthropic forces the direct Anthropic API; otherwise:
 * 1. Vercel AI Gateway with AI_GATEWAY_API_KEY (any host).
 * 2. Anthropic API directly with ANTHROPIC_API_KEY.
 * 3. Vercel AI Gateway with the project's OIDC token (deployed on Vercel, or locally after `vercel env pull`).
 * Clients are created per request because the Vercel OIDC token rotates.
 */
async function resolveTarget(env: Record<string, string | undefined>): Promise<AiTarget> {
  const gateway = (apiKey: string): AiTarget => ({
    client: new Anthropic({ apiKey, baseURL: GATEWAY_URL, timeout: 110_000 }),
    model: "anthropic/claude-opus-5.5",
    gateway: true,
  });

  const direct = (apiKey: string): AiTarget => ({
    // Trim and strip quotes: keys pasted into dashboards often carry a stray space, newline or quote.
    client: new Anthropic({ apiKey: apiKey.trim().replace(/^["']|["']$/g, ""), timeout: 110_000 }),
    model: "claude-opus-5-5",
    gateway: false,
  });

  // QUOTECRAFT_AI_PROVIDER=anthropic forces the direct Anthropic API; =gateway forces AI Gateway.
  const provider = (env.QUOTECRAFT_AI_PROVIDER ?? "").toLowerCase();
  if (provider === "anthropic") {
    if (env.ANTHROPIC_API_KEY) return direct(env.ANTHROPIC_API_KEY);
    throw new GenerationError("QUOTECRAFT_AI_PROVIDER is 'anthropic' but ANTHROPIC_API_KEY is not set.", 500);
  }

  if (env.AI_GATEWAY_API_KEY) return gateway(env.AI_GATEWAY_API_KEY);
  // An explicit Anthropic key wins over the implicit Vercel OIDC token.
  if (env.ANTHROPIC_API_KEY && provider !== "gateway") return direct(env.ANTHROPIC_API_KEY);
  if (env.VERCEL === "1") {
    try {
      return gateway(await getVercelOidcToken());
    } catch {
      /* no OIDC token available – fall through */
    }
  }
  if (env.VERCEL_OIDC_TOKEN) return gateway(env.VERCEL_OIDC_TOKEN);
  if (env.ANTHROPIC_API_KEY) return direct(env.ANTHROPIC_API_KEY);
  throw new GenerationError(
    "No AI credentials found. Deploy on Vercel (uses AI Gateway automatically), run `vercel env pull` locally, or set AI_GATEWAY_API_KEY / ANTHROPIC_API_KEY.",
    500,
  );
}

export async function generateProposal(
  brief: BriefInput,
  env: Record<string, string | undefined>,
): Promise<ProposalResult> {
  if (env.QUOTECRAFT_MOCK === "1") {
    await new Promise((r) => setTimeout(r, 2500));
    return mockProposal(brief);
  }
  const missing = (["consultancyName", "clientCompany", "contactName", "projectTitle", "callNotes", "currency", "startDate", "paymentTerms"] as const)
    .filter((k) => typeof brief?.[k] !== "string" || !brief[k].trim());
  if (missing.length || !(Number(brief?.price) > 0) || !(Number(brief?.durationWeeks) > 0)) {
    throw new GenerationError("The brief is incomplete. Fill in all required fields and try again.", 400);
  }
  const { client, model, gateway } = await resolveTarget(env);

  // One automatic retry if the model output can't be parsed.
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await client.beta.messages.parse({
        model,
        max_tokens: 16000,
        // Server-side refusal fallbacks are an Anthropic API feature; AI Gateway does its own provider failover.
        ...(gateway ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
        output_config: {
          effort: "medium",
          format: betaZodOutputFormat(ProposalSchema),
        },
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage(brief) }],
      });
      if (response.stop_reason === "refusal") {
        throw new GenerationError(
          "The AI declined to write this proposal. Try rephrasing the call notes.",
          422,
        );
      }
      if (response.parsed_output) return response.parsed_output;
      if (attempt === 2) {
        throw new GenerationError("The AI returned an invalid proposal format.", 502);
      }
    } catch (err) {
      if (err instanceof GenerationError) throw err;
      if (err instanceof Anthropic.AuthenticationError) {
        throw new GenerationError(
          gateway ? "AI Gateway rejected the credentials (API key or Vercel OIDC token)." : "The Anthropic API key was rejected.",
          401,
        );
      }
      if (err instanceof Anthropic.APIError && err.status === 402) {
        throw new GenerationError("The AI account is out of credits or over budget. Top up AI Gateway credits in Vercel.", 402);
      }
      if (err instanceof Anthropic.APIError && err.status === 403 && gateway) {
        // Surface the gateway's own reason (e.g. card verification, or a model not on the free tier).
        const reason = (err.error as { error?: { message?: string } } | undefined)?.error?.message;
        throw new GenerationError(
          reason
            ? `AI Gateway: ${reason.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim()} (Vercel dashboard → AI Gateway)`
            : "AI Gateway refused the request. Check credits and payment method in Vercel → AI Gateway.",
          403,
        );
      }
      if (err instanceof Anthropic.RateLimitError) {
        throw new GenerationError("Rate limited by the AI provider. Wait a moment and retry.", 429);
      }
      if (err instanceof Anthropic.APIConnectionTimeoutError) {
        throw new GenerationError("The AI took too long to respond.", 504);
      }
      if (err instanceof Anthropic.APIError && /credit balance is too low/i.test(err.message)) {
        throw new GenerationError("The Anthropic account is out of API credits. Add credits at platform.claude.com → Billing.", 402);
      }
      if (err instanceof Anthropic.APIError) {
        throw new GenerationError(`AI error: ${err.message}`, 502);
      }
      // Parse/validation errors from the SDK: retry once.
      if (attempt === 2) throw new GenerationError("The AI returned an invalid proposal format.", 502);
    }
  }
  throw new GenerationError("Generation failed.", 500);
}
