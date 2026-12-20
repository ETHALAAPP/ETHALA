import type { ReactNode } from "react";

/** Keep the same DOM through both directions so a second toggle can reverse
 * the transition. The controlling button stays outside this region. */
export default function DetailReveal({ id, open, children }: {
  id: string;
  open: boolean;
  children: ReactNode;
}) {
  return (
    <div id={id} className="detail-reveal" aria-hidden={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
