import "./success-mark.css";

/** One non-looping acknowledgement. Callers supply the actual outcome in text. */
export default function SuccessMark() {
  return (
    <span aria-hidden="true" data-success="" className="success-mark">
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="24" cy="24" r="21" />
        <path pathLength="1" d="m14 24 7 7 13-14" />
      </svg>
    </span>
  );
}
