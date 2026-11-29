import type { PaymentRow } from "../types";

export const INDUSTRIES = [
  "Retail & eCommerce",
  "Healthcare",
  "Finance & Insurance",
  "Manufacturing",
  "Logistics",
  "Professional Services",
  "Education",
  "Hospitality",
  "Real Estate",
  "Non-profit",
  "Other",
];

export const CURRENCIES = ["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "INR", "LKR"];

export const PAYMENT_PRESETS: { id: string; label: string; rows: PaymentRow[] }[] = [
  {
    id: "30-40-30",
    label: "30% on signing / 40% at midpoint / 30% on completion",
    rows: [
      { milestone: "On signing", percent: 30 },
      { milestone: "At project midpoint", percent: 40 },
      { milestone: "On completion", percent: 30 },
    ],
  },
  {
    id: "50-50",
    label: "50% on signing / 50% on completion",
    rows: [
      { milestone: "On signing", percent: 50 },
      { milestone: "On completion", percent: 50 },
    ],
  },
  {
    id: "100",
    label: "100% on signing",
    rows: [{ milestone: "On signing", percent: 100 }],
  },
];

export const CUSTOM_TERMS = "custom";
