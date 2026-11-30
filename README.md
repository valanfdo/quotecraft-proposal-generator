# QuoteCraft

Turns an IT consultancy founder's discovery-call notes into a tailored, fixed-price project proposal. The founder enters the price and timeline, Claude (Opus 5.5) writes everything around them, and the founder edits the result in place, then copies it into Word / Google Docs or downloads a .docx.

**Live app:** https://quotecraft-proposal-generator.vercel.app

## How it works

1. **Brief:** one form with client details, raw call notes (50+ words), fixed price, start date, duration and payment terms. There's a "Fill with a sample brief" link for demos.
2. **Generate:** the brief goes to a server function that asks Claude for a proposal in a strict JSON schema, retrying once if the answer is invalid.
3. **Review:** the proposal has 8 editable sections, plus a founder-only warnings banner (budget mismatches, scope vs timeline, gaps in the notes).
4. **Edit:** rich-text sections, an editable timeline table, and payment percentages with amounts calculated in code.
5. **Send:** copy as formatted text, or download a .docx. Warnings are never included.

### Guardrails

- **Numbers are sacred:** the price, currency, dates and duration are used exactly as entered, and payment amounts are computed in code, never by the AI.
- **Gaps become assumptions:** "We've assumed … Please confirm."
- **Automatic checks:** timeline weeks must add up to the duration, and payment percentages must total 100%.

## Run locally

```bash
npm install
cp .env.example .env     # then add your key (see below)
npm run dev              # http://localhost:5173
npm run mock             # UI only: returns a built-in sample proposal, no AI call
```

## AI credentials

`server/generate.ts` (`resolveTarget`) picks the first that applies:

| Order | Setting | Route |
|---|---|---|
| 1 | `AI_GATEWAY_API_KEY` | Vercel AI Gateway (`anthropic/claude-opus-5.5`) |
| 2 | `ANTHROPIC_API_KEY` | Anthropic API directly (`claude-opus-5-5`) |
| 3 | Vercel OIDC token (automatic on Vercel, or locally after `vercel env pull`) | Vercel AI Gateway |

You can force a route with `QUOTECRAFT_AI_PROVIDER=anthropic` or `QUOTECRAFT_AI_PROVIDER=gateway`.

Notes:
- A Claude Pro subscription does **not** include API credits. Buy API credits at platform.claude.com → Billing, in the same organization as the key.
- The Vercel AI Gateway free tier doesn't include Claude models. It needs paid AI Gateway credits.
- Keep keys in `.env` locally (gitignored) or in Vercel → Project → Settings → Environment Variables. Never commit them.

## Deployment (Vercel)

- `api/generate.ts` is a Vercel serverless function. It's the production version of the dev-server endpoint, with a 120-second max duration set in `vercel.json`.
- The Vercel project is connected to this GitHub repo, so **every push to `main` deploys to production**.
- After changing environment variables in Vercel, redeploy (push a commit, or run `vercel deploy --prod`).

## Project structure

```
api/generate.ts         Vercel function: POST /api/generate
server/generate.ts      Prompt, JSON schema, AI provider selection, error mapping
server/mock.ts          Sample proposal for mock mode
src/components/         BriefForm, ProposalView, RichEditor (TipTap), Generating, ConfirmDialog
src/lib/                Validation, proposal building, copy + .docx export, local autosave
QuoteCraft-Lovable-Build-Prompt.md   Original product spec and step-by-step build prompts
```

## Version 1 excludes

Accounts, saved history, AI-suggested pricing, line items, per-section regenerate, PDF/branding, templates, CRM, e-signature, collaboration and payments.
