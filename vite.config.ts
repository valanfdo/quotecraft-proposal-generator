import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { generateProposal, GenerationError, type BriefInput } from "./server/generate.js";

/** Serves POST /api/generate from the Vite dev server, keeping the API key server-side. */
function apiPlugin(env: Record<string, string>): Plugin {
  return {
    name: "quotecraft-api",
    configureServer(server) {
      server.middlewares.use("/api/generate", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          return res.end();
        }
        let body = "";
        for await (const chunk of req) body += chunk;
        res.setHeader("Content-Type", "application/json");
        try {
          const brief = JSON.parse(body) as BriefInput;
          const result = await generateProposal(brief, { ...process.env, ...env });
          res.end(JSON.stringify(result));
        } catch (err) {
          const status = err instanceof GenerationError ? err.status : 500;
          const message = err instanceof Error ? err.message : "Generation failed.";
          console.error("[quotecraft] generation failed:", message);
          res.statusCode = status;
          res.end(JSON.stringify({ error: message }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), apiPlugin(env)],
    server: { port: 5173, host: true },
  };
});
