/* ---------------------------------------------------------------------------
   THE ORDER THINGS ARRIVE IN (rule 13).

     1  the picture of the welcome, on a first visit: index.html draws it and
        its words before any code is here (scripts/first-screen.ts), as a
        cover that is lifted off the very same picture;
     2  the screen asked for, alone;
     3  once it has everything it shows: the other screens of the same space,
        one after another, then the files kept for offline.

   Nothing of 3 may start during 2: it used to, and the first picture waited
   behind sixty files nobody had asked for.
   ------------------------------------------------------------------------ */
import { MOTION, motionReduced } from "./motion";

const COVER = "first-picture";
const cover = () => document.getElementById(COVER);

/** Whether index.html is showing the welcome's picture over the page. */
export const isCovered = () => cover() !== null;

/** Takes the cover off once `picture`, right under it, can be drawn. */
export async function liftCover(picture?: HTMLImageElement | null): Promise<void> {
  await picture?.decode().catch(() => undefined);
  const node = cover();
  if (!node || node.dataset.lifting !== undefined) return;
  node.dataset.lifting = "";
  const done = () => node.remove();
  if (motionReduced()) return done();
  /* What is alike on both does not change; the controls come in around it. */
  node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.reveal, easing: "ease", fill: "forwards" }).finished.then(done, done);
}

const once = (target: EventTarget, ...names: string[]) =>
  new Promise<void>((done) => names.forEach((name) => target.addEventListener(name, () => done(), { once: true })));

/** Resolves when the screen has all it shows, 8 s at the latest. */
export async function screenSettled(): Promise<void> {
  const shown = async () => {
    if (document.readyState !== "complete") await once(window, "load");
    await Promise.all(
      Array.from(document.images, (img) => (img.complete || img.loading === "lazy" ? undefined : once(img, "load", "error"))),
    );
  };
  await Promise.race([shown(), new Promise((late) => setTimeout(late, 8000))]);
  await new Promise<void>((idle) => ("requestIdleCallback" in window ? requestIdleCallback(() => idle(), { timeout: 2000 }) : setTimeout(idle, 200)));
}
