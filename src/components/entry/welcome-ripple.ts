import { PALETTE, PALETTE_DARK } from "@/lib/palette";
import { currentTheme } from "@/lib/theme";

/** The paper's pixels: teal pressed into ivory by day, light on it by night. */
const INKS = {
  light: { grid: PALETTE.deepTeal, gridAlpha: 0.018, glow: PALETTE.luminousTeal, glowAlpha: 0.4, low: PALETTE.deepShadowTeal, high: PALETTE.deepTeal },
  dark: { grid: PALETTE.luminousTeal, gridAlpha: 0.022, glow: PALETTE.luminousTeal, glowAlpha: 0.14, low: PALETTE.deepTeal, high: PALETTE_DARK.liftedTeal },
};

export const SIZE = 10;
export const STEP = SIZE + 2;
export const RIPPLE_MS = 1800;
export type Ripple = { x: number; y: number; start: number };

export function paintGrid(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const ink = INKS[currentTheme()];
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = ink.grid;
  ctx.globalAlpha = ink.gridAlpha;
  for (let y = 0; y < height; y += STEP) {
    for (let x = 0; x < width; x += STEP) ctx.fillRect(x, y, SIZE, SIZE);
  }
  ctx.globalAlpha = 1;
}

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

// A paper coordinate always gets the same mix, regardless of which effect lit it.
export function paintPixel(
  ctx: CanvasRenderingContext2D, x: number, y: number, left: number, top: number,
  shoulder: number, crest: number,
) {
  if (shoulder < .018) return;
  const seed = Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663);
  const grain = ((seed ^ (seed >>> 16)) & 255) / 255;
  const ink = INKS[currentTheme()];
  ctx.fillStyle = ink.glow;
  ctx.globalAlpha = shoulder * ink.glowAlpha;
  ctx.fillRect(x - left, y - top, SIZE, SIZE);
  if (crest < .02 || grain < .26) return;
  ctx.fillStyle = grain > .955 ? PALETTE.goldenAmber : grain < .32 ? ink.low : ink.high;
  ctx.globalAlpha = crest * (grain > .955 ? .72 : grain * .37);
  ctx.fillRect(x - left, y - top, SIZE, SIZE);
}

// Distances use the exact paper coordinate, even when a tap lands in a gap.
// A wide aqua shoulder precedes the crest and decays more slowly behind it.
export function paintRipple(
  ctx: CanvasRenderingContext2D, wave: Ripple, now: number,
  left: number, top: number, width: number, height: number,
) {
  const t = Math.max(0, (now - wave.start) / RIPPLE_MS);
  const strength = smooth(t / .055) * (1 - smooth((t - .28) / .72));
  const radius = Math.min(410, Math.max(245, width * .32)) * t * (1.55 - .55 * t);
  const reach = radius + 54;
  const x0 = Math.floor(Math.max(left, wave.x - reach) / STEP) * STEP;
  const y0 = Math.floor(Math.max(top, wave.y - reach) / STEP) * STEP;
  const x1 = Math.min(left + width, wave.x + reach);
  const y1 = Math.min(top + height, wave.y + reach);
  for (let y = y0; y < y1; y += STEP) {
    const dy = y + SIZE / 2 - wave.y;
    for (let x = x0; x < x1; x += STEP) {
      const dx = x + SIZE / 2 - wave.x;
      const offset = Math.sqrt(dx * dx + dy * dy) - radius;
      if (offset < -106 || offset > 54) continue;
      const shoulder = smooth(1 - Math.abs(offset) / (offset < 0 ? 106 : 54));
      const crest = smooth(1 - Math.abs(offset) / (offset < 0 ? 49 : 31));
      paintPixel(ctx, x, y, left, top, shoulder * strength, crest * strength);
    }
  }
  ctx.globalAlpha = 1;
}

// Passive listeners leave taps, scrolling, selection and link navigation native.
export function listenForTaps(paper: HTMLElement, emit: (wave: Ripple) => void) {
  let press: (Ripple & { id: number }) | null = null;
  const cancel = () => { press = null; };
  const down = (e: PointerEvent) => {
    /* Light and dark spread their own circle from the same finger. */
    const themed = e.target instanceof Element && e.target.closest("[data-theme-toggle]");
    press = e.isPrimary && e.button === 0 && !themed
      ? { x: e.clientX, y: e.clientY, start: e.timeStamp, id: e.pointerId }
      : null;
  };
  const move = (e: PointerEvent) => {
    if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) cancel();
  };
  const up = (e: PointerEvent) => {
    move(e);
    const tap = press;
    cancel();
    if (!tap || tap.id !== e.pointerId || e.timeStamp - tap.start > 500) return;
    const box = paper.getBoundingClientRect();
    emit({ x: tap.x - box.left, y: tap.y - box.top, start: performance.now() });
  };
  const controller = new AbortController();
  const options = { capture: true, passive: true, signal: controller.signal };
  window.addEventListener("pointerdown", down, options);
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerup", up, options);
  window.addEventListener("pointercancel", cancel, options);
  window.addEventListener("scroll", cancel, options);
  // A normal click can blur the previously focused control before pointerup.
  window.addEventListener("blur", cancel, { signal: controller.signal });
  return () => controller.abort();
}
