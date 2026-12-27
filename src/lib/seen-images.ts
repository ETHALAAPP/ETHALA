/* ---------------------------------------------------------------------------
   PICTURES THIS VISIT HAS ALREADY SHOWN.

   A picture arrives once. The browser keeps it, but forgets to say so: an
   <img> made again for a picture it holds is often « not complete » for a
   moment, and one that asks to be decoded beside the page is drawn a frame or
   more after what surrounds it. So a card come back to, a screen returned to,
   a panel opened again would each play an arrival nothing was waiting for.

   One listener hears every picture of the app load. Whoever draws one asks
   `arriving`: the first time it loads and is decoded on the side; afterwards
   it is drawn with the frame it is in, whole and sharp.
   ------------------------------------------------------------------------ */
const seen = new Set<string>();

if (typeof document !== "undefined") {
  document.addEventListener("load", (event) => {
    const src = event.target instanceof HTMLImageElement ? event.target.getAttribute("src") : null;
    if (src) seen.add(src);
  }, true);
}

export const wasSeen = (src: string | undefined): boolean => src !== undefined && seen.has(src);

/** How to ask for `src`. `lazy`: wait until it is near the screen, unless it
    is here already. */
export const arriving = (src: string | undefined, lazy = false): { loading?: "lazy"; decoding: "sync" | "async" } =>
  wasSeen(src) ? { decoding: "sync" } : lazy ? { loading: "lazy", decoding: "async" } : { decoding: "async" };
