# QuoteCraft

Turns an IT consultancy founder's discovery-call notes into a tailored, fixed-price project proposal. The founder enters the price and timeline, the AI (Claude Opus 5.5) writes everything around them, and the founder edits it in place, then copies it or downloads a .docx.

## Run it

1. Copy `.env.example` to `.env` and paste your Anthropic API key after `ANTHROPIC_API_KEY=`.
2. Install dependencies once: `npm install`
3. Start the app: `npm run dev`, then open http://localhost:5173

To try the UI without an API key, run `npm run mock`. It returns a built-in sample proposal instead of calling the AI.

To test on your phone, make sure it's on the same Wi-Fi as this PC and open the "Network" URL that `npm run dev` prints.

## How it works

- **Frontend:** React + Vite (`src/`). The brief form validates input, then the proposal view gives you editable sections (TipTap), timeline and payment tables, founder-only warnings, copy and .docx export (`docx` library), and an autosaved draft in localStorage.
- **AI call:** `server/generate.ts` runs inside the Vite dev server at `POST /api/generate`, so the API key never reaches the browser. It uses structured outputs, so the response always matches the proposal schema, and it retries once if the output is invalid. Server-side refusal fallbacks are enabled (`fallbacks: "default"`).
- **Number safety:** payment amounts are calculated in code (percent × price, with the last milestone absorbing rounding), never by the AI. If the timeline weeks don't add up to the duration, you get a warning.

## Version 1 excludes

Accounts, saved history, AI-suggested pricing, line items, per-section regenerate, PDF/branding, templates, CRM, e-signature, collaboration and payments.
