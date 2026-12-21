/* ---------------------------------------------------------------------------
   The arrival after opening an account: the same horizontal push as the
   Accueil's views (Mes animaux ↔ Explorer), from the last sign-up step to the
   owner's Accueil. Styles: `html[data-welcome-motion]` in profile-motion.css.

   - the step's page leaves to the inline start while the Accueil's page
     enters from the inline end (one curve, one duration: one push);
   - the step's own bars (back + progress, action bar) fade out in place
     while the Accueil's header, views bar and phone bar fade in, in sync;
   - the step's ground cross-fades into the Accueil's: nothing white between.

   `finish` — saving the account AND navigating — runs inside the update
   callback, after the step was captured: saved earlier, the step would
   re-render signed in (and redirect) before its picture is taken. Finishing
   may walk back through the journey's history entries before the destination
   replaces them (register-history); the callback holds the old picture until
   the Accueil has settled, so those hops are never painted. ProfileRouter
   stands aside while this runs.
   ------------------------------------------------------------------------ */

import { routeSettled } from "@/lib/route-settled";

/**
 * Run `finish` inside the welcome push when motion is allowed, or straight
 * away. `finish` returns false when it did not leave (the save was refused):
 * the screen then stays as it is, with no movement.
 */
export function welcomeTransition(destination: string, finish: () => boolean) {
  const root = document.documentElement;
  const allowed =
    typeof document.startViewTransition === "function" &&
    !root.classList.contains("reduce-motion") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* The step's screen: the element around its <main> (FlowScreen). */
  const flow = document.querySelector("main")?.parentElement;
  if (!allowed || !flow || flow.classList.contains("workspace-shell")) {
    finish();
    return;
  }

  const path = destination.split(/[?#]/)[0] || "/";
  flow.setAttribute("data-welcome-flow", "");
  root.dataset.welcomeMotion = "";
  /* Forward: the new page comes from the inline end, mirrored in Arabic. */
  root.style.setProperty("--tab-dir", root.dir === "rtl" ? "-1" : "1");

  const clear = () => {
    delete root.dataset.welcomeMotion;
    root.style.removeProperty("--tab-dir");
    flow.removeAttribute("data-welcome-flow");
  };
  const transition = document.startViewTransition(async () => {
    if (!finish()) {
      transition.skipTransition();
      return;
    }
    await routeSettled(() => window.location.pathname === path && !!document.querySelector(".workspace-shell > main"));
    window.scrollTo({ top: 0, behavior: "instant" });
    /* The push is the arrival: the Accueil's own entrance would play twice. */
    document.querySelectorAll<HTMLElement>(".workspace-shell .page-in").forEach((el) => {
      el.style.animation = "none";
    });
  });
  transition.ready.catch(() => {
    /* Skipped (refused save, hidden tab, another transition): the DOM update still ran. */
  });
  transition.finished.finally(clear);
}
