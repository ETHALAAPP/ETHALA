import { Paperplane } from "@/components/icons/symbols";

import "./success-mark.css";

/** One non-looping acknowledgement. Callers supply the actual outcome in text.
    `sent`: a request really left — the plane takes off once and settles,
    where any other success draws a check. */
export default function SuccessMark({ sent = false }: { sent?: boolean }) {
  return (
    <span aria-hidden="true" data-success={sent ? "sent" : ""} className="success-mark">
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="24" cy="24" r="21" />
        {!sent && <path pathLength="1" d="m14 24 7 7 13-14" />}
      </svg>
      {sent && <span className="success-mark-plane rtl:-scale-x-100"><Paperplane className="symbol-medium symbol-takeoff size-6" /></span>}
    </span>
  );
}
