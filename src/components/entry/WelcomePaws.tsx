import { useEffect, useRef } from "react";
import { onTheme } from "@/lib/theme";

import { listenForTaps, paintGrid, paintPixel, paintRipple, RIPPLE_MS, SIZE, STEP, type Ripple } from "./welcome-ripple";

// Keep the mouse's original rise and trailing fade. Its
// active cells share the grid with the waves, but never reset their clocks.
const RADIUS = 75;
const RISE_MS = 140;
const FADE_MS = 1100;

const falloff = (d: number) => {
  const t = Math.min(1, Math.max(0, (d - RADIUS * 0.3) / (RADIUS * 0.7)));
  return 1 - t * t * (3 - 2 * t);
};
const ease = (v: number) => v * v * (3 - 2 * v);

export default function WelcomePaws() {
  const ref = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const paper = host?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !paper || !ctx) return;
    const hover = window.matchMedia("(any-hover: hover)");
    const waves: Ripple[] = [];

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduced = () => reducedQuery.matches || document.documentElement.classList.contains("reduce-motion");
    // The grid is painted only on layout changes and scrolls natively.
    const base = baseRef.current!;
    const baseCtx = base.getContext("2d")!;
    let drewReveal = false;

    let cols = 0;
    let rows = 0;
    let value = new Float32Array(0);
    let target = new Float32Array(0);
    const active = new Set<number>();
    let laidOut = { w: -1, h: -1 };
    let dirty = true;
    let dpr = 1;
    let cw = 0;
    let ch = 0;
    let frame = 0;
    let lastT = 0;
    let pointer: { x: number; y: number } | null = null; // client coordinates
    let prev: { x: number; y: number } | null = null; // paper coordinates

    const request = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    function fit() {
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (w !== cw || h !== ch || ratio !== dpr) {
        cw = w;
        ch = h;
        dpr = ratio;
        canvas!.width = Math.round(w * dpr);
        canvas!.height = Math.round(h * dpr);
      }
      const w2 = paper!.clientWidth;
      const h2 = paper!.scrollHeight;
      if (Math.abs(w2 - laidOut.w) < 1 && Math.abs(h2 - laidOut.h) < 1) return;
      laidOut = { w: w2, h: h2 };
      cols = Math.ceil(w2 / STEP);
      rows = Math.ceil(h2 / STEP);
      base.width = Math.round(w2);
      base.height = Math.round(h2);
      paintGrid(baseCtx);
      value = new Float32Array(cols * rows);
      target = new Float32Array(cols * rows);
      active.clear();
      prev = null;
    }

    function uncover(x: number, y: number) {
      const c0 = Math.max(0, Math.floor((x - RADIUS) / STEP));
      const c1 = Math.min(cols - 1, Math.floor((x + RADIUS) / STEP));
      const r0 = Math.max(0, Math.floor((y - RADIUS) / STEP));
      const r1 = Math.min(rows - 1, Math.floor((y + RADIUS) / STEP));
      for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
          const i = row * cols + col;
          const f = falloff(Math.hypot(col * STEP + SIZE / 2 - x, row * STEP + SIZE / 2 - y));
          if (f > target[i]) {
            target[i] = f;
            active.add(i);
          }
        }
      }
    }

    function tick(t: number) {
      frame = 0;
      const dt = lastT && t - lastT < 100 ? t - lastT : 16;
      lastT = t;
      if (dirty) {
        fit();
        dirty = false;
      }
      if (!cols || !cw || !ch) return;

      const box = paper!.getBoundingClientRect();
      const view = canvas!.getBoundingClientRect();
      const ox = view.left - box.left;
      const oy = view.top - box.top;
      const reduce = reduced();

      // Where the pointer is on the paper, if it is on the paper at all.
      let px = NaN;
      let py = NaN;
      if (pointer) {
        px = pointer.x - box.left;
        py = pointer.y - box.top;
        if (px < 0 || py < 0 || px > box.width || py > box.height) px = py = NaN;
      }
      if (!Number.isNaN(px)) {
        if (!prev || prev.x !== px || prev.y !== py) {
          // Fill the gap a fast stroke would leave, so the trail is continuous.
          const from = prev && !reduce ? prev : { x: px, y: py };
          const steps = Math.max(1, Math.ceil(Math.hypot(px - from.x, py - from.y) / 24));
          for (let s = 1; s <= steps; s++) uncover(from.x + ((px - from.x) * s) / steps, from.y + ((py - from.y) * s) / steps);
        }
        prev = { x: px, y: py };
      } else prev = null;

      // Rise quickly under the pointer, sink slowly behind it, rest when settled.
      const rise = reduce ? 1 : 1 - Math.exp(-dt / RISE_MS);
      let settling = false;
      for (const i of active) {
        const floor = Number.isNaN(px) ? 0 : falloff(Math.hypot(
          (i % cols) * STEP + SIZE / 2 - px, Math.floor(i / cols) * STEP + SIZE / 2 - py,
        ));
        let tg = target[i];
        tg = tg > floor ? (reduce ? floor : Math.max(floor, tg - dt / FADE_MS)) : floor;
        target[i] = tg;
        let v = value[i] + (tg - value[i]) * rise;
        if (Math.abs(tg - v) < 0.004) v = tg;
        value[i] = v;
        if (v !== tg || tg !== floor) settling = true;
        if (v < 0.004 && tg < 0.004) {
          value[i] = target[i] = 0;
          active.delete(i);
        }
      }

      // Nothing uncovered now and nothing on screen from before: no work at all.
      if (reduce) waves.length = 0;
      while (waves.length && t - waves[0].start >= RIPPLE_MS) waves.shift();
      if (!waves.length && !active.size && !drewReveal) return;
      drewReveal = active.size > 0 || waves.length > 0;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, cw, ch);
      for (const wave of waves) paintRipple(ctx!, wave, t, ox, oy, cw, ch);

      for (const i of active) {
        const x = (i % cols) * STEP;
        const y = Math.floor(i / cols) * STEP;
        if (y < oy - SIZE || y > oy + ch) continue;
        const light = ease(value[i]);
        paintPixel(ctx!, x, y, ox, oy, light, light * light);
      }
      ctx!.globalAlpha = 1;

      if (settling || waves.length) request();
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !hover.matches) return;
      pointer = { x: e.clientX, y: e.clientY };
      request();
    };
    const onLeave = (e: PointerEvent) => {
      if (e.relatedTarget || e.pointerType === "touch") return;
      pointer = null;
      request();
    };
    const onBlur = () => {
      pointer = null;
      request();
    };
    const relayout = () => {
      dirty = true;
      request();
    };

    const onScroll = () => {
      if (pointer || active.size || waves.length) request();
    };
    const stopTaps = listenForTaps(paper, wave => {
      if (reduced() || !canvas.clientWidth) return;
      if (waves.length >= 8) waves.shift();
      waves.push(wave);
      request();
    });
    /* The page changes theme in one frame: so does its paper. */
    const stopTheme = onTheme(() => {
      if (base.width && base.height) paintGrid(baseCtx);
      request();
    });
    const observer = new ResizeObserver(relayout);
    observer.observe(paper);
    observer.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave, { passive: true });
    window.addEventListener("blur", onBlur);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", relayout);
    hover.addEventListener("change", onBlur);
    reducedQuery.addEventListener("change", onBlur);
    request();

    return () => {
      stopTaps();
      stopTheme();
      hover.removeEventListener("change", onBlur);
      reducedQuery.removeEventListener("change", onBlur);
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", relayout);
    };
  }, []);

  return (
    <div className="welcome-paws" aria-hidden="true">
      <canvas ref={baseRef} className="welcome-paws-base" />
      <canvas ref={ref} className="welcome-paws-reveal" />
    </div>
  );
}
