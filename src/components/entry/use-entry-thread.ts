import { useLayoutEffect, type RefObject } from "react";

import { DRAW_EASING, FALL_EASING, THREAD_ANCHOR, drawMs, loopPoints, samplePath, smoothPath, smoothSegments, type Pt } from "./thread-geometry";

/* ---------------------------------------------------------------------------
   « PASSER LE FIL » (ETHALA 1.5, Gate B) — the entry's signature motion.

   One terracotta thread, decorative and `aria-hidden`, from her hand in the
   hero, through one loop, to the owner's bowl, then into the sitter's scoop.
   It is rebuilt from the real positions of the pictures (resize, fonts,
   image load) and drawn a section at a time as the reader arrives:
     on load        it falls from her hand to just above the fold;
     the journeys   to the end of the loop;
     the owner      to the bowl;
     the sitter     into the scoop.
   Each section takes 420–1100 ms, retargeted from where it stands, never
   restarted. Once per session (`sessionStorage`, view state only). Under
   reduced motion, or without IntersectionObserver / WAAPI, it is drawn at
   rest — the device's setting and ETHALA's own (Paramètres › Préférences,
   `reduceMotion`) alike: WAAPI is beyond the CSS rule that stills the rest of
   the app, so the preference is read here. It never blocks a control and
   never sits above a word: the copy blocks are drawn above it. Arabic
   mirrors the geometry, never the art.
   ------------------------------------------------------------------------ */

export const THREAD_SESSION_KEY = "ethala.entry.thread";

export type EntryThreadRefs = {
  stage: RefObject<HTMLElement>;
  svg: RefObject<SVGSVGElement>;
  path: RefObject<SVGPathElement>;
  heroArt: RefObject<HTMLImageElement>;
  head: RefObject<HTMLElement>;
  list: RefObject<HTMLElement>;
  owner: RefObject<HTMLElement>;
  sitter: RefObject<HTMLElement>;
  ownerArt: RefObject<HTMLImageElement>;
  sitterArt: RefObject<HTMLImageElement>;
};

type Box = { l: number; r: number; t: number; b: number; w: number; h: number };
type Step = "" | "a" | "b" | "c";

const sessionDone = () => {
  try {
    return sessionStorage.getItem(THREAD_SESSION_KEY) === "done";
  } catch {
    return false;
  }
};

export function useEntryThread(refs: EntryThreadRefs, rtl: boolean, reduceMotion: boolean) {
  useLayoutEffect(() => {
    const stage = refs.stage.current;
    const svg = refs.svg.current;
    const path = refs.path.current;
    const heroArt = refs.heroArt.current;
    const head = refs.head.current;
    const list = refs.list.current;
    const owner = refs.owner.current;
    const sitter = refs.sitter.current;
    const ownerArt = refs.ownerArt.current;
    const sitterArt = refs.sitterArt.current;
    if (!stage || !svg || !path || !heroArt || !head || !list || !owner || !sitter || !ownerArt || !sitterArt) return;
    const arts = [heroArt, ownerArt, sitterArt];

    const rel = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      return { l: r.left - s.left, r: r.right - s.left, t: r.top - s.top, b: r.bottom - s.top, w: r.width, h: r.height };
    };
    const at = (img: Element, fx: number, fy: number): Pt => {
      const r = rel(img);
      return { x: r.l + fx * r.w, y: r.t + fy * r.h };
    };

    const marks = { z: 0.1, a: 0.3, b: 0.7 };

    const build = () => {
      const s = stage.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${s.width} ${s.height}`);
      svg.setAttribute("width", String(s.width));
      svg.setAttribute("height", String(s.height));
      const desk = window.matchMedia("(min-width: 1024px)").matches;
      const dir: 1 | -1 = rtl ? -1 : 1;
      const A = THREAD_ANCHOR;
      const hand = at(heroArt, A.hand[0], A.hand[1]);
      const foot = at(heroArt, A.hand[0], A.heroFoot);
      const bowl = at(ownerArt, A.bowl[0], A.bowl[1]);
      const scoop = at(sitterArt, A.scoop[0], A.scoop[1]);
      const way = at(sitterArt, A.scoopWay[0], A.scoopWay[1]);
      const oc = rel(owner);
      const sc = rel(sitter);
      const hd = rel(head);
      const ls = rel(list);
      const channel = Math.min(at(ownerArt, 0, A.ownerFoot).y + 18, oc.b - 14);
      const emerge = { x: hand.x + dir * 10, y: foot.y + 24 };
      let pts: Pt[];
      let aEnd: Pt;
      if (desk) {
        /* Down from her hand, one loop in the free columns beside the owner's
           chapter, along under the paws to the bowl, then across to the
           sitter's chapter and into the scoop from the clear side. */
        const ex = rtl ? (ls.l + oc.l) / 2 : (oc.r + ls.r) / 2;
        const lp = loopPoints(ex - dir * 30, Math.max(emerge.y + 40, hd.t - 10), dir);
        aEnd = lp[lp.length - 1];
        pts = [hand, emerge, ...lp,
          { x: ex - dir * 36, y: channel - 4 }, { x: bowl.x + dir * 80, y: channel + 2 }, bowl,
          { x: bowl.x - dir * 70, y: channel + 6 }, { x: way.x, y: (oc.b + sc.t) / 2 + 10 }, way, scoop];
      } else {
        /* Phone: the thread leaves the picture on its free side, keeps to the
           free margin at the end, passes behind the animals to the bowl and out
           under their paws, then reaches the scoop: over the sitter's head in
           LTR, straight from the margin in Arabic (the scoop stays on the
           picture's left, which never mirrors). */
        const edge = rtl ? ls.l / 2 + 2 : ls.r + (s.width - ls.r) / 2 - 2;
        const side = rtl ? 0.1 : 0.88;
        const exit = at(heroArt, rtl ? 0.12 : 0.8, 0.975);
        const oa = rel(ownerArt);
        aEnd = { x: edge, y: hd.b + 24 };
        pts = [hand, at(heroArt, rtl ? 0.3 : 0.64, 0.9), exit, { x: edge, y: exit.y + 46 }, aEnd,
          { x: edge, y: oa.t + oa.h * 0.3 }, at(ownerArt, rtl ? 0.14 : 0.86, 0.55), bowl,
          at(ownerArt, rtl ? 0.36 : 0.76, 0.905), at(ownerArt, side, 0.915), { x: edge, y: channel + 10 }, { x: edge, y: oc.b }];
        if (rtl) pts = pts.concat([{ x: edge, y: oc.b + 40 }, at(sitterArt, -0.02, 0.5), way, scoop]);
        else {
          const sa = rel(sitterArt);
          pts = pts.concat([{ x: edge - 6, y: sa.t + 10 }, at(sitterArt, 0.62, -0.06), at(sitterArt, 0.24, -0.02), at(sitterArt, 0.1, 0.3), way, scoop]);
        }
      }
      const segs = smoothSegments(pts);
      path.setAttribute("d", smoothPath(pts));
      /* Marks from the path's own geometry: no layout-bound path queries. */
      const line = samplePath(segs);
      marks.a = line.near(aEnd, 0);
      marks.b = line.near(bowl, marks.a);
      marks.z = Math.min(marks.a, line.downTo(window.innerHeight - s.top - 28));
    };

    /* ------------------------------------------------------------ the draw */
    const reduce = reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = 0;
    let goal = 0;
    let step: Step = "";
    /* The load fall has been asked for: a rebuild mid-draw must aim at it
       again, not stop where the line was. */
    let fell = false;
    let anim: Animation | null = null;
    let disposed = false;
    const markOf = (k: Step) => (k === "a" ? marks.a : k === "b" ? marks.b : k === "c" ? 1 : 0);
    const offset = (f: number) => {
      path.style.strokeDasharray = "1 2";
      path.style.strokeDashoffset = String(1 - f);
    };
    const current = () => (anim ? 1 - parseFloat(getComputedStyle(path).strokeDashoffset) : shown);
    const wake = (els: HTMLElement[]) => els.forEach((el) => el.removeAttribute("data-waiting"));
    /* The pictures were already styled (build() measured them), so the waiting
       state is committed with their transition off: they are placed 12 px
       low, never animated down into it, and only the rise is seen. */
    const hold = (els: HTMLElement[]) => {
      els.forEach((el) => {
        el.style.transition = "none";
        el.setAttribute("data-waiting", "");
      });
      void stage.offsetHeight;
      els.forEach((el) => {
        el.style.transition = "";
      });
    };
    const rest = () => {
      if (anim) {
        anim.cancel();
        anim = null;
      }
      path.style.strokeDasharray = "none";
      path.style.strokeDashoffset = "0";
      wake(arts);
    };
    const finish = () => {
      goal = 1;
      rest();
      try {
        sessionStorage.setItem(THREAD_SESSION_KEY, "done");
      } catch {
        /* view state only */
      }
    };
    /* The running draw's curve and end, so a rebuild continues it rather
       than restarting a slower one (ETHALA 1.5 motion review, round 1). */
    let drawing = { easing: DRAW_EASING, ends: 0, from: 0 };
    const reach = (f: number, easing = DRAW_EASING, ms?: number, delay = 0) => {
      if (f <= goal || disposed) return;
      goal = f;
      const from = current();
      if (anim) {
        anim.cancel();
        anim = null;
      }
      offset(from);
      shown = from;
      const duration = ms ?? drawMs(from, goal);
      drawing = { easing, ends: performance.now() + delay + duration, from };
      const mine = path.animate([{ strokeDashoffset: 1 - from }, { strokeDashoffset: 1 - goal }], {
        duration,
        delay,
        easing,
        fill: "forwards",
      });
      anim = mine;
      mine.finished.then(
        () => {
          if (anim !== mine || disposed) return;
          anim = null;
          shown = goal;
          offset(goal);
          if (goal >= 1) finish();
        },
        () => {
          /* retargeted */
        },
      );
    };

    build();
    const cleanups: (() => void)[] = [];
    const animate = !reduce && !sessionDone() && "IntersectionObserver" in window && typeof path.animate === "function";
    if (!animate) rest();
    else {
      offset(0);
      hold(arts);
      /* The fall starts 160 ms into the picture's rise, and arrives
         decelerating: a short drop, not a traced section. Its delay is the
         animation's own, on the same clock as the rise — a busy first render
         cannot push it back (a timer could: 350 ms in a dev capture). */
      const raf = requestAnimationFrame(() => {
        wake([heroArt]);
        fell = true;
        if (!step) reach(marks.z, FALL_EASING, undefined, 160);
      });
      cleanups.push(() => cancelAnimationFrame(raf));
      const stepOf = new Map<Element, Step>([
        [head, "a"],
        [owner, "b"],
        [sitter, "c"],
      ]);
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting || goal >= 1) return;
            const k = stepOf.get(en.target) ?? "";
            if (k === "b") wake([ownerArt]);
            if (k === "c") wake([ownerArt, sitterArt]);
            if (markOf(k) > markOf(step)) step = k;
            reach(markOf(step));
            io.unobserve(en.target);
          });
        },
        { rootMargin: "0px 0px -22% 0px" },
      );
      stepOf.forEach((_, el) => io.observe(el));
      /* A reader who jumps past the journeys finds the thread whole, not
         drawing behind them. */
      const onScroll = () => {
        if (goal >= 1 && !anim) return window.removeEventListener("scroll", onScroll);
        if (sitter.getBoundingClientRect().bottom < 0) {
          window.removeEventListener("scroll", onScroll);
          finish();
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      cleanups.push(() => io.disconnect(), () => window.removeEventListener("scroll", onScroll));
    }

    /* Rebuilt on resize, fonts and picture load; a running draw keeps its
       place and its target. */
    let queued = 0;
    const schedule = () => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        if (disposed) return;
        const f = current();
        const running = !!anim;
        build();
        if (running && anim) {
          const { easing, ends, from } = drawing;
          const target = Math.max(f, step ? markOf(step) : fell ? marks.z : 0);
          /* The running draw takes the new geometry in place: same clock,
             same curve, no restart (fonts and pictures can rebuild the thread
             several times during the fall). */
          const effect = anim.effect as KeyframeEffect | null;
          if (effect && typeof effect.setKeyframes === "function" && target > from) {
            effect.setKeyframes([{ strokeDashoffset: 1 - from }, { strokeDashoffset: 1 - target }]);
            goal = target;
            return;
          }
          anim.cancel();
          anim = null;
          shown = f;
          goal = 0;
          offset(f);
          /* Same target, same curve, the time it had left (at least 160 ms). */
          reach(target, easing, Math.max(160, ends - performance.now()));
        }
      });
    };
    document.fonts?.ready.then(schedule).catch(() => undefined);
    arts.forEach((img) => {
      if (!img.complete) {
        img.addEventListener("load", schedule);
        cleanups.push(() => img.removeEventListener("load", schedule));
      }
    });
    const ro = "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
    if (ro) ro.observe(stage);
    else window.addEventListener("resize", schedule);
    cleanups.push(() => (ro ? ro.disconnect() : window.removeEventListener("resize", schedule)));

    return () => {
      disposed = true;
      if (queued) cancelAnimationFrame(queued);
      if (anim) anim.cancel();
      cleanups.forEach((fn) => fn());
    };
  }, [refs, rtl, reduceMotion]);
}
