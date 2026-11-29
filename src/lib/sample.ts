import type { Brief } from "../types";

function firstMondayNextMonth(): string {
  const d = new Date();
  const first = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  while (first.getDay() !== 1) first.setDate(first.getDate() + 1);
  const m = String(first.getMonth() + 1).padStart(2, "0");
  const day = String(first.getDate()).padStart(2, "0");
  return `${first.getFullYear()}-${m}-${day}`;
}

/** Demo brief with deliberate gaps (budget mismatch, hosting, support, scanners). */
export function sampleBrief(current: Brief): Partial<Brief> {
  return {
    consultancyName: current.consultancyName || "Northbridge Digital",
    consultancyDescription: current.consultancyDescription || "Cloud and custom software for growing businesses",
    clientCompany: "Harbor & Pine Furniture",
    contactName: "Maya Chen",
    contactRole: "Operations Director",
    industry: "Retail & eCommerce",
    industryOther: "",
    projectTitle: "Inventory & order system upgrade",
    callNotes:
      'Call with Maya, 45 mins. 3 showrooms plus Shopify store. Inventory is tracked in a shared Excel sheet updated by each store manager at end of day, so they oversell online about 2–3 times a week and have to call customers to cancel. Orders from Shopify get re-typed into Xero by the bookkeeper (Raj), about 6 hrs/week. Want real-time stock across stores and online, Shopify orders flowing into Xero automatically, and a simple dashboard for Maya showing stock levels and low-stock alerts. Around 1,800 SKUs. Staff are not technical, so training is needed. Maya mentioned their budget was "around 35–40k", and they\'d like it live before the spring sale. Unsure if they want barcode scanners in stores. Didn\'t discuss hosting or who maintains it after launch.',
    price: "42,000",
    currency: "USD",
    startDate: firstMondayNextMonth(),
    durationWeeks: "10",
    paymentTerms: "30-40-30",
    paymentTermsCustom: "",
  };
}
