import { speedometer } from "./deck-motion";
import { keySamples } from "./flight";
import { EASE_DRAWER, MOTION, motionReduced } from "./motion";
import { courseSpan, pullOf, restOf, sheetCourse, veilOf, type Held, type Rest } from "./sheet-motion";
import { STEADY_MOST, steadyStart } from "./steady-start";

/* ---------------------------------------------------------------------------
   A SHEET UNDER A FINGER — the one mechanism of every panel that rises from
   the bottom edge (`ui/sheet`, the welcome's footer).

   Held, it is where the finger is: two styles are written, the transform of
   the sheet and the opacity of the scrim behind it, and nothing is measured.
   Let go, the rest is known to its end and is played whole by the browser's
   compositor. The scrim then clears evenly over the same time: a sheet is
   quick to answer, and a scrim that kept to its place gave the top of the
   screen back in 80 ms. Both can be caught on their way: where they are is
   then read once, from the screen.

   At rest nothing stays written: a raised sheet is an ordinary box.
   ------------------------------------------------------------------------ */

type Parts = {
  /** What moves. */
  face: HTMLElement;
  /** What stands behind it, and fades as it goes. */
  scrim?: HTMLElement | null;
  /** The scrim ends under the sheet's top edge and goes with it (`seam`). */
  seamed?: () => boolean;
  /** How far it goes to be out of sight (px). Its own height when absent. */
  travel?: () => number;
};

export type Sheet = {
  /** Where it stands (px under its raised place). */
  readonly y: number;
  readonly travel: number;
  /** On its way somewhere, by itself. */
  readonly flying: boolean;
  /** Takes it where it is on the screen. */
  hold(): void;
  /** Puts it under the finger. */
  drag(y: number): void;
  /** Goes to a rest. `speed`: what a finger left it with (px/ms); without one
      it was asked for by a press. */
  go(to: Rest, options?: { speed?: number; from?: Rest }, done?: () => void): void;
  /** Leaves nothing behind. */
  stop(): void;
};

/** How far a seamed scrim reaches under the sheet: past its round corners. */
const UNDER = 40;

/**
 * THE SEAM — a scrim blurs what is behind it, again at every frame, and most of
 * a phone's screen is behind the sheet, where nobody sees it. A scrim behind a
 * sheet as wide as the screen is therefore hung from the sheet's top edge
 * (`[data-seam]`): only what shows is blurred, moving or still. Returns
 * whether it is.
 */
export function seam(face: HTMLElement, scrim: HTMLElement): boolean {
  const wide = face.offsetWidth >= document.documentElement.clientWidth - 1;
  scrim.toggleAttribute("data-seam", wide);
  scrim.style.bottom = wide ? `${Math.max(0, face.offsetHeight - UNDER)}px` : "";
  return wide;
}

export function sheetOf({ face, scrim, seamed, travel: far }: Parts): Sheet {
  let y = 0, travel = far?.() ?? face.offsetHeight;
  let held: Held | undefined;
  let flight: { animations: Animation[]; timer: number } | null = null;

  const place = (at: number): Keyframe => ({ transform: `translate3d(0,${at}px,0)` });
  const veil = () => veilOf(y, travel, held);
  const write = () => {
    const at = y ? `translate3d(0,${y}px,0)` : "";
    face.style.transform = at;
    if (!scrim) return;
    const dark = veil();
    scrim.style.opacity = dark < 1 ? String(dark) : "";
    scrim.style.transform = seamed?.() ? at : "";
  };
  const ground = () => {
    if (!flight) return;
    window.clearTimeout(flight.timer);
    flight.animations.forEach((animation) => animation.cancel());
    flight = null;
  };
  const hold = () => {
    if (flight) {
      y = Math.max(0, new DOMMatrixReadOnly(getComputedStyle(face).transform).m42);
      held = scrim ? { y, veil: Number(getComputedStyle(scrim).opacity) } : undefined;
    }
    /* The place first: between the two, the sheet would show at its rest. */
    write();
    ground();
  };

  return {
    get y() { return y; },
    get travel() { return travel; },
    get flying() { return flight !== null; },
    hold() {
      hold();
      travel = far?.() ?? face.offsetHeight;
    },
    drag(to) {
      y = Math.max(0, Math.min(travel, to));
      write();
    },
    go(to, { speed, from } = {}, done) {
      if (from !== undefined && !flight) {
        y = from * travel;
        held = undefined;
      } else hold();
      const start = y, end = to * travel, dark = veil();
      const arrive = () => {
        y = end;
        held = undefined;
        write();
        ground();
        done?.();
      };
      const calm = motionReduced();
      if (start === end && dark === 1 - to && !calm) return arrive();
      /* Less movement: the sheet is there, and only its opacity changes. */
      let frames: Keyframe[], timing: { duration: number; easing: string };
      if (calm) {
        frames = [{ opacity: to ? 1 : 0 }, { opacity: to ? 0 : 1 }].map((frame) => ({ ...frame, transform: "none" }));
        timing = { duration: MOTION.press, easing: "ease-out" };
      } else if (speed === undefined || start === end) {
        frames = [place(start), place(end)];
        timing = { duration: to ? MOTION.panel : MOTION.page, easing: EASE_DRAWER };
      } else {
        const course = sheetCourse(start, to, speed, travel);
        const kept = keySamples([{ values: course, within: 0.3 }], course.length);
        frames = kept.map((i) => ({ offset: i / (course.length - 1), ...place(course[i]) }));
        timing = { duration: courseSpan(course), easing: "linear" };
      }
      /* Thrown, a sheet is gone sooner than a press takes it: what is left of
         the scrim still clears at the pace of a press. */
      const pace = (to ? MOTION.panel : MOTION.page) * Math.abs(1 - to - dark);
      const span = scrim && !calm ? Math.max(timing.duration, pace) : timing.duration;
      const animations = [face.animate(frames, { ...timing, fill: "both" })];
      if (scrim) {
        if (seamed?.()) animations.push(scrim.animate(frames.map(({ offset, transform }) => ({ offset, transform })), { ...timing, fill: "both" }));
        animations.push(scrim.animate([{ opacity: dark }, { opacity: 1 - to }], { duration: span, easing: "linear", fill: "both" }));
      }
      const mine = { animations, timer: 0 };
      const land = () => { if (flight === mine) arrive(); };
      /* The scrim's opacity is the last one there. */
      animations[animations.length - 1].onfinish = land;
      /* Asked for by a press, it starts while what it brings is being painted. */
      const steady = speed === undefined && !calm;
      if (steady) steadyStart(animations);
      /* A page put away draws no frame, and says nothing has finished. */
      mine.timer = window.setTimeout(land, span + 120 + (steady ? STEADY_MOST : 0));
      flight = mine;
    },
    stop() {
      ground();
      y = 0;
      held = undefined;
      write();
    },
  };
}

/** What keeps its own vertical drag inside a sheet. */
const TAKEN = "input[type=range], [role=slider], .maplibregl-map, [data-swipe-ignore]:not(.swipe-row), [data-sheet-ignore]";

/** Something above the finger has been scrolled: pulling down brings it back. */
function scrolledAbove(target: Element, surface: Element): boolean {
  for (let el: Element | null = target; el; el = el === surface ? null : el.parentElement) if (el.scrollTop > 0) return true;
  return false;
}

type Drag = {
  /** Where it rests as the finger touches it. */
  from: () => Rest;
  /** The finger has it: it is about to move. */
  onTake?: () => void;
  onRelease: (to: Rest, speed: number) => void;
  /** The part a mouse can take; a finger takes any part. */
  grip?: string;
};

/**
 * Gives `surface` to the finger. Touch events, not pointer events: only they
 * can tell the browser, at the first move, not to scroll; a pointer is lost
 * the moment it does. Returns how to stop.
 */
export function dragSheet(surface: HTMLElement, sheet: Sheet, { from, onTake, onRelease, grip }: Drag): () => void {
  let pull: { id: number; x: number; y: number; base: number; rest: Rest; target: Element; taken: boolean; caught: boolean } | null = null;
  let speed = speedometer();

  const begin = (id: number, x: number, y: number, target: Element) => {
    speed = speedometer();
    pull = { id, x, y, base: 0, rest: from(), target, taken: false, caught: sheet.flying };
    /* Touched on its way, it stops there; the finger then says where to. */
    if (pull.caught) sheet.hold();
  };
  /** The finger was not for the sheet: caught on its way, it goes on. */
  const leave = () => {
    const was = pull;
    pull = null;
    if (was?.caught) onRelease(was.rest, 0);
  };
  const take = (y: number) => {
    if (!pull) return;
    pull.taken = true;
    onTake?.();
    sheet.hold();
    /* From here, so nothing jumps by what was needed to decide. */
    pull.base = pull.rest && !sheet.y ? sheet.travel : sheet.y;
    pull.y = y;
  };
  const follow = (y: number, at: number) => {
    if (!pull) return;
    const wanted = pull.base + y - pull.y;
    /* Past either end the finger goes on alone, and coming back it has the
       sheet at once, not after the way it went without it. */
    if (wanted < 0) pull.y = y + pull.base;
    else if (wanted > sheet.travel) pull.y = y + pull.base - sheet.travel;
    sheet.drag(wanted);
    speed.add(y, at);
  };
  const end = (at: number, given: boolean) => {
    const was = pull;
    if (!was?.taken) return leave();
    pull = null;
    const pace = given ? speed.read(at) : 0;
    onRelease(given ? restOf(sheet.y, pace, sheet.travel, was.rest) : was.rest, pace);
  };

  const start = (e: TouchEvent) => {
    if (e.touches.length > 1) return end(e.timeStamp, false);
    const touch = e.changedTouches[0];
    if (!(e.target instanceof Element) || e.target.closest(TAKEN)) return;
    begin(touch.identifier, touch.clientX, touch.clientY, e.target);
  };
  const move = (e: TouchEvent) => {
    const touch = pull && Array.from(e.changedTouches).find((t) => t.identifier === pull!.id);
    if (!pull || !touch) return;
    if (!pull.taken) {
      /* The browser is already scrolling: what the finger is on has it. */
      if (!e.cancelable) return leave();
      const [dx, dy] = [touch.clientX - pull.x, touch.clientY - pull.y];
      /* Stopped on its way, it is the finger's, up or down. */
      const whose = pull.caught && Math.abs(dy) > Math.abs(dx) ? "sheet" : pullOf(dx, dy, !scrolledAbove(pull.target, surface), pull.rest);
      if (whose === "content") return leave();
      if (whose !== "sheet") return;
      take(touch.clientY);
    }
    if (e.cancelable) e.preventDefault();
    follow(touch.clientY, e.timeStamp);
  };
  const lift = (e: TouchEvent) => {
    if (pull && Array.from(e.changedTouches).some((t) => t.identifier === pull!.id)) end(e.timeStamp, e.type === "touchend");
  };

  const press = (e: PointerEvent) => {
    if (e.pointerType === "touch" || e.button || !grip || !(e.target instanceof Element) || !e.target.closest(grip)) return;
    begin(e.pointerId, e.clientX, e.clientY, e.target);
    const over = (m: PointerEvent) => {
      if (!pull || m.pointerId !== pull.id) return;
      if (!pull.taken) {
        if (pullOf(m.clientX - pull.x, m.clientY - pull.y, true, pull.rest) !== "sheet") return;
        take(m.clientY);
      }
      follow(m.clientY, m.timeStamp);
    };
    const up = (u: PointerEvent) => {
      if (pull && u.pointerId !== pull.id) return;
      window.removeEventListener("pointermove", over);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      end(u.timeStamp, u.type === "pointerup");
    };
    window.addEventListener("pointermove", over);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  surface.addEventListener("touchstart", start, { passive: true });
  surface.addEventListener("touchmove", move, { passive: false });
  surface.addEventListener("touchend", lift);
  surface.addEventListener("touchcancel", lift);
  surface.addEventListener("pointerdown", press);
  return () => {
    surface.removeEventListener("touchstart", start);
    surface.removeEventListener("touchmove", move);
    surface.removeEventListener("touchend", lift);
    surface.removeEventListener("touchcancel", lift);
    surface.removeEventListener("pointerdown", press);
  };
}
