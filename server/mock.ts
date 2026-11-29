import type { BriefInput, ProposalResult } from "./generate";

/** Deterministic sample proposal used when QUOTECRAFT_MOCK=1 (UI testing without an API key). */
export function mockProposal(b: BriefInput): ProposalResult {
  const c = b.clientCompany;
  const w = b.durationWeeks;
  const a = Math.max(1, Math.round(w * 0.2));
  const d = Math.max(1, Math.round(w * 0.5));
  const t = Math.max(1, w - a - d - 1);
  return {
    sections: {
      executive_summary: `${c} is running daily operations on manual processes that cost time and lead to avoidable mistakes. ${b.consultancyName} will deliver **${b.projectTitle}**: a connected system that removes double entry, gives your team accurate information in real time, and is simple enough for non-technical staff to use from day one.`,
      understanding_of_needs: `From our conversation with ${b.contactName}, we understand that:\n\n- Information is currently kept in spreadsheets that are updated by hand, so it is often out of date.\n- Staff spend several hours each week re-typing the same data into different systems.\n- You want one clear view of what is happening across the business, with alerts when something needs attention.\n- Your team is not technical, so training and an easy interface matter as much as the software itself.`,
      proposed_solution: `We will deliver the project in clear phases, with a working demo at the end of each one so you can give feedback early.\n\n1. **Discovery & design** — confirm workflows with your team and agree the screens before we build.\n2. **Build** — set up the core system and connect your existing tools so data flows automatically.\n3. **Testing & training** — test with real data, fix issues, and train your staff in short hands-on sessions.\n4. **Launch** — go live with us on hand to support the first days.`,
      scope_of_work: `- Workflow review and screen designs, signed off by ${b.contactName}\n- Core system setup and configuration\n- Integration with your existing tools so data is entered once\n- A simple dashboard with key figures and alerts\n- Data import from your current spreadsheets\n- Two hands-on training sessions and a short written guide\n- Two weeks of launch support`,
      out_of_scope_assumptions: `**Out of scope**\n\n- Hardware purchases (computers, scanners, printers)\n- Changes to your website design\n- Ongoing support after the launch period (available as a separate plan)\n\n**Assumptions**\n\n- We've assumed hosting will be on a standard cloud service, billed to ${c} directly. Please confirm.\n- We've assumed your current spreadsheets are reasonably complete and can be imported as-is. Please confirm.\n- We've assumed you will provide a single point of contact who can approve designs within three working days. Please confirm.`,
      timeline_intro: `The project runs for ${w} weeks from the agreed start date of ${b.startDate}.`,
      investment_intro: `The fixed price for this project is **${b.currency} ${b.price.toLocaleString("en-US")}**, covering everything listed in the Scope of Work. There are no hourly charges or hidden extras.`,
      next_steps: `- Reply to confirm you'd like to go ahead, or let us know any questions.\n- We'll send a short agreement and the first invoice.\n- In week one, we'll hold a kickoff session with your team and start mapping your workflows.`,
    },
    timeline: [
      { phase: "Discovery & design", weeks: `Weeks 1–${a}`, activities: "Workflow review, screen designs, sign-off" },
      { phase: "Build", weeks: `Weeks ${a + 1}–${a + d}`, activities: "System setup, integrations, dashboard" },
      { phase: "Testing & training", weeks: `Weeks ${a + d + 1}–${a + d + t}`, activities: "Data import, testing, staff training" },
      { phase: "Launch", weeks: `Week ${w}`, activities: "Go-live and launch support" },
    ],
    payment_schedule: [
      { milestone: "On signing", percent: 30 },
      { milestone: "Build complete", percent: 40 },
      { milestone: "Launch", percent: 30 },
    ],
    warnings: [
      "Mock mode: this is a sample proposal, not AI-generated. Set QUOTECRAFT_MOCK=0 and add your API key to use the real generator.",
    ],
  };
}
