export function parsePrice(raw: string): number {
  const n = Number(raw.replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function formatMoney(currency: string, n: number): string {
  return `${currency} ${formatNumber(n)}`;
}

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function formatLongDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(`${d}T00:00:00`) : d;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Split a fixed price across milestone percentages. Amounts are rounded to whole units,
 * and the last milestone absorbs the rounding so the total always equals the price.
 */
export function splitAmounts(price: number, percents: number[]): number[] {
  const amounts = percents.map((p) => Math.round((price * p) / 100));
  if (amounts.length && Math.round(percents.reduce((a, b) => a + b, 0)) === 100) {
    const diff = price - amounts.reduce((a, b) => a + b, 0);
    amounts[amounts.length - 1] += diff;
  }
  return amounts;
}

/** Total weeks covered by labels like "Weeks 1–3", "Week 4", "2 weeks". Returns null if unparseable. */
export function sumTimelineWeeks(labels: string[]): number | null {
  let total = 0;
  for (const label of labels) {
    const range = label.match(/(\d+)\s*[–—-]\s*(\d+)/);
    if (range) {
      total += Number(range[2]) - Number(range[1]) + 1;
      continue;
    }
    const single = label.match(/(\d+)/);
    if (!single) return null;
    total += /^\s*weeks?\s+\d+\s*$/i.test(label) ? 1 : Number(single[1]);
  }
  return total;
}

export function fileSafe(s: string): string {
  return s.trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "-");
}
