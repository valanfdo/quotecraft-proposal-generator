// Vercel serverless function: POST /api/generate (production equivalent of the Vite dev middleware).
import { generateProposal, GenerationError, type BriefInput } from "../server/generate.js";

export async function POST(request: Request): Promise<Response> {
  try {
    const brief = (await request.json()) as BriefInput;
    const result = await generateProposal(brief, process.env);
    return Response.json(result);
  } catch (err) {
    const status = err instanceof GenerationError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Generation failed.";
    console.error("[quotecraft] generation failed:", message);
    return Response.json({ error: message }, { status });
  }
}
