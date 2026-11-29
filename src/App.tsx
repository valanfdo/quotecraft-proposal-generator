import { useEffect, useRef, useState } from "react";
import type { Brief, Errors, GenerateResponse, Proposal } from "./types";
import { BriefForm } from "./components/BriefForm";
import { ProposalView } from "./components/ProposalView";
import { Generating } from "./components/Generating";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { FIELD_ORDER, validateAll, validateField } from "./lib/validation";
import { buildProposal, paymentsValid, toApiBrief } from "./lib/proposal";
import { copyProposal, downloadDocx } from "./lib/export";
import { loadDraft, loadProfile, saveDraft, saveProfile } from "./lib/storage";
import { sampleBrief } from "./lib/sample";

type Step = "brief" | "generating" | "proposal";
const GENERATION_TIMEOUT_MS = 120_000;

function emptyBrief(): Brief {
  const profile = loadProfile();
  return {
    consultancyName: profile?.consultancyName ?? "",
    consultancyDescription: profile?.consultancyDescription ?? "",
    clientCompany: "",
    contactName: "",
    contactRole: "",
    industry: "",
    industryOther: "",
    projectTitle: "",
    callNotes: "",
    price: "",
    currency: "USD",
    startDate: "",
    durationWeeks: "",
    paymentTerms: "30-40-30",
    paymentTermsCustom: "",
    deliverables: "",
    outOfScope: "",
  };
}

const initialDraft = loadDraft();

export default function App() {
  const [brief, setBrief] = useState<Brief>(() => ({ ...emptyBrief(), ...(initialDraft?.brief ?? {}) }));
  const [proposal, setProposal] = useState<Proposal | null>(initialDraft?.proposal ?? null);
  const [step, setStep] = useState<Step>(initialDraft?.proposal && initialDraft.step === "proposal" ? "proposal" : "brief");
  const [errors, setErrors] = useState<Errors>({});
  const [genError, setGenError] = useState<string | null>(null);
  const [profileCollapsed, setProfileCollapsed] = useState(() => {
    const p = loadProfile();
    return Boolean(p && !validateField("consultancyName", { ...emptyBrief(), ...p }));
  });
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [busy, setBusy] = useState<"copy" | "download" | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const prevStepRef = useRef<Step>("brief");

  // Persist the consultancy profile and the single working draft.
  useEffect(() => {
    saveProfile({ consultancyName: brief.consultancyName, consultancyDescription: brief.consultancyDescription });
  }, [brief.consultancyName, brief.consultancyDescription]);
  useEffect(() => {
    const t = setTimeout(() => saveDraft({ brief, proposal, step: step === "proposal" ? "proposal" : "brief" }), 400);
    return () => clearTimeout(t);
  }, [brief, proposal, step]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const focusFirstError = (errs: Errors) => {
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (!first) return;
    if (first === "consultancyName" || first === "consultancyDescription") setProfileCollapsed(false);
    setTimeout(() => {
      const el = document.getElementById(`f-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 50);
  };

  async function generate() {
    const errs = validateAll(brief);
    if (Object.values(errs).some(Boolean)) {
      setErrors(errs);
      setStep("brief");
      focusFirstError(errs);
      return;
    }
    setErrors({});
    setGenError(null);
    prevStepRef.current = step === "generating" ? "brief" : step;
    setStep("generating");

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = setTimeout(() => ctrl.abort("timeout"), GENERATION_TIMEOUT_MS);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toApiBrief(brief)),
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `Server error (${res.status}).`);
      setProposal(buildProposal(data as GenerateResponse, brief));
      setStep("proposal");
    } catch (err) {
      if (ctrl.signal.aborted && ctrl.signal.reason !== "timeout") {
        // User cancelled: return to where they were.
        setStep(prevStepRef.current === "proposal" && proposal ? "proposal" : "brief");
        return;
      }
      const msg = ctrl.signal.aborted
        ? "The AI took too long to respond. Your inputs are kept."
        : err instanceof Error
          ? err.message
          : "Something went wrong.";
      setGenError(msg);
      setStep("brief");
    } finally {
      clearTimeout(timer);
      abortRef.current = null;
    }
  }

  async function handleCopy() {
    if (!proposal) return;
    if (!paymentsValid(proposal)) return setToast({ msg: "Fix the payment percentages so they total 100% first.", kind: "err" });
    setBusy("copy");
    try {
      await copyProposal(brief, proposal);
      setToast({ msg: "Copied. Paste into Word or Google Docs.", kind: "ok" });
    } catch {
      setToast({ msg: "Couldn't copy in this browser. Try Download .docx instead.", kind: "err" });
    } finally {
      setBusy(null);
    }
  }

  async function handleDownload() {
    if (!proposal) return;
    if (!paymentsValid(proposal)) return setToast({ msg: "Fix the payment percentages so they total 100% first.", kind: "err" });
    setBusy("download");
    try {
      await downloadDocx(brief, proposal);
      setToast({ msg: "Word document downloaded.", kind: "ok" });
    } catch (e) {
      console.error(e);
      setToast({ msg: "Couldn't create the Word file. Please try again.", kind: "err" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <span className="wordmark">
            <span className="logo" aria-hidden="true">Q</span>QuoteCraft
          </span>
          <ol className="stepper" aria-label="Progress">
            <li className={step === "brief" ? "active" : "done"} aria-current={step === "brief" ? "step" : undefined}>
              <span className="dot">1</span>Brief
            </li>
            <li className={step !== "brief" ? "active" : ""} aria-current={step !== "brief" ? "step" : undefined}>
              <span className="dot">2</span>Proposal
            </li>
          </ol>
        </div>
      </header>

      <main className="main">
        {step === "brief" && (
          <BriefForm
            brief={brief}
            errors={errors}
            profileCollapsed={profileCollapsed}
            onEditProfile={() => setProfileCollapsed(false)}
            onChange={(patch) => setBrief((b) => ({ ...b, ...patch }))}
            onErrors={setErrors}
            onSubmit={generate}
            genError={genError}
            onDismissError={() => setGenError(null)}
            onSample={() => {
              setBrief((b) => ({ ...b, ...sampleBrief(b) }));
              setErrors({});
            }}
            hasProposal={Boolean(proposal)}
            onViewProposal={() => setStep("proposal")}
          />
        )}
        {step === "generating" && <Generating onCancel={() => abortRef.current?.abort("cancel")} />}
        {step === "proposal" && proposal && (
          <ProposalView
            brief={brief}
            proposal={proposal}
            onChange={setProposal}
            onBack={() => setStep("brief")}
            onRegenerate={() => setConfirmRegen(true)}
            onCopy={handleCopy}
            onDownload={handleDownload}
            busy={busy}
          />
        )}
      </main>

      {confirmRegen && (
        <ConfirmDialog
          title="Regenerate proposal?"
          body="This will replace your edits."
          confirmLabel="Regenerate"
          onCancel={() => setConfirmRegen(false)}
          onConfirm={() => {
            setConfirmRegen(false);
            generate();
          }}
        />
      )}

      <div className="toast-region" aria-live="polite">
        {toast && <div className={`toast toast-${toast.kind}`}>{toast.msg}</div>}
      </div>
    </div>
  );
}
