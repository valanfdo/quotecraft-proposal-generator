# QuoteCraft — Lovable Build Prompt

Part A is the full build prompt (paste it into Lovable as a single prompt, or keep it as the reference spec).
Part B splits the same build into small prompts, one change per prompt, in build order.
Part C is a sample brief for testing.

---

## Part A — Master build prompt

```
Build "QuoteCraft", a web app that turns an IT consultancy founder's discovery-call notes into a tailored, send-ready fixed-price project proposal.

=== 1. PRODUCT PURPOSE & TARGET USER ===
- User: founders and sales leads at small IT consultancies who quote fixed-price projects to small and medium businesses (SMEs).
- Today: the founder takes call notes, copies last month's proposal in Word, and rewrites the scope and pricing. It takes about 4 hours per proposal.
- Goal: get from call notes + price + timeline to an editable, professional draft in under 10 minutes, then copy it or download it as .docx.
- The founder always supplies the price and timeline. The AI never estimates, prices or invents numbers.

=== 2. CORE USER FLOW ===
1. Step 1 "Brief": the founder fills one form (consultancy details, client details, call notes, price, timeline) and clicks "Generate proposal".
2. While generating: a progress state shows rotating status messages.
3. Step 2 "Proposal": the app shows a header block plus 8 editable sections, and a founder-only warnings banner if issues were detected.
4. The founder edits text in place, then clicks "Copy proposal" or "Download .docx".
5. "Back to brief" returns to the form with all inputs kept. "Regenerate" asks for confirmation ("This will replace your edits.") and then regenerates the whole proposal.

=== 3. SCREENS & COMPONENTS ===
Global: top bar with the "QuoteCraft" wordmark and a 2-step indicator ("1 Brief · 2 Proposal").

Screen 1 — Brief
- "Your consultancy" card: consultancy name + one-line description. Saved to localStorage and prefilled on later visits. Shows as a collapsed summary once filled, with an "Edit" link.
- "Client" card: company name, contact name, contact role, industry, project title.
- "Call notes" card: large textarea with a live word count.
- "Commercials" card: fixed price + currency, start date, duration in weeks, payment terms.
- "Optional details" card (collapsed by default): key deliverables, out of scope.
- Primary button "Generate proposal" (full width on mobile, sticky at the bottom of the viewport on mobile).

Screen 2 — Proposal
- Toolbar: "Back to brief", "Regenerate", "Copy proposal" (primary), "Download .docx".
- Warnings banner (amber, dismissible). Visible only in the app and NEVER included in copy or export.
- Header block: project title as H1, "Prepared for {Client company} · Attn: {Contact name}, {Role}", "Prepared by {Consultancy name}", and the date (today, formatted like "29 November 2026").
- 8 section cards in this exact order, each with an H2 heading and editable content:
  1. Executive Summary
  2. Understanding of Your Needs
  3. Proposed Solution & Approach
  4. Scope of Work
  5. Out of Scope & Assumptions
  6. Timeline (editable table: Phase | Weeks | Key activities)
  7. Investment (fixed price + payment schedule table: Milestone | % | Amount)
  8. Next Steps
- Toast notifications for copy, download and errors.

=== 4. INPUT FIELDS & VALIDATION ===
Show errors inline under each field on blur and on submit. On submit, scroll to and focus the first invalid field. Disable the Generate button while generation is running.

| Field | Required | Rules |
|---|---|---|
| Consultancy name | Yes | 2–80 chars |
| Consultancy description | No | max 200 chars, e.g. "Cloud and custom software for growing businesses" |
| Client company name | Yes | 2–100 chars |
| Client contact name | Yes | 2–80 chars |
| Client contact role | No | max 80 chars |
| Client industry | Yes | Select: Retail & eCommerce, Healthcare, Finance & Insurance, Manufacturing, Logistics, Professional Services, Education, Hospitality, Real Estate, Non-profit, Other (shows a text field) |
| Project title | Yes | 3–100 chars, e.g. "Customer portal rebuild" |
| Call notes | Yes | Minimum 50 words, maximum 5,000 words. Under 50 words show: "Add more detail: what's the client's problem, what do they want built, any systems involved?" |
| Fixed price | Yes | Number > 0, shown with thousands separators |
| Currency | Yes | Select: USD (default), EUR, GBP, AUD, CAD, SGD, INR, LKR |
| Start date | Yes | Date picker; must be today or later |
| Duration (weeks) | Yes | Whole number, 1–52 |
| Payment terms | Yes (has default) | Select: "30% on signing / 40% at midpoint / 30% on completion" (default), "50% on signing / 50% on completion", "100% on signing", "Custom" (shows a text field) |
| Key deliverables | No | Textarea, one per line |
| Out of scope | No | Textarea, one per line |

=== 5. AI GENERATION BEHAVIOR & PROMPT STRUCTURE ===
- Use Lovable Cloud with a server-side edge function for the AI call. Never expose API keys in the browser.
- Send the form inputs to the function. The function returns JSON only, in this shape:
  {
    "sections": {
      "executive_summary": "markdown",
      "understanding_of_needs": "markdown",
      "proposed_solution": "markdown",
      "scope_of_work": "markdown",
      "out_of_scope_assumptions": "markdown",
      "timeline_intro": "markdown (1–2 sentences)",
      "investment_intro": "markdown (1–3 sentences)",
      "next_steps": "markdown"
    },
    "timeline": [ { "phase": "string", "weeks": "string e.g. 'Weeks 1–2'", "activities": "string" } ],
    "payment_schedule": [ { "milestone": "string", "percent": number } ],
    "warnings": [ "string" ]
  }
- Validate the JSON. If it is invalid, retry once automatically, then show the error state.
- Calculate payment amounts IN APP CODE (percent × fixed price), never from the AI. The percentages must add up to 100. If they don't, fall back to the selected payment terms.
- The timeline weeks must add up to the entered duration. If they don't, add a warning.
- Timeout: 60 seconds. On failure or timeout, keep every form input and show "Generation failed. Try again." with a Retry button.

System prompt for the AI:
"""
You are a senior proposal writer for an IT consultancy that sells fixed-price projects to small and medium businesses. Write a client proposal from the founder's discovery-call notes and the commercial details provided.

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
- Express payment milestones as percentages only, based on the payment terms given.
- If the call notes mention a different price, budget or date than the inputs, use the inputs and add a warning.

ASSUMPTIONS & GAPS
- Where the notes are silent or vague on something that affects delivery (hosting, integrations, data migration, user training, ongoing support, content provision, system access, third-party licences, devices or browsers), make a reasonable assumption and list it under "Out of Scope & Assumptions", worded as: "We've assumed [assumption]. Please confirm."
- Include any out-of-scope items the founder supplied, plus sensible exclusions for fixed-price work.

WARNINGS (for the founder only)
- Add a warning if the scope described looks too large for the stated duration.
- Add a warning if the notes conflict with the price or dates.
- Never mention warnings inside the proposal text.

FORMAT
- 900–1,400 words in total across all sections.
- Short paragraphs (2–4 sentences). Use bullet lists for scope, deliverables, assumptions and next steps.
- Executive Summary: one paragraph covering the problem and the outcome.
- Timeline: 3–6 phases that add up exactly to the stated duration.
- Next Steps: how to accept, and what happens in week one.

Return ONLY valid JSON matching the schema provided. No commentary.
"""

User message template:
"""
Consultancy: {consultancyName} — {consultancyDescription}
Client: {clientCompany} ({industry})
Contact: {contactName}, {contactRole}
Project title: {projectTitle}
Fixed price: {currency} {price}
Start date: {startDate}
Duration: {durationWeeks} weeks
Payment terms: {paymentTerms}
Known deliverables (may be empty): {deliverables}
Known out of scope (may be empty): {outOfScope}

Discovery call notes:
{callNotes}
"""

=== 6. EDITABLE OUTPUT SECTIONS ===
- Each section is editable in place using a lightweight rich-text editor (e.g. TipTap) supporting paragraphs, bold, italic, bullet and numbered lists. Show a small formatting toolbar only while a section is focused.
- Timeline table: cells are editable, with "Add row" and "Remove row" buttons.
- Investment: the fixed price and currency come from the brief and are shown read-only, with an "Edit in brief" link. The percentages in the payment schedule are editable, and amounts recalculate automatically. Show an inline error if the percentages don't total 100%.
- Autosave the current draft (inputs + proposal) to localStorage so a refresh doesn't lose work. This is a single draft only, not a history.
- Regenerate replaces the whole proposal after the confirmation dialog.

=== 7. EXPORT / COPY ===
- "Copy proposal": write both text/html and text/plain to the clipboard (ClipboardItem) so headings, bullets and tables keep their formatting when pasted into Word or Google Docs. Fall back to plain text if rich copy isn't supported. Toast: "Copied. Paste into Word or Google Docs." Include the header block. Exclude warnings and all UI chrome.
- "Download .docx": generate the file in the browser with the `docx` npm library. Use Calibri 11pt body text, styled H1/H2 headings, bordered tables, and the header block on page 1. File name: "{ClientCompany}-{ProjectTitle}-Proposal-{YYYY-MM-DD}.docx" with spaces replaced by hyphens. Exclude warnings.
- Both must work on iOS Safari and Android Chrome.

=== 8. VISUAL DESIGN DIRECTION ===
- Clean SaaS style: white background, neutral gray text and borders, one accent colour (indigo #4F46E5) used for primary buttons, focus rings and the step indicator.
- Font: Inter. 8px spacing grid, generous whitespace. Cards with 1px light borders, 12px radius, no heavy shadows.
- The proposal preview should read like a document: max width 720px, 16–17px body text, line-height 1.6, clear H1/H2 hierarchy.
- Generating state: skeleton placeholders for the 8 sections plus rotating messages ("Reading your call notes…", "Drafting the scope…", "Listing assumptions…", "Building the timeline…").
- Buttons: one clear primary action per screen ("Generate proposal" on screen 1, "Copy proposal" on screen 2).

=== 9. MOBILE-FIRST REQUIREMENTS ===
- The main mobile use is reviewing, making light edits, and copying or downloading. Generating must still work on mobile.
- Single-column layout, 16px side gutters, no horizontal page scroll at 375px width.
- Tap targets at least 44px. Input font size at least 16px (prevents iOS zoom).
- On screen 2 on mobile, the toolbar becomes a sticky bottom action bar: "Copy" (primary), "Download", and a "More" menu (Regenerate, Back to brief).
- Tables scroll horizontally inside their own card only, never the page.
- The generation status stays visible on screen while generating.
- The warnings banner wraps cleanly and never covers content.

=== 10. EXCLUDE FROM VERSION 1 ===
Do NOT build:
- User accounts or login (consultancy details live in localStorage only)
- Saved proposal history (one autosaved draft only)
- AI-suggested estimates or pricing
- Line-item pricing
- Regenerating individual sections
- PDF export, logos or custom branding
- Multiple templates
- CRM integrations, e-signatures, team collaboration, payments

=== ACCEPTANCE CRITERIA ===
- A founder can go from an empty form to a downloaded .docx in under 10 minutes.
- The proposal uses the exact price, currency, start date and duration entered.
- The assumptions section lists the gaps it found, using "We've assumed … Please confirm."
- Warnings appear in the app only, never in the copied or exported text.
- Works at 375px width with no horizontal scrolling.
```

---

## Part B — Step-by-step build prompts (one change per prompt)

Use these in order if you'd rather build incrementally. Each prompt assumes the earlier ones are done. Test after each step.

**1. Scaffold & design system**
```
Create a web app called "QuoteCraft" with two steps: "Brief" and "Proposal". Add a top bar with the wordmark and a step indicator "1 Brief · 2 Proposal". Use a clean SaaS style: white background, neutral grays, indigo #4F46E5 accent, Inter font, 8px spacing grid, cards with 1px light borders and 12px radius. Mobile-first: single column, 16px gutters, no horizontal scroll at 375px. Use placeholder content for both steps for now.
```

**2. Brief form + validation**
```
On the Brief step, add a form grouped into cards. "Your consultancy": name (required, 2–80 chars) and one-line description (optional, max 200), saved to localStorage and prefilled next time. "Client": company name (required), contact name (required), contact role (optional), industry (required select with an "Other" text option), project title (required, 3–100). "Call notes": large textarea with a live word count, required, minimum 50 words, maximum 5,000; under 50 words show "Add more detail: what's the client's problem, what do they want built, any systems involved?". "Commercials": fixed price (required, > 0, thousands separators), currency (USD default, EUR, GBP, AUD, CAD, SGD, INR, LKR), start date (required, today or later), duration in weeks (required, 1–52), payment terms (select: 30/40/30 default, 50/50, 100% upfront, Custom). "Optional details" (collapsed): key deliverables and out of scope, one per line. Show inline errors on blur and on submit, and scroll to the first error. Add a "Generate proposal" primary button that is sticky at the bottom on mobile.
```

**3. AI generation**
```
Connect "Generate proposal" to a Lovable Cloud edge function that calls the AI with the system prompt and user message template from the spec [paste section 5 of Part A]. The function must return JSON with sections, timeline, payment_schedule and warnings. Validate the JSON and retry once if it's invalid. While generating, show skeleton placeholders and rotating status messages. On failure or after a 60-second timeout, keep all inputs and show "Generation failed. Try again." with a Retry button. On success, go to the Proposal step.
```

**4. Proposal view + editable sections**
```
On the Proposal step, show a header block (project title as H1; "Prepared for {client} · Attn: {contact}, {role}"; "Prepared by {consultancy}"; today's date) and 8 section cards in this order: Executive Summary, Understanding of Your Needs, Proposed Solution & Approach, Scope of Work, Out of Scope & Assumptions, Timeline, Investment, Next Steps. Make each section editable in place with a lightweight rich-text editor (paragraphs, bold, italic, lists), showing a small toolbar only while it's focused. Proposal text max width 720px, 16–17px, line-height 1.6.
```

**5. Timeline + investment tables**
```
In the Timeline section, render an editable table (Phase | Weeks | Key activities) with Add row and Remove row. In the Investment section, show the fixed price and currency from the brief as read-only with an "Edit in brief" link, plus a payment schedule table (Milestone | % | Amount). Percentages are editable, and amounts are calculated in code as percent × price. Show an inline error if the percentages don't total 100%. Tables scroll horizontally inside their card on mobile, never the page.
```

**6. Founder-only warnings**
```
Show the AI's "warnings" array as a dismissible amber banner at the top of the Proposal step. Also add a warning in code if the timeline weeks don't add up to the entered duration. Warnings must never appear in copied or exported content.
```

**7. Copy proposal**
```
Add a "Copy proposal" primary button. Copy the header block and all 8 sections to the clipboard as both text/html and text/plain, so headings, bullets and tables keep their formatting when pasted into Word or Google Docs. Fall back to plain text if rich copy isn't supported. Exclude warnings. Show the toast "Copied. Paste into Word or Google Docs."
```

**8. Download .docx**
```
Add a "Download .docx" button that builds a Word file in the browser with the `docx` library: Calibri 11pt body, styled H1/H2 headings, bordered tables, and the header block on page 1. File name: "{ClientCompany}-{ProjectTitle}-Proposal-{YYYY-MM-DD}.docx" with spaces replaced by hyphens. Exclude warnings. Make sure it works on iOS Safari and Android Chrome.
```

**9. Draft autosave + regenerate + back**
```
Autosave the current inputs and proposal to localStorage so a refresh restores them (a single draft only). Add "Back to brief", which keeps all inputs. Add "Regenerate", which shows a confirmation dialog "This will replace your edits." before regenerating the whole proposal.
```

**10. Mobile polish pass**
```
Polish the mobile layout at 375px. On the Proposal step, turn the toolbar into a sticky bottom action bar with "Copy" (primary), "Download", and a "More" menu (Regenerate, Back to brief). Make all tap targets at least 44px and all input text at least 16px. Ensure there's no horizontal page scroll, the generation status stays visible, and the warnings banner wraps without covering content.
```

---

## Part C — Sample brief for testing

| Field | Value |
|---|---|
| Consultancy | Northbridge Digital — Cloud and custom software for growing businesses |
| Client | Harbor & Pine Furniture (Retail & eCommerce) |
| Contact | Maya Chen, Operations Director |
| Project title | Inventory & order system upgrade |
| Price | USD 42,000 |
| Start date | First Monday of next month |
| Duration | 10 weeks |
| Payment terms | 30 / 40 / 30 |

**Call notes:**
> Call with Maya, 45 mins. 3 showrooms plus Shopify store. Inventory is tracked in a shared Excel sheet updated by each store manager at end of day, so they oversell online about 2–3 times a week and have to call customers to cancel. Orders from Shopify get re-typed into Xero by the bookkeeper (Raj), about 6 hrs/week. Want real-time stock across stores and online, Shopify orders flowing into Xero automatically, and a simple dashboard for Maya showing stock levels and low-stock alerts. Around 1,800 SKUs. Staff are not technical, so training is needed. Maya mentioned their budget was "around 35–40k", and they'd like it live before the spring sale. Unsure if they want barcode scanners in stores. Didn't discuss hosting or who maintains it after launch.

This sample should produce: a budget-mismatch warning (notes say 35–40k, form says 42k), assumptions about hosting, post-launch support and barcode scanners, and a training item in scope.
