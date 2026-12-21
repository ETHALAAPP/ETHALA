/* ---------------------------------------------------------------------------
   Waiting for a routed screen to be really there before a view transition
   takes its second snapshot.

   Inside a view transition's update callback the page is not painted, so the
   wait is on timers rather than animation frames (which a browser may hold
   back). The screen is settled once no route placeholder (RouteLoading,
   `data-route-loading`) is shown, `accept` agrees, and the address has stayed
   the same for one more tick — a redirect (`<Navigate replace>`) right after
   the first render is captured as the final screen, not the hop.
   ------------------------------------------------------------------------ */

const TICK_MS = 16;

const loading = () =>
  [...document.querySelectorAll("[data-route-loading]")].some((el) => el.getClientRects().length > 0);

/** Resolves when the screen has settled, or after `limit` ms whatever its state. */
export function routeSettled(accept: () => boolean = () => true, limit = 1200): Promise<void> {
  const start = performance.now();
  let last = "";
  return new Promise((resolve) => {
    const tick = () => {
      const at = window.location.pathname + window.location.search;
      if ((at === last && !loading() && accept()) || performance.now() - start > limit) return resolve();
      last = at;
      window.setTimeout(tick, TICK_MS);
    };
    window.setTimeout(tick, 0);
  });
}
