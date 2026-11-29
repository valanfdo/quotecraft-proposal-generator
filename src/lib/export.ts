import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { Brief, Proposal } from "../types";
import { fileSafe, formatMoney, parsePrice, todayISO } from "./format";
import { SECTIONS, paymentRowsWithAmounts } from "./proposal";

/* ---------------------------------------------------------------- helpers */

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function headerLines(b: Brief, p: Proposal) {
  const attn = `Attn: ${b.contactName.trim()}${b.contactRole.trim() ? `, ${b.contactRole.trim()}` : ""}`;
  return {
    title: b.projectTitle.trim(),
    preparedFor: `Prepared for ${b.clientCompany.trim()} · ${attn}`,
    preparedBy: `Prepared by ${b.consultancyName.trim()}`,
    date: p.date,
  };
}

/* ------------------------------------------------------------ HTML (copy) */

const TD = 'style="border:1px solid #D1D5DB;padding:6px 10px;vertical-align:top;"';
const TH = 'style="border:1px solid #D1D5DB;padding:6px 10px;text-align:left;background:#F3F4F6;"';

/** Rich HTML for the clipboard. Inline styles so Word / Google Docs keep the formatting. Warnings are never included. */
export function buildProposalHtml(b: Brief, p: Proposal): string {
  const h = headerLines(b, p);
  const price = parsePrice(b.price);
  const parts: string[] = [
    `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;color:#111827;">`,
    `<h1 style="font-size:20pt;margin:0 0 6pt;">${esc(h.title)}</h1>`,
    `<p style="margin:0;">${esc(h.preparedFor)}</p>`,
    `<p style="margin:0;">${esc(h.preparedBy)}</p>`,
    `<p style="margin:0 0 12pt;color:#6B7280;">${esc(h.date)}</p>`,
  ];
  for (const s of SECTIONS) {
    parts.push(`<h2 style="font-size:14pt;margin:16pt 0 6pt;">${esc(s.title)}</h2>`);
    parts.push(p.sections[s.key] ?? "");
    if (s.kind === "timeline" && p.timeline.length) {
      parts.push(
        `<table style="border-collapse:collapse;width:100%;"><thead><tr><th ${TH}>Phase</th><th ${TH}>Weeks</th><th ${TH}>Key activities</th></tr></thead><tbody>` +
          p.timeline
            .map((r) => `<tr><td ${TD}>${esc(r.phase)}</td><td ${TD}>${esc(r.weeks)}</td><td ${TD}>${esc(r.activities)}</td></tr>`)
            .join("") +
          `</tbody></table>`,
      );
    }
    if (s.kind === "investment") {
      parts.push(`<p><strong>Fixed price: ${esc(formatMoney(b.currency, price))}</strong></p>`);
      parts.push(
        `<table style="border-collapse:collapse;width:100%;"><thead><tr><th ${TH}>Milestone</th><th ${TH}>%</th><th ${TH}>Amount</th></tr></thead><tbody>` +
          paymentRowsWithAmounts(p, price)
            .map((r) => `<tr><td ${TD}>${esc(r.milestone)}</td><td ${TD}>${r.percent}%</td><td ${TD}>${esc(formatMoney(b.currency, r.amount))}</td></tr>`)
            .join("") +
          `</tbody></table>`,
      );
    }
  }
  parts.push(`</div>`);
  return parts.join("\n");
}

/* ------------------------------------------------------- plain text (copy) */

function nodeToText(node: Node, out: string[], listPrefix = ""): void {
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) return;
    const el = child as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === "ul" || tag === "ol") {
      let i = 1;
      el.childNodes.forEach((li) => {
        if ((li as HTMLElement).tagName?.toLowerCase() !== "li") return;
        const bullet = tag === "ol" ? `${i++}. ` : "- ";
        const liEl = li as HTMLElement;
        const inline = Array.from(liEl.childNodes)
          .filter((n) => !["ul", "ol"].includes((n as HTMLElement).tagName?.toLowerCase()))
          .map((n) => n.textContent ?? "")
          .join(" ")
          .trim();
        out.push(`${listPrefix}${bullet}${inline}`);
        liEl.querySelectorAll(":scope > ul, :scope > ol").forEach((sub) => {
          const wrap = document.createElement("div");
          wrap.appendChild(sub.cloneNode(true));
          nodeToText(wrap, out, listPrefix + "   ");
        });
      });
      out.push("");
    } else if (tag === "table") {
      el.querySelectorAll("tr").forEach((tr) => {
        out.push(Array.from(tr.children).map((c) => c.textContent?.trim() ?? "").join(" | "));
      });
      out.push("");
    } else if (/^h[1-6]$/.test(tag)) {
      out.push(el.textContent?.trim().toUpperCase() ?? "", "");
    } else if (tag === "p") {
      out.push(el.textContent?.trim() ?? "", "");
    } else {
      nodeToText(el, out, listPrefix);
    }
  });
}

export function htmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: string[] = [];
  nodeToText(doc.body, out);
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Copies rich HTML + plain text. Falls back to execCommand when the async clipboard API is unavailable (e.g. http on a phone). */
export async function copyProposal(b: Brief, p: Proposal): Promise<void> {
  const html = buildProposalHtml(b, p);
  const text = htmlToPlainText(html);
  if (navigator.clipboard && window.isSecureContext && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      return;
    } catch {
      /* fall through */
    }
  }
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      /* fall through */
    }
  }
  // Legacy fallback: select a hidden rich element and copy it (keeps formatting).
  const holder = document.createElement("div");
  holder.contentEditable = "true";
  holder.innerHTML = html;
  Object.assign(holder.style, { position: "fixed", left: "-9999px", top: "0", opacity: "0" });
  document.body.appendChild(holder);
  const range = document.createRange();
  range.selectNodeContents(holder);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  const ok = document.execCommand("copy");
  sel?.removeAllRanges();
  holder.remove();
  if (!ok) throw new Error("Copy not supported in this browser.");
}

/* -------------------------------------------------------------- .docx */

type Block = Paragraph | Table;
let orderedInstance = 0;

function inlineRuns(node: Node, fmt: { bold?: boolean; italics?: boolean } = {}): TextRun[] {
  const runs: TextRun[] = [];
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.textContent ?? "").replace(/\s+/g, " ");
      if (text) runs.push(new TextRun({ text, ...fmt }));
      return;
    }
    const el = child as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === "br") {
      runs.push(new TextRun({ text: "", break: 1 }));
    } else if (tag === "ul" || tag === "ol") {
      /* nested lists handled by the list walker */
    } else {
      runs.push(
        ...inlineRuns(el, {
          bold: fmt.bold || tag === "strong" || tag === "b",
          italics: fmt.italics || tag === "em" || tag === "i",
        }),
      );
    }
  });
  return runs;
}

function listBlocks(list: HTMLElement, level: number, out: Block[]) {
  const ordered = list.tagName.toLowerCase() === "ol";
  const instance = ordered ? ++orderedInstance : 0;
  Array.from(list.children).forEach((li) => {
    if (li.tagName.toLowerCase() !== "li") return;
    const runs: TextRun[] = [];
    li.childNodes.forEach((n) => {
      const t = (n as HTMLElement).tagName?.toLowerCase();
      if (t === "ul" || t === "ol") return;
      if (n.nodeType === Node.TEXT_NODE) {
        const text = (n.textContent ?? "").replace(/\s+/g, " ");
        if (text.trim()) runs.push(new TextRun(text));
      } else runs.push(...inlineRuns(n));
    });
    out.push(
      new Paragraph({
        children: runs,
        spacing: { after: 60 },
        ...(ordered ? { numbering: { reference: "ordered", level, instance } } : { bullet: { level } }),
      }),
    );
    li.querySelectorAll(":scope > ul, :scope > ol").forEach((sub) => listBlocks(sub as HTMLElement, level + 1, out));
  });
}

function htmlBlocks(html: string): Block[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: Block[] = [];
  doc.body.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = n.textContent?.trim();
      if (t) out.push(new Paragraph({ children: [new TextRun(t)], spacing: { after: 120 } }));
      return;
    }
    const el = n as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === "ul" || tag === "ol") listBlocks(el, 0, out);
    else if (/^h[1-6]$/.test(tag)) out.push(new Paragraph({ children: inlineRuns(el, { bold: true }), spacing: { before: 120, after: 80 } }));
    else out.push(new Paragraph({ children: inlineRuns(el), spacing: { after: 120 } }));
  });
  return out;
}

const border = { style: BorderStyle.SINGLE, size: 4, color: "D1D5DB" };
const cellBorders = { top: border, bottom: border, left: border, right: border };

function docxTable(headers: string[], rows: string[][], widths: number[]): Table {
  const cell = (text: string, header: boolean, w: number) =>
    new TableCell({
      borders: cellBorders,
      width: { size: w, type: WidthType.PERCENTAGE },
      shading: header ? { fill: "F3F4F6" } : undefined,
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text, bold: header })] })],
    });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, true, widths[i])) }),
      ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, false, widths[i])) })),
    ],
  });
}

export async function downloadDocx(b: Brief, p: Proposal): Promise<void> {
  orderedInstance = 0;
  const h = headerLines(b, p);
  const price = parsePrice(b.price);
  const children: Block[] = [
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(h.title)] }),
    new Paragraph({ children: [new TextRun(h.preparedFor)] }),
    new Paragraph({ children: [new TextRun(h.preparedBy)] }),
    new Paragraph({ children: [new TextRun({ text: h.date, color: "6B7280" })], spacing: { after: 240 } }),
  ];
  for (const s of SECTIONS) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(s.title)] }));
    children.push(...htmlBlocks(p.sections[s.key] ?? ""));
    if (s.kind === "timeline" && p.timeline.length) {
      children.push(docxTable(["Phase", "Weeks", "Key activities"], p.timeline.map((r) => [r.phase, r.weeks, r.activities]), [30, 20, 50]));
    }
    if (s.kind === "investment") {
      children.push(new Paragraph({ children: [new TextRun({ text: `Fixed price: ${formatMoney(b.currency, price)}`, bold: true })], spacing: { after: 120 } }));
      children.push(
        docxTable(
          ["Milestone", "%", "Amount"],
          paymentRowsWithAmounts(p, price).map((r) => [r.milestone, `${r.percent}%`, formatMoney(b.currency, r.amount)]),
          [50, 15, 35],
        ),
      );
    }
  }

  const doc = new Document({
    creator: b.consultancyName.trim(),
    title: h.title,
    styles: {
      default: { document: { run: { font: "Calibri", size: 22 } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", run: { size: 40, bold: true, color: "111827" }, paragraph: { spacing: { after: 120 } } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", run: { size: 28, bold: true, color: "111827" }, paragraph: { spacing: { before: 320, after: 120 } } },
      ],
    },
    numbering: {
      config: [
        {
          reference: "ordered",
          levels: [0, 1, 2].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  const name = `${fileSafe(b.clientCompany)}-${fileSafe(b.projectTitle)}-Proposal-${todayISO()}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
