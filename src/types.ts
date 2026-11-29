export interface Profile {
  consultancyName: string;
  consultancyDescription: string;
}

export interface Brief extends Profile {
  clientCompany: string;
  contactName: string;
  contactRole: string;
  industry: string;
  industryOther: string;
  projectTitle: string;
  callNotes: string;
  price: string; // raw text, may include thousands separators
  currency: string;
  startDate: string; // YYYY-MM-DD
  durationWeeks: string;
  paymentTerms: string; // preset id or "custom"
  paymentTermsCustom: string;
  deliverables: string;
  outOfScope: string;
}

export type FieldKey = keyof Brief;
export type Errors = Partial<Record<FieldKey, string>>;

export interface TimelineRow {
  phase: string;
  weeks: string;
  activities: string;
}

export interface PaymentRow {
  milestone: string;
  percent: number;
}

export const RICH_SECTIONS = [
  "executive_summary",
  "understanding_of_needs",
  "proposed_solution",
  "scope_of_work",
  "out_of_scope_assumptions",
  "timeline_intro",
  "investment_intro",
  "next_steps",
] as const;
export type RichKey = (typeof RICH_SECTIONS)[number];

/** Editable proposal. Rich sections are stored as HTML. */
export interface Proposal {
  id: string; // changes on every (re)generation so editors remount
  date: string; // display date, fixed at generation time
  sections: Record<RichKey, string>;
  timeline: TimelineRow[];
  payments: PaymentRow[];
  warnings: string[];
}

/** Shape returned by /api/generate (sections are Markdown). */
export interface GenerateResponse {
  sections: Record<RichKey, string>;
  timeline: TimelineRow[];
  payment_schedule: PaymentRow[];
  warnings: string[];
}
