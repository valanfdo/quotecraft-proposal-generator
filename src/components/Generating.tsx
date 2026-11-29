import { useEffect, useState } from "react";

const MESSAGES = ["Reading your call notes…", "Drafting the scope…", "Listing assumptions…", "Building the timeline…", "Polishing the wording…"];

export function Generating({ onCancel }: { onCancel: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="generating">
      <div className="gen-status" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <span>{MESSAGES[i]}</span>
        <button type="button" className="link" onClick={onCancel}>
          Cancel
        </button>
      </div>
      <article className="doc" aria-hidden="true">
        <div className="sk sk-h1" />
        <div className="sk sk-line w60" />
        <div className="sk sk-line w40" />
        {Array.from({ length: 8 }, (_, n) => (
          <div key={n} className="sk-section">
            <div className="sk sk-h2" />
            <div className="sk sk-line" />
            <div className="sk sk-line" />
            <div className="sk sk-line w80" />
          </div>
        ))}
      </article>
    </div>
  );
}
