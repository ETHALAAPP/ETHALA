/* The shadow that lifts a moving card (`StackLayers`), as a small picture
   stretched over its place. As a `box-shadow` it was a layer larger than the
   card, painted at the screen's full resolution, for every card: with them the
   stack took more than a phone's browser keeps, which then painted them again
   in the middle of the gesture. A blur needs no such detail. */

/** Pixels drawn for one pixel of the page. */
const DETAIL = 0.5;
/** Room around the card for its shadow: the offset and the whole blur. In step
    with `.stack-lift` (`explore-row.css`). */
const AROUND = 60;
/** `0 14px 34px / .16`, `0 4px 10px / .08`. */
const SHADOWS = [{ y: 14, blur: 34, alpha: 0.16 }, { y: 4, blur: 10, alpha: 0.08 }];

const drawn = new WeakMap<HTMLCanvasElement, string>();
/** Cards of one size cast one shadow: blurred once, then copied. The last few
    sizes are kept, so a stack come back to has nothing to blur. */
const cast = new Map<string, HTMLCanvasElement>();
const KEPT = 12;

/** `width` and `height` are the card's own, before any scale. */
export function drawLift(canvas: HTMLCanvasElement, width: number, height: number, radius: number): void {
  /* Not shown on a touch screen (`explore-row.css`): nothing to draw. */
  if (matchMedia("(pointer: coarse)").matches) return;
  const size = [width, height, radius].join();
  if (drawn.get(canvas) === size || !width || !height) return;
  drawn.set(canvas, size);
  let shadow = cast.get(size);
  if (!shadow) {
    shadow = blurred(canvas, width, height, radius);
    if (!shadow) return;
    if (cast.size >= KEPT) cast.delete(cast.keys().next().value!);
    cast.set(size, shadow);
  }
  canvas.width = shadow.width;
  canvas.height = shadow.height;
  canvas.getContext("2d")?.drawImage(shadow, 0, 0);
}

/** `of`: the canvas whose colour it takes. */
function blurred(of: HTMLCanvasElement, width: number, height: number, radius: number): HTMLCanvasElement | undefined {
  const canvas = document.createElement("canvas");
  /* Two pixels in from each side, four from the top: under the card's edge. */
  const w = (width - 4) * DETAIL, h = (height - 4) * DETAIL, r = radius * DETAIL, at = AROUND * DETAIL;
  canvas.width = Math.ceil(w + 2 * at);
  canvas.height = Math.ceil(h + 2 * at);
  /* Kept with the page, not sent to the graphics card: that one is busy
     painting the screen when a stack arrives. */
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) return undefined;
  const card = (x: number) => {
    pen.beginPath();
    pen.moveTo(x + r, at);
    pen.arcTo(x + w, at, x + w, at + h, r);
    pen.arcTo(x + w, at + h, x, at + h, r);
    pen.arcTo(x, at + h, x, at, r);
    pen.arcTo(x, at, x + w, at, r);
    pen.fill();
  };
  /* Only the shadow falls on the picture: the card that casts it is drawn
     beside it. */
  const away = canvas.width * 2;
  pen.fillStyle = pen.shadowColor = getComputedStyle(of).color;
  for (const { y, blur, alpha } of SHADOWS) {
    pen.globalAlpha = alpha;
    pen.shadowOffsetX = away;
    pen.shadowOffsetY = y * DETAIL;
    pen.shadowBlur = blur * DETAIL;
    card(at - away);
  }
  /* And nothing under the card, as a `box-shadow`. */
  pen.globalAlpha = 1;
  pen.shadowColor = "transparent";
  pen.globalCompositeOperation = "destination-out";
  card(at);
  return canvas;
}
