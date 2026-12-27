import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { MOTION } from "@/lib/motion";
import { dragSheet, seam, sheetOf, type Sheet } from "@/lib/sheet-drag";

/** What a mouse takes a sheet by; a finger takes it anywhere it does not scroll. */
export const GRIP = "[data-sheet-grip]";

/** How long a sheet waits, held where it was let go, for the screen to close
    it (ms): an address that goes back answers a little later than a state. */
const ANSWER = 200;

/**
 * A panel that rises from the bottom edge, follows a finger back down, and
 * stays drawn until it has gone (`mounted`).
 *
 * It decides nothing by itself. A release that sends it away calls `dismiss`,
 * as the close button does: when the screen agrees (`open` becomes false) it
 * leaves at the finger's own speed; when it asks something first — an animal
 * being described and not saved — `dismiss` returns false, and the sheet comes
 * back to its place at once.
 */
export function useBottomSheet(open: boolean, dismiss: () => unknown) {
  const [mounted, setMounted] = useState(open);
  const [face, attach] = useState<HTMLElement | null>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const sheet = useRef<Sheet | null>(null);
  const thrown = useRef<number>();
  const now = useRef({ open, dismiss });
  if (open && !mounted) setMounted(true);

  useLayoutEffect(() => { now.current = { open, dismiss }; });

  const release = useCallback((to: 0 | 1, speed: number) => {
    if (!to) return sheet.current?.go(0, { speed });
    thrown.current = speed;
    let asked = false;
    flushSync(() => { asked = now.current.dismiss() === false; });
    const until = performance.now() + (asked ? 0 : ANSWER);
    const answered = () => {
      /* Closed, or taken again meanwhile. */
      if (!now.current.open || !sheet.current || sheet.current.flying) return;
      if (performance.now() < until) return void requestAnimationFrame(answered);
      thrown.current = undefined;
      sheet.current.go(0, { speed: 0 });
    };
    answered();
  }, []);

  useLayoutEffect(() => {
    if (!face) return;
    const behind = scrim.current;
    let seamed = behind ? seam(face, behind) : false;
    const sized = new ResizeObserver(() => { if (behind) seamed = seam(face, behind); });
    sized.observe(face);
    const mine = sheetOf({ face, scrim: behind, seamed: () => seamed });
    sheet.current = mine;
    const undrag = dragSheet(face, mine, { from: () => 0, onRelease: release, grip: GRIP });
    return () => {
      sized.disconnect();
      undrag();
      mine.stop();
      sheet.current = null;
    };
  }, [face, release]);

  const first = useRef(true);
  useLayoutEffect(() => {
    if (!face || !sheet.current) { first.current = true; return; }
    const speed = thrown.current;
    thrown.current = undefined;
    /* On its way out it answers nothing: the screen behind already does. */
    face.style.pointerEvents = open ? "" : "none";
    if (open) sheet.current.go(0, first.current ? { from: 1 } : {});
    else sheet.current.go(1, { speed }, () => setMounted(false));
    first.current = false;
  }, [face, open]);

  /* Nor does the veil, soon: it clears slowly, and the screen behind must not
     wait for it. Not at once: a second tap that comes right after the one that
     closed was for the veil, not for what is under it. */
  useLayoutEffect(() => {
    const behind = scrim.current;
    if (open || !behind) return;
    const was = behind.style.pointerEvents;
    const late = window.setTimeout(() => { behind.style.pointerEvents = "none"; }, MOTION.press);
    return () => {
      window.clearTimeout(late);
      behind.style.pointerEvents = was;
    };
  }, [face, open]);

  return { mounted: mounted || open, attach, scrim };
}
