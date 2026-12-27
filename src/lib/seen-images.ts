/* ---------------------------------------------------------------------------
   PICTURES THIS VISIT HAS ALREADY SHOWN.

   A picture arrives once. Left to itself the browser lets go of it as soon as
   the screen that drew it is taken down, and the same screen made again asks
   for it again: checked with the server, or read from the disk, it is missing
   for ten frames each time. And one that asks to be decoded beside the page is
   drawn a frame or more after what surrounds it, even when it is here.

   So one listener hears every picture of the app load, and
     · keeps it (`kept`): the file, not its pixels, which stay the browser's to
       free and to decode again. An <img> made for a file in use is whole in
       the frame it is put in, and nothing is asked of the network;
     · once it is decoded, has it drawn from then on with the frame it is in:
       a page that waited beside another comes back with its pictures.

   Whoever draws one asks `arriving`: the first time it loads and is decoded on
   the side; afterwards it is there, whole and sharp.
   ------------------------------------------------------------------------ */
const seen = new Set<string>();

/** The app has some sixty pictures of its own, 2 MB in all; the least recently
    drawn leaves first. */
const MOST = 80;
const kept = new Map<string, HTMLImageElement>();

/** A person's photograph is its own address, a hundred thousand letters of it:
    its length, a few letters along the way and its end tell it from another. */
export function nameOf(src: string): string {
  if (!src.startsWith("data:") || src.length < 256) return src;
  let along = "";
  for (let i = 1; i < 64; i++) along += src[Math.floor((src.length * i) / 64)];
  return `data:${src.length}:${along}${src.slice(-32)}`;
}

/** The same picture is another file at another size (`srcset`). */
const drawnAs = (src: string, sizes?: string | null) => (sizes ? `${nameOf(src)} ${sizes}` : nameOf(src));

/** Holds on to a file of the app. A photograph kept in its own address, or in
    this browser's store (`lib/media-store`), is held by whoever has it. */
export function keepPicture(url: string): void {
  if (!url || /^(data|blob):/.test(url)) return;
  const held = kept.get(url) ?? new Image();
  if (!held.src) held.src = url;
  kept.delete(url);
  kept.set(url, held);
  if (kept.size > MOST) kept.delete(kept.keys().next().value!);
}

if (typeof document !== "undefined") {
  document.addEventListener("load", (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const src = img.getAttribute("src");
    if (!src) return;
    seen.add(drawnAs(src, img.srcset ? img.sizes : null));
    keepPicture(img.currentSrc);
    const drawnWithItsFrame = () => { img.decoding = "sync"; };
    img.decode().then(drawnWithItsFrame, () => undefined);
  }, true);
}

/** Fetches a picture before the screen that shows it; nothing if it fails. */
export async function fetchPicture(src: string, srcSet: string, sizes: string): Promise<void> {
  if (wasSeen(src, sizes)) return;
  const img = new Image();
  img.sizes = sizes;
  img.srcset = srcSet;
  img.src = src;
  try {
    await img.decode();
  } catch {
    return;
  }
  seen.add(drawnAs(src, sizes));
  keepPicture(img.currentSrc);
}

/** `sizes`: for a picture with several files, how wide it is asked for. */
export const wasSeen = (src: string | undefined, sizes?: string): boolean => src !== undefined && seen.has(drawnAs(src, sizes));

/** How to ask for `src`. `lazy`: wait until it is near the screen, unless it
    is here already. */
export const arriving = (src: string | undefined, lazy = false, sizes?: string): { loading?: "lazy"; decoding: "sync" | "async" } =>
  wasSeen(src, sizes) ? { decoding: "sync" } : lazy ? { loading: "lazy", decoding: "async" } : { decoding: "async" };
