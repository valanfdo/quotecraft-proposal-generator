import { useState, type ReactNode } from "react";
import type { Brief, Errors, FieldKey } from "../types";
import { countWords, formatNumber, parsePrice, todayISO } from "../lib/format";
import { CURRENCIES, CUSTOM_TERMS, INDUSTRIES, PAYMENT_PRESETS } from "../lib/options";
import { NOTES_MAX_WORDS, NOTES_MIN_WORDS, validateField } from "../lib/validation";

interface Props {
  brief: Brief;
  errors: Errors;
  profileCollapsed: boolean;
  onEditProfile: () => void;
  onChange: (patch: Partial<Brief>) => void;
  onErrors: (e: Errors) => void;
  onSubmit: () => void;
  genError: string | null;
  onDismissError: () => void;
  onSample: () => void;
  hasProposal: boolean;
  onViewProposal: () => void;
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: FieldKey;
  label: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label htmlFor={`f-${id}`}>
        {label}
        {required ? <span className="req" aria-hidden="true"> *</span> : <span className="opt"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="error" id={`e-${id}`} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="hint" id={`h-${id}`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function BriefForm(p: Props) {
  const { brief, errors } = p;
  const [optionalOpen, setOptionalOpen] = useState(Boolean(brief.deliverables || brief.outOfScope));

  const blur = (key: FieldKey) => () => {
    const e = validateField(key, brief);
    p.onErrors({ ...errors, [key]: e });
  };
  const set = (key: FieldKey) => (ev: { target: { value: string } }) => {
    p.onChange({ [key]: ev.target.value } as Partial<Brief>);
    // Clear an existing error as soon as the field becomes valid.
    if (errors[key]) {
      const next = { ...brief, [key]: ev.target.value } as Brief;
      p.onErrors({ ...errors, [key]: validateField(key, next) });
    }
  };
  const aria = (key: FieldKey) => ({
    id: `f-${key}`,
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `e-${key}` : `h-${key}`,
    onBlur: blur(key),
  });

  const words = countWords(brief.callNotes);

  return (
    <form
      className="brief"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        p.onSubmit();
      }}
    >
      <header className="page-head">
        <h1>New proposal</h1>
        <p>Paste your call notes, set the price and timeline, and QuoteCraft drafts the proposal.</p>
        <div className="head-links">
          <button type="button" className="link" onClick={p.onSample}>
            Fill with a sample brief
          </button>
          {p.hasProposal && (
            <button type="button" className="link" onClick={p.onViewProposal}>
              View current proposal →
            </button>
          )}
        </div>
      </header>

      {p.genError && (
        <div className="banner banner-error" role="alert">
          <div>
            <strong>Generation failed. Try again.</strong>
            <p>{p.genError}</p>
          </div>
          <div className="banner-actions">
            <button type="submit" className="btn btn-primary btn-sm">
              Retry
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={p.onDismissError}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <section className="card">
        <h2 className="card-title">Your consultancy</h2>
        {p.profileCollapsed ? (
          <div className="profile-summary">
            <div>
              <strong>{brief.consultancyName}</strong>
              {brief.consultancyDescription && <span> — {brief.consultancyDescription}</span>}
            </div>
            <button type="button" className="link" onClick={p.onEditProfile}>
              Edit
            </button>
          </div>
        ) : (
          <>
            <Field id="consultancyName" label="Consultancy name" required error={errors.consultancyName}>
              <input {...aria("consultancyName")} value={brief.consultancyName} onChange={set("consultancyName")} maxLength={80} autoComplete="organization" />
            </Field>
            <Field
              id="consultancyDescription"
              label="One-line description"
              error={errors.consultancyDescription}
              hint="e.g. Cloud and custom software for growing businesses. Saved on this device for next time."
            >
              <input {...aria("consultancyDescription")} value={brief.consultancyDescription} onChange={set("consultancyDescription")} maxLength={200} />
            </Field>
          </>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Client</h2>
        <Field id="clientCompany" label="Client company name" required error={errors.clientCompany}>
          <input {...aria("clientCompany")} value={brief.clientCompany} onChange={set("clientCompany")} maxLength={100} />
        </Field>
        <div className="row-2">
          <Field id="contactName" label="Contact name" required error={errors.contactName}>
            <input {...aria("contactName")} value={brief.contactName} onChange={set("contactName")} maxLength={80} autoComplete="off" />
          </Field>
          <Field id="contactRole" label="Contact role" error={errors.contactRole}>
            <input {...aria("contactRole")} value={brief.contactRole} onChange={set("contactRole")} maxLength={80} placeholder="e.g. Operations Director" />
          </Field>
        </div>
        <Field id="industry" label="Industry" required error={errors.industry}>
          <select {...aria("industry")} value={brief.industry} onChange={set("industry")}>
            <option value="">Choose an industry…</option>
            {INDUSTRIES.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </Field>
        {brief.industry === "Other" && (
          <Field id="industryOther" label="Which industry?" required error={errors.industryOther}>
            <input {...aria("industryOther")} value={brief.industryOther} onChange={set("industryOther")} maxLength={60} />
          </Field>
        )}
        <Field id="projectTitle" label="Project title" required error={errors.projectTitle} hint='e.g. "Customer portal rebuild"'>
          <input {...aria("projectTitle")} value={brief.projectTitle} onChange={set("projectTitle")} maxLength={100} />
        </Field>
      </section>

      <section className="card">
        <h2 className="card-title">Call notes</h2>
        <Field
          id="callNotes"
          label="Discovery call notes"
          required
          error={errors.callNotes}
          hint="Paste your raw notes: the client's problem, what they want, systems involved, budget or deadline hints."
        >
          <textarea {...aria("callNotes")} rows={10} value={brief.callNotes} onChange={set("callNotes")} />
        </Field>
        <p className={`word-count${words > 0 && words < NOTES_MIN_WORDS ? " warn" : ""}${words > NOTES_MAX_WORDS ? " over" : ""}`} aria-live="polite">
          {words.toLocaleString()} {words === 1 ? "word" : "words"}
          {words < NOTES_MIN_WORDS ? ` · minimum ${NOTES_MIN_WORDS}` : ""}
        </p>
      </section>

      <section className="card">
        <h2 className="card-title">Commercials</h2>
        <div className="row-price">
          <Field id="price" label="Fixed price" required error={errors.price}>
            <input
              {...aria("price")}
              inputMode="decimal"
              value={brief.price}
              onChange={set("price")}
              onBlur={() => {
                const n = parsePrice(brief.price);
                const formatted = Number.isFinite(n) && n > 0 ? formatNumber(n) : brief.price;
                p.onChange({ price: formatted });
                p.onErrors({ ...errors, price: validateField("price", { ...brief, price: formatted }) });
              }}
              placeholder="42,000"
            />
          </Field>
          <Field id="currency" label="Currency" required error={errors.currency}>
            <select {...aria("currency")} value={brief.currency} onChange={set("currency")}>
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="row-2">
          <Field id="startDate" label="Start date" required error={errors.startDate}>
            <input {...aria("startDate")} type="date" min={todayISO()} value={brief.startDate} onChange={set("startDate")} />
          </Field>
          <Field id="durationWeeks" label="Duration (weeks)" required error={errors.durationWeeks}>
            <input {...aria("durationWeeks")} type="number" inputMode="numeric" min={1} max={52} step={1} value={brief.durationWeeks} onChange={set("durationWeeks")} />
          </Field>
        </div>
        <Field id="paymentTerms" label="Payment terms" required error={errors.paymentTerms}>
          <select {...aria("paymentTerms")} value={brief.paymentTerms} onChange={set("paymentTerms")}>
            {PAYMENT_PRESETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
            <option value={CUSTOM_TERMS}>Custom</option>
          </select>
        </Field>
        {brief.paymentTerms === CUSTOM_TERMS && (
          <Field id="paymentTermsCustom" label="Custom payment terms" required error={errors.paymentTermsCustom} hint="e.g. 20% on signing, 20% per phase, 20% on launch">
            <input {...aria("paymentTermsCustom")} value={brief.paymentTermsCustom} onChange={set("paymentTermsCustom")} maxLength={300} />
          </Field>
        )}
      </section>

      <section className="card">
        <button type="button" className="collapse-toggle" aria-expanded={optionalOpen} onClick={() => setOptionalOpen((o) => !o)}>
          <span className="card-title">Optional details</span>
          <span className="chev" aria-hidden="true">
            {optionalOpen ? "−" : "+"}
          </span>
        </button>
        {optionalOpen && (
          <div className="collapse-body">
            <Field id="deliverables" label="Key deliverables" hint="One per line, if you already know them.">
              <textarea id="f-deliverables" rows={4} value={brief.deliverables} onChange={set("deliverables")} />
            </Field>
            <Field id="outOfScope" label="Out of scope" hint="One per line. These are added to the Out of Scope section.">
              <textarea id="f-outOfScope" rows={4} value={brief.outOfScope} onChange={set("outOfScope")} />
            </Field>
          </div>
        )}
      </section>

      <div className="sticky-cta">
        <button type="submit" className="btn btn-primary btn-lg btn-block">
          Generate proposal
        </button>
      </div>
    </form>
  );
}
