import { useCallback, useEffect, useRef, useState } from "react";

import { motionReduced } from "@/lib/motion";

/** How long a panel takes to fold back into its button (index.css, `.notif-panel`). */
export const FOLD_MS = 340;

/**
 * A panel that grows out of its button and goes back into it: the bell's, and
 * « Filtres » on a desktop. One way to open for both, so they answer a press
 * in the same time.
 *
 * It is put on the page closed and opened in the same frame. The browser is
 * made to settle the closed shape first (`attach`), which is what gives the
 * transition somewhere to start from; waiting for that shape to be painted
 * cost two frames before anything moved. `mounted` keeps it drawn while it
 * folds; opened again meanwhile, it turns back from where it is.
 */
export function useUnfold() {
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const panel = useRef<HTMLElement | null>(null);
  const wanted = useRef(false);
  const timer = useRef<number>();

  const start = useCallback(() => {
    if (!panel.current || !wanted.current) return;
    void getComputedStyle(panel.current).transform;
    setShown(true);
  }, []);
  /** The `ref` of the panel's frame. */
  const attach = useCallback((el: HTMLElement | null) => {
    panel.current = el;
    start();
  }, [start]);
  const unfold = useCallback(() => {
    window.clearTimeout(timer.current);
    wanted.current = true;
    setMounted(true);
    start();
  }, [start]);
  const fold = useCallback(() => {
    window.clearTimeout(timer.current);
    wanted.current = false;
    setShown(false);
    timer.current = window.setTimeout(() => setMounted(false), motionReduced() ? 0 : FOLD_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { mounted, shown, attach, unfold, fold };
}
