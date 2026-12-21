/* ---------------------------------------------------------------------------
   The arrival after opening an account: one cross-fade from the last sign-up
   step to the owner's Accueil (styles: `html[data-welcome-motion]` in
   index.css).

   Finishing may walk back through the journey's history entries before the
   destination replaces them (register-history). The update callback holds
   the old picture on screen until the destination has actually rendered, so
   those intermediate hops are never painted. A rare, once-per-account moment:
   it may take a little longer than an ordinary navigation.
   ------------------------------------------------------------------------ */

const LIMIT_MS = 1200;

function arrived(path: string) {
  return (
    window.location.pathname === path &&
    !!document.querySelector("main") &&
    !document.querySelector("main [aria-busy=true], main [data-loading-shape]")
  );
}

function until(path: string): Promise<void> {
  const start = performance.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (arrived(path) || performance.now() - start > LIMIT_MS) resolve();
      else requestAnimationFrame(tick);
    };
    /* rAF is paused in a hidden tab; the timeout still settles it. */
    requestAnimationFrame(tick);
    window.setTimeout(resolve, LIMIT_MS);
  });
}

/** Run `go` (the navigation) inside the welcome cross-fade when motion is allowed. */
export function welcomeTransition(destination: string, go: () => void) {
  const root = document.documentElement;
  const allowed =
    typeof document.startViewTransition === "function" &&
    !root.classList.contains("reduce-motion") &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!allowed) return go();

  const path = destination.split(/[?#]/)[0] || "/";
  root.dataset.welcomeMotion = "";
  const transition = document.startViewTransition(async () => {
    go();
    await until(path);
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  transition.ready.catch(() => {
    /* Skipped (hidden tab, another transition): the navigation still ran. */
  });
  transition.finished.finally(() => {
    delete root.dataset.welcomeMotion;
  });
}
