import { marked } from "marked";
import type { Brief, GenerateResponse, PaymentRow, Proposal, RichKey } from "../types";
import { formatLongDate, parsePrice, splitAmounts, sumTimelineWeeks } from "./format";
import { CUSTOM_TERMS, PAYMENT_PRESETS } from "./options";

export type SectionDef =
  | { kind: "rich"; key: RichKey; title: string }
  | { kind: "timeline"; key: "timeline_intro"; title: string }
  | { kind: "investment"; key: "investment_intro"; title: string };

/** The 8 proposal sections, in order. */
export const SECTIONS: SectionDef[] = [
  { kind: "rich", key: "executive_summary", title: "Executive Summary" },
  { kind: "rich", key: "understanding_of_needs", title: "Understanding of Your Needs" },
  { kind: "rich", key: "proposed_solution", title: "Proposed Solution & Approach" },
  { kind: "rich", key: "scope_of_work", title: "Scope of Work" },
  { kind: "rich", key: "out_of_scope_assumptions", title: "Out of Scope & Assumptions" },
  { kind: "timeline", key: "timeline_intro", title: "Timeline" },
  { kind: "investment", key: "investment_intro", title: "Investment" },
  { kind: "rich", key: "next_steps", title: "Next Steps" },
];

export function industryOf(b: Brief): string {
  return b.industry === "Other" ? b.industryOther.trim() : b.industry;
}

export function paymentTermsText(b: Brief): string {
  if (b.paymentTerms === CUSTOM_TERMS) return b.paymentTermsCustom.trim();
  return PAYMENT_PRESETS.find((p) => p.id === b.paymentTerms)?.label ?? PAYMENT_PRESETS[0].label;
}

/** Payload sent to the server. */
export function toApiBrief(b: Brief) {
  return {
    consultancyName: b.consultancyName.trim(),
    consultancyDescription: b.consultancyDescription.trim(),
    clientCompany: b.clientCompany.trim(),
    contactName: b.contactName.trim(),
    contactRole: b.contactRole.trim(),
    industry: industryOf(b),
    projectTitle: b.projectTitle.trim(),
    callNotes: b.callNotes.trim(),
    price: parsePrice(b.price),
    currency: b.currency,
    startDate: formatLongDate(b.startDate),
    durationWeeks: Number(b.durationWeeks),
    paymentTerms: paymentTermsText(b),
    deliverables: b.deliverables.trim(),
    outOfScope: b.outOfScope.trim(),
  };
}

function mdToHtml(md: string): string {
  return marked.parse(md ?? "", { async: false, gfm: true, breaks: false }) as string;
}

function percentTotal(rows: PaymentRow[]) {
  return Math.round(rows.reduce((a, r) => a + (Number(r.percent) || 0), 0) * 100) / 100;
}

/** Convert the AI response into an editable proposal, applying the in-code safety checks. */
export function buildProposal(res: GenerateResponse, brief: Brief): Proposal {
  const sections = {} as Record<RichKey, string>;
  for (const [k, v] of Object.entries(res.sections)) sections[k as RichKey] = mdToHtml(v);

  const warnings = [...(res.warnings ?? [])];

  // Percentages must total 100; otherwise fall back to the chosen preset terms.
  let payments = (res.payment_schedule ?? []).map((r) => ({ milestone: r.milestone, percent: Number(r.percent) }));
  if (percentTotal(payments) !== 100) {
    const preset = PAYMENT_PRESETS.find((p) => p.id === brief.paymentTerms);
    if (preset) payments = preset.rows.map((r) => ({ ...r }));
  }

  const timeline = res.timeline ?? [];
  const weeks = sumTimelineWeeks(timeline.map((t) => t.weeks));
  const duration = Number(brief.durationWeeks);
  if (weeks !== null && weeks !== duration) {
    warnings.push(`The timeline phases add up to ${weeks} weeks, but the project duration is ${duration} weeks. Adjust the Timeline table before sending.`);
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: formatLongDate(new Date()),
    sections,
    timeline,
    payments,
    warnings,
  };
}

export function paymentRowsWithAmounts(p: Proposal, price: number) {
  const amounts = splitAmounts(price, p.payments.map((r) => Number(r.percent) || 0));
  return p.payments.map((r, i) => ({ ...r, amount: amounts[i] }));
}

export function paymentsValid(p: Proposal) {
  return percentTotal(p.payments) === 100;
}

export { percentTotal };
