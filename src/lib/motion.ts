import { useSyncExternalStore } from "react";

/* ---------------------------------------------------------------------------
   THE MOTION SYSTEM — the one place that says how ETHALA moves.

   The CSS half is the token block at the top of `src/index.css`
   (`--ease-move`, `--motion-panel`…); these are the same values for the
   movements a script starts (WAAPI, the map camera, the card loop). Choose by
   what the interaction IS, not by taste:

     press    150 ms  ease-out   a control answering a press or a hover
     reveal   190 ms  move       a control opening on its own name
                                 (the Back button, a map pin)
     panel    300 ms  move       something unfolding or sliding in place
                                 (disclosures, tabs' capsule, rows)
     cards    335 ms  cubic out  the infinite card loop
     page     360 ms  move       one screen replacing another
     sheet    430 ms  move       a large surface arriving over the screen

   Anything a person can trigger twice quickly must be retargetable: a CSS
   transition, or a script that starts from the state on screen. Keyframes are
   for arrivals only.
   ------------------------------------------------------------------------ */

export const EASE_OUT = "cubic-bezier(.23,1,.32,1)";
export const EASE_MOVE = "cubic-bezier(.22,.8,.24,1)";

export const MOTION = { press: 150, reveal: 190, panel: 300, cards: 335, page: 360, sheet: 430 } as const;

const QUERY = "(prefers-reduced-motion: reduce)";

/** Reduced motion, from the device OR from Paramètres (the `reduce-motion`
    class `DemoProvider` sets). Every scripted movement asks this. */
export function motionReduced(): boolean {
  return document.documentElement.classList.contains("reduce-motion") || window.matchMedia(QUERY).matches;
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  const preference = new MutationObserver(onChange);
  media.addEventListener("change", onChange);
  preference.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    media.removeEventListener("change", onChange);
    preference.disconnect();
  };
}

/** The same answer, live, for a component. */
export function useMotionReduced(): boolean {
  return useSyncExternalStore(subscribe, motionReduced, () => false);
}

/** The card loop's deceleration, shared with whatever moves with it. */
export const settle = (t: number) => 1 - (1 - t) ** 3;
