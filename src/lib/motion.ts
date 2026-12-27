/* ---------------------------------------------------------------------------
   THE MOTION SYSTEM — the one place that says how ETHALA moves.

   The CSS half is the token block at the top of `src/index.css`
   (`--ease-move`, `--motion-panel`…); these are the same values for the
   movements a script starts (WAAPI, the map camera, the card loop). Choose by
   what the interaction IS, not by taste:

     press    150 ms  ease-out   a control answering a press or a hover
     change   180 ms  ease-out   a small thing changing where it stands
                                 (an icon, a word, a dot)
     reveal   200 ms  move       something opening on itself (the Back
                                 button, a map pin); a colour, an outline or
                                 an opacity
     panel    300 ms  move       something unfolding or sliding in place
                                 (disclosures, tabs' capsule, rows)
     cards    wheel      the stacked card carousels (`src/lib/wheel-stack.ts`)
     page     360 ms  move       one screen replacing another
     sheet    430 ms  move       a large surface arriving over the screen
     space    520 ms  standard   the theme crossfade between the two spaces
     theme    640 ms  spread     the circle of light or dark opening from the
                                 finger to the farthest corner

   There is no other duration. A panel opens with its content already in it.
   (The icons' own animations keep the times of the approved icon system.)

   Anything a person can trigger twice quickly must be retargetable: a CSS
   transition, or a script that starts from the state on screen. Keyframes are
   for arrivals only.
   ------------------------------------------------------------------------ */

export const EASE_MOVE = "cubic-bezier(.22,.8,.24,1)";

/** A sheet: quick to answer, long to settle (`--ease-drawer`). */
export const EASE_DRAWER = "cubic-bezier(.32,.72,0,1)";

/** A circle growing over the whole screen: its start is seen, its end is soft. */
export const EASE_SPREAD = "cubic-bezier(.45,.05,.2,1)";

export const MOTION = { press: 150, change: 180, reveal: 200, panel: 300, page: 360, sheet: 430, theme: 640 } as const;

const QUERY = "(prefers-reduced-motion: reduce)";

/** Reduced motion, from the device OR from Paramètres (the `reduce-motion`
    class `DemoProvider` sets). Every scripted movement asks this. */
export function motionReduced(): boolean {
  return document.documentElement.classList.contains("reduce-motion") || window.matchMedia(QUERY).matches;
}

