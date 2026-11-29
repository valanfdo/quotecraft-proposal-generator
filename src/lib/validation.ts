import type { Brief, Errors, FieldKey } from "../types";
import { countWords, parsePrice, todayISO } from "./format";
import { CUSTOM_TERMS } from "./options";

export const NOTES_MIN_WORDS = 50;
export const NOTES_MAX_WORDS = 5000;

/** Field order used to find the first invalid field. */
export const FIELD_ORDER: FieldKey[] = [
  "consultancyName",
  "consultancyDescription",
  "clientCompany",
  "contactName",
  "contactRole",
  "industry",
  "industryOther",
  "projectTitle",
  "callNotes",
  "price",
  "currency",
  "startDate",
  "durationWeeks",
  "paymentTerms",
  "paymentTermsCustom",
];

function len(v: string, min: number, max: number, label: string, required = true): string | undefined {
  const t = v.trim();
  if (!t) return required ? `${label} is required.` : undefined;
  if (t.length < min) return `${label} must be at least ${min} characters.`;
  if (t.length > max) return `${label} must be ${max} characters or fewer.`;
  return undefined;
}

export function validateField(key: FieldKey, b: Brief): string | undefined {
  switch (key) {
    case "consultancyName":
      return len(b.consultancyName, 2, 80, "Consultancy name");
    case "consultancyDescription":
      return b.consultancyDescription.trim().length > 200 ? "Keep the description to 200 characters or fewer." : undefined;
    case "clientCompany":
      return len(b.clientCompany, 2, 100, "Client company name");
    case "contactName":
      return len(b.contactName, 2, 80, "Contact name");
    case "contactRole":
      return b.contactRole.trim().length > 80 ? "Keep the role to 80 characters or fewer." : undefined;
    case "industry":
      return b.industry ? undefined : "Choose the client's industry.";
    case "industryOther":
      return b.industry === "Other" ? len(b.industryOther, 2, 60, "Industry") : undefined;
    case "projectTitle":
      return len(b.projectTitle, 3, 100, "Project title");
    case "callNotes": {
      const words = countWords(b.callNotes);
      if (words === 0) return "Paste your discovery call notes.";
      if (words < NOTES_MIN_WORDS)
        return "Add more detail: what's the client's problem, what do they want built, any systems involved?";
      if (words > NOTES_MAX_WORDS) return `Call notes must be ${NOTES_MAX_WORDS.toLocaleString()} words or fewer.`;
      return undefined;
    }
    case "price": {
      if (!b.price.trim()) return "Enter the fixed price.";
      const n = parsePrice(b.price);
      if (!Number.isFinite(n) || n <= 0) return "Enter a price greater than 0.";
      return undefined;
    }
    case "currency":
      return b.currency ? undefined : "Choose a currency.";
    case "startDate":
      if (!b.startDate) return "Choose a start date.";
      return b.startDate < todayISO() ? "The start date can't be in the past." : undefined;
    case "durationWeeks": {
      if (!b.durationWeeks.trim()) return "Enter the duration in weeks.";
      const n = Number(b.durationWeeks);
      if (!Number.isInteger(n) || n < 1 || n > 52) return "Duration must be a whole number from 1 to 52.";
      return undefined;
    }
    case "paymentTerms":
      return b.paymentTerms ? undefined : "Choose payment terms.";
    case "paymentTermsCustom":
      return b.paymentTerms === CUSTOM_TERMS ? len(b.paymentTermsCustom, 3, 300, "Custom payment terms") : undefined;
    default:
      return undefined;
  }
}

export function validateAll(b: Brief): Errors {
  const errors: Errors = {};
  for (const key of FIELD_ORDER) {
    const e = validateField(key, b);
    if (e) errors[key] = e;
  }
  return errors;
}
