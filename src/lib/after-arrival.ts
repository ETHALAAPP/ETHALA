/* ---------------------------------------------------------------------------
   AFTER THE ARRIVAL — what a screen can start without being seen to wait.

   A screen that opens is drawn whole before the browser takes its picture and
   moves it. Whatever it builds in that moment is time the finger waits for the
   movement to begin. Something heavy that has its own way of appearing (a map
   and its drawing programs) starts once the screen has landed.
   ------------------------------------------------------------------------ */

/** Said on <html> while one screen gives way to another. */
const MOVING = ["data-profile-motion", "data-tab-motion", "data-screen-motion", "data-space-motion", "data-welcome-motion"];
const moving = (root: Element) => MOVING.some((name) => root.hasAttribute(name));
/** A movement that never says it ended does not hold anything back longer. */
const LONGEST_MS = 1500;

/** Runs `run` once no screen is moving: now, when none is. Returns the way to
    give it up. */
export function afterArrival(run: () => void): () => void {
  const root = document.documentElement;
  if (!moving(root)) {
    run();
    return () => {};
  }
  let frame = 0;
  const stop = () => {
    watch.disconnect();
    window.clearTimeout(late);
    cancelAnimationFrame(frame);
  };
  const go = () => {
    stop();
    run();
  };
  /* A frame later: the last one of the movement is not the one that waits. */
  const watch = new MutationObserver(() => {
    if (moving(root)) return;
    watch.disconnect();
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(go); });
  });
  const late = window.setTimeout(go, LONGEST_MS);
  watch.observe(root, { attributes: true, attributeFilter: MOVING });
  return stop;
}
