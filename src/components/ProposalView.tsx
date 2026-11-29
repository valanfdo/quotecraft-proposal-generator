import { useEffect, useRef, useState } from "react";
import type { Brief, PaymentRow, Proposal, RichKey, TimelineRow } from "../types";
import { formatMoney, parsePrice } from "../lib/format";
import { SECTIONS, paymentRowsWithAmounts, paymentsValid, percentTotal } from "../lib/proposal";
import { RichEditor } from "./RichEditor";

interface Props {
  brief: Brief;
  proposal: Proposal;
  onChange: (p: Proposal) => void;
  onBack: () => void;
  onRegenerate: () => void;
  onCopy: () => void;
  onDownload: () => void;
  busy: "copy" | "download" | null;
}

export function ProposalView({ brief, proposal, onChange, onBack, onRegenerate, onCopy, onDownload, busy }: Props) {
  const [warningsOpen, setWarningsOpen] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const price = parsePrice(brief.price);

  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: MouseEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [moreOpen]);

  const setSection = (key: RichKey, html: string) => onChange({ ...proposal, sections: { ...proposal.sections, [key]: html } });
  const setTimeline = (timeline: TimelineRow[]) => onChange({ ...proposal, timeline });
  const setPayments = (payments: PaymentRow[]) => onChange({ ...proposal, payments });

  const attn = `${brief.contactName}${brief.contactRole ? `, ${brief.contactRole}` : ""}`;
  const total = percentTotal(proposal.payments);

  return (
    <div className="proposal-page">
      <div className="toolbar-top" role="toolbar" aria-label="Proposal actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          ← Back to brief
        </button>
        <div className="toolbar-right">
          <button type="button" className="btn btn-secondary" onClick={onRegenerate}>
            Regenerate
          </button>
          <button type="button" className="btn btn-secondary" onClick={onDownload} disabled={busy === "download"}>
            {busy === "download" ? "Preparing…" : "Download .docx"}
          </button>
          <button type="button" className="btn btn-primary" onClick={onCopy} disabled={busy === "copy"}>
            Copy proposal
          </button>
        </div>
      </div>

      {proposal.warnings.length > 0 && warningsOpen && (
        <div className="banner banner-warn" role="status">
          <div>
            <strong>Check before sending</strong>
            <span className="banner-note"> · only you see this</span>
            <ul>
              {proposal.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
          <button type="button" className="icon-btn" aria-label="Dismiss warnings" onClick={() => setWarningsOpen(false)}>
            ×
          </button>
        </div>
      )}

      <article className="doc">
        <header className="doc-header">
          <h1>{brief.projectTitle}</h1>
          <p>
            Prepared for <strong>{brief.clientCompany}</strong> · Attn: {attn}
          </p>
          <p>Prepared by {brief.consultancyName}</p>
          <p className="muted">{proposal.date}</p>
        </header>

        {SECTIONS.map((s, idx) => (
          <section key={s.key} className="doc-section" aria-labelledby={`s-${s.key}`}>
            <h2 id={`s-${s.key}`}>
              <span className="sec-num">{idx + 1}</span>
              {s.title}
            </h2>
            <RichEditor key={`${proposal.id}-${s.key}`} label={s.title} html={proposal.sections[s.key]} onChange={(h) => setSection(s.key, h)} />

            {s.kind === "timeline" && (
              <div className="table-wrap">
                <table className="edit-table timeline-table">
                  <thead>
                    <tr>
                      <th className="col-phase">Phase</th>
                      <th className="col-weeks">Weeks</th>
                      <th>Key activities</th>
                      <th className="col-action">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposal.timeline.map((row, i) => (
                      <tr key={i}>
                        {(["phase", "weeks", "activities"] as const).map((f) => (
                          <td key={f} className={`col-${f}`}>
                            <textarea
                              rows={1}
                              aria-label={`${f === "weeks" ? "Weeks" : f === "phase" ? "Phase" : "Key activities"} for row ${i + 1}`}
                              value={row[f]}
                              onChange={(e) => setTimeline(proposal.timeline.map((r, j) => (j === i ? { ...r, [f]: e.target.value } : r)))}
                            />
                          </td>
                        ))}
                        <td className="col-action">
                          <button type="button" className="icon-btn" aria-label={`Remove row ${i + 1}`} onClick={() => setTimeline(proposal.timeline.filter((_, j) => j !== i))}>
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn btn-ghost btn-sm add-row" onClick={() => setTimeline([...proposal.timeline, { phase: "", weeks: "", activities: "" }])}>
                  + Add row
                </button>
              </div>
            )}

            {s.kind === "investment" && (
              <>
                <div className="price-line">
                  <span>Fixed price</span>
                  <strong>{formatMoney(brief.currency, price)}</strong>
                  <button type="button" className="link" onClick={onBack}>
                    Edit in brief
                  </button>
                </div>
                <div className="table-wrap">
                  <table className="edit-table">
                    <thead>
                      <tr>
                        <th>Milestone</th>
                        <th className="col-pct">%</th>
                        <th className="col-amt">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentRowsWithAmounts(proposal, price).map((row, i) => (
                        <tr key={i}>
                          <td>
                            <input
                              aria-label={`Milestone ${i + 1}`}
                              value={row.milestone}
                              onChange={(e) => setPayments(proposal.payments.map((r, j) => (j === i ? { ...r, milestone: e.target.value } : r)))}
                            />
                          </td>
                          <td className="col-pct">
                            <input
                              aria-label={`Percent for milestone ${i + 1}`}
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={100}
                              value={Number.isFinite(row.percent) ? row.percent : ""}
                              onChange={(e) => setPayments(proposal.payments.map((r, j) => (j === i ? { ...r, percent: e.target.value === "" ? 0 : Number(e.target.value) } : r)))}
                            />
                          </td>
                          <td className="col-amt amount">{paymentsValid(proposal) ? formatMoney(brief.currency, row.amount) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!paymentsValid(proposal) && (
                  <p className="error" role="alert">
                    Percentages total {total}%. They must add up to 100%.
                  </p>
                )}
              </>
            )}
          </section>
        ))}
      </article>

      <div className="bottom-bar" role="toolbar" aria-label="Proposal actions">
        <button type="button" className="btn btn-primary" onClick={onCopy} disabled={busy === "copy"}>
          Copy
        </button>
        <button type="button" className="btn btn-secondary" onClick={onDownload} disabled={busy === "download"}>
          {busy === "download" ? "Preparing…" : "Download"}
        </button>
        <div className="more" ref={moreRef}>
          <button type="button" className="btn btn-secondary" aria-haspopup="menu" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
            More
          </button>
          {moreOpen && (
            <div className="menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  onRegenerate();
                }}
              >
                Regenerate
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  onBack();
                }}
              >
                Back to brief
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
