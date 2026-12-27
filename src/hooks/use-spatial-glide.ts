import { useLayoutEffect, useRef, type RefObject } from "react";

import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";

/**
 * A SCREEN THAT RECOMPOSES — when a panel opens beside it, a column slides to
 * make room (`frame`, by its own CSS transition) and what it holds is laid out
 * again at once, in the new width. Here each named piece goes from where and
 * how large it was to where it now is, on the frame's own clock: same start,
 * same duration, same curve, so the panel, the column and what is inside are
 * one movement. Turned back on its way, it leaves from what is on the screen.
 *
 * `"scale"`: a picture, drawn larger or smaller. `"words"`: a text broken into
 * other lines in the other width; the lines it had travel with it and give way
 * to the new ones. `"over"`: a control that changes place around the card
 * between the two, over its corner and never across it: rising, it goes up
 * first, and coming down it goes aside first.
 */
export type Pieces = Readonly<Record<string, "scale" | "words" | "over">>;

type Spot = { x: number; y: number; width: number; height: number; opacity: number };
type Scene = { spots: Map<string, Spot>; words: Map<string, { copy: HTMLElement; shown: number }> };

const ID = "spatial";
const mine = (el: Element) => el.getAnimations().filter((animation) => animation.id === ID);

/** Where a piece is, seen from the frame, wherever the frame itself is. */
function spotOf(el: HTMLElement, frame: DOMRect): Spot {
  const box = el.getBoundingClientRect();
  return { x: box.x - frame.x, y: box.y - frame.y, width: box.width, height: box.height, opacity: Number(getComputedStyle(el).opacity) };
}

const soft = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** From (dx, dy) to its place, around the corner. */
const around = (dx: number, dy: number): Keyframe[] => Array.from({ length: 13 }, (_, i) => {
  const t = i / 12, first = 1 - soft(t / 0.62), then = 1 - soft((t - 0.38) / 0.62);
  return { offset: t, transform: `translate(${dx * (dy > 0 ? then : first)}px, ${dy * (dy > 0 ? first : then)}px)` };
});

export function useSpatialGlide(frame: RefObject<HTMLElement>, state: unknown, pieces: Pieces): void {
  const settled = useRef(state);
  const before = useRef<Scene | null>(null);
  /** The former lines of each text, while they give way. */
  const leaving = useRef(new Map<string, HTMLElement>());

  /* Read before React lays the screen out again: afterwards, where things
     were — in the middle of a movement, above all — is lost. Only reads. */
  if (settled.current !== state && !before.current && frame.current && !motionReduced()) {
    const root = frame.current, box = root.getBoundingClientRect();
    const scene: Scene = { spots: new Map(), words: new Map() };
    for (const [find, kind] of Object.entries(pieces)) {
      const el = root.querySelector<HTMLElement>(find);
      if (!el) continue;
      const spot = spotOf(el, box);
      scene.spots.set(find, spot);
      if (kind !== "words") continue;
      const copy = el.cloneNode(true) as HTMLElement;
      copy.style.cssText = `position:absolute;left:0;top:0;margin:0;width:${el.offsetWidth}px;max-width:none;pointer-events:none`;
      const gone = leaving.current.get(find);
      scene.words.set(find, { copy, shown: gone ? Number(getComputedStyle(gone).opacity) : 0 });
    }
    before.current = scene;
  }

  useLayoutEffect(() => {
    settled.current = state;
    const scene = before.current, root = frame.current;
    before.current = null;
    if (!scene || !root) return;
    leaving.current.forEach((copy) => copy.remove());
    leaving.current.clear();

    const slide = root.getAnimations().find((a): a is CSSTransition => a instanceof CSSTransition && a.transitionProperty === "transform");
    const own = getComputedStyle(root).transitionTimingFunction.match(/^(?:[a-z-]+\([^)]*\)|[a-z-]+)/)?.[0];
    const timing = {
      duration: Number(slide?.effect?.getTiming().duration ?? MOTION.page),
      easing: slide && own ? own : EASE_MOVE,
      id: ID,
    };
    const box = root.getBoundingClientRect();
    const rtl = getComputedStyle(root).direction === "rtl";
    /** From `was` to its own place. A text is held by the side it is read from. */
    const travel = (el: HTMLElement, was: Spot, is: Spot, scaled: boolean, back = false) => {
      const side = scaled ? 0.5 : rtl ? 1 : 0;
      const dx = was.x + was.width * side - (is.x + is.width * side), dy = was.y + was.height / 2 - (is.y + is.height / 2);
      const size = scaled && is.width ? was.width / is.width : 1;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(size - 1) < 0.002) return;
      const there = { transform: `translate(${dx}px, ${dy}px) scale(${size})` }, here = { transform: "none" };
      el.animate(back ? [here, there] : [there, here], { ...timing, fill: "both" }).onfinish = ({ currentTarget }) => (currentTarget as Animation).cancel();
    };

    for (const [find, kind] of Object.entries(pieces)) {
      const el = root.querySelector<HTMLElement>(find), was = scene.spots.get(find);
      if (!el || !was) continue;
      mine(el).forEach((animation) => animation.cancel());
      const is = spotOf(el, box);
      if (!is.width || !was.width) continue;
      if (kind === "over") {
        const dx = was.x - is.x, dy = was.y - is.y;
        if (Math.hypot(dx, dy) >= 1) el.animate(around(dx, dy), { ...timing, easing: "linear" });
        continue;
      }
      travel(el, was, is, kind === "scale");
      const words = scene.words.get(find);
      if (!words || Math.abs(is.width - was.width) < 1) continue;
      /* The former lines, in the same parent so they are drawn alike, start
         exactly over what was on the screen and go where the new ones go. */
      const { copy, shown } = words;
      copy.removeAttribute("id");
      copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
      copy.setAttribute("aria-hidden", "true");
      copy.inert = true;
      el.after(copy);
      const base = spotOf(copy, box);
      copy.style.left = `${was.x - base.x}px`;
      copy.style.top = `${was.y - base.y}px`;
      leaving.current.set(find, copy);
      travel(copy, { ...is, height: is.height }, was, false, true);
      const { duration } = timing;
      /* One after the other: two texts through each other are read by nobody. */
      copy.animate([{ opacity: was.opacity }, { opacity: 0 }], { duration: duration * 0.32, easing: "ease-out", fill: "forwards", id: ID });
      el.animate([{ opacity: shown }, { opacity: shown, offset: 0.28 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }], { duration, id: ID });
      const done = () => {
        copy.remove();
        if (leaving.current.get(find) === copy) leaving.current.delete(find);
      };
      window.setTimeout(done, duration + 40);
    }
  }, [state, frame, pieces]);
}
