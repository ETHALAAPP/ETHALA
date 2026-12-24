/* ---------------------------------------------------------------------------
   THE MOTION SYSTEM — the one place that says how ETHALA moves.

   The CSS half is the token block at the top of `src/index.css`
   (`--ease-move`, `--motion-panel`…); these are the same values for the
   movements a script starts (WAAPI, the map camera, the card loop). Choose by
   what the interaction IS, not by taste:

     press    150 ms  ease-out   a control answering a press or a hover
     reveal   190 ms  move       a control opening on its own name
                                 (the Back button, a map pin)
     fade     200 ms  ease-out   a colour, an outline, an opacity in place
     panel    300 ms  move       something unfolding or sliding in place
                                 (disclosures, tabs' capsule, rows)
     cards    spring     the infinite card loop (`CARD_SPRING`)
     page     360 ms  move       one screen replacing another
     sheet    430 ms  move       a large surface arriving over the screen
     space    520 ms  standard   the theme crossfade between the two spaces

   Anything a person can trigger twice quickly must be retargetable: a CSS
   transition, or a script that starts from the state on screen. Keyframes are
   for arrivals only.
   ------------------------------------------------------------------------ */

export const EASE_MOVE = "cubic-bezier(.22,.8,.24,1)";

export const MOTION = { press: 150, reveal: 190, fade: 200, panel: 300, page: 360, sheet: 430 } as const;

const QUERY = "(prefers-reduced-motion: reduce)";

/** Reduced motion, from the device OR from Paramètres (the `reduce-motion`
    class `DemoProvider` sets). Every scripted movement asks this. */
export function motionReduced(): boolean {
  return document.documentElement.classList.contains("reduce-motion") || window.matchMedia(QUERY).matches;
}

/** The infinite card loop's spring (per second², per second): ω ≈ 16 rad/s,
    damping ratio ≈ 0.86 — lands in about a third of a second with an
    overshoot under 1 %, imperceptible: no bounce. */
export const CARD_SPRING = { stiffness: 260, damping: 28 } as const;
