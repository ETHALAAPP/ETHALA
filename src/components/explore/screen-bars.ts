import { findOnScreen } from "@/lib/on-screen";
import { steadyStart } from "@/lib/steady-start";

/* ---------------------------------------------------------------------------
   WHAT HEADS A LIST — its views (Mes animaux / Explorer, Reçues / Envoyées /
   Validées) and its tools (the count, Liste / Carte, « Filtres »).

   A card that opens takes their place, and gives it back as it closes. In the
   page's own picture they came back with it, before the card had left; named
   (`data-band`), they are pictures of their own on the card's clock, in both
   directions and turned back with it (profile-motion.css).
   ------------------------------------------------------------------------ */

const BANDS = { views: ".workspace-tabs", tools: ".explore-tools" } as const;

export function unmarkBands() {
  document.querySelectorAll("[data-band]").forEach((el) => el.removeAttribute("data-band"));
}
/** Found now; named when what it returns is called. */
export function markBands(): () => void {
  const found = Object.entries(BANDS).map(([name, selector]) => [name, findOnScreen(`main ${selector}`)] as const);
  return () => {
    unmarkBands();
    for (const [name, el] of found) el?.setAttribute("data-band", name);
  };
}

/** Every bar a change of screen can bring back, and the pictures it is in. */
const BARS: { pictures: string[]; selector: string }[] = [
  { pictures: ["band-views", "screen-views"], selector: "main .workspace-tabs" },
  { pictures: ["band-tools"], selector: "main .explore-tools" },
  { pictures: ["top-bar", "screen-header"], selector: ".workspace-shell > header" },
  { pictures: ["tab-bar", "screen-bar"], selector: ".workspace-shell > .workspace-bar" },
];

/** Another movement takes over: the bars that were still coming back go on
    from where they are, instead of being there at once. Read before the
    pictures go. What it returns is called when they are gone, and again once
    the next screen is drawn: on a phone, that page has a bar of its own. */
export function carryBars(parts: Animation[]): () => void {
  const root = document.documentElement;
  const coming = BARS.flatMap(({ pictures, selector }) => {
    for (const picture of pictures) {
      const pseudo = `::view-transition-new(${picture})`;
      const part = parts.find((one) => (one.effect as KeyframeEffect | null)?.pseudoElement === pseudo);
      if (!part) continue;
      const seen = Number(getComputedStyle(root, pseudo).opacity);
      const left = Number(part.effect!.getComputedTiming().endTime) - Number(part.currentTime ?? 0);
      if (part.playbackRate > 0 && seen < 0.98 && left > 0) return [{ selector, seen, left, carried: new Map<Element, Animation>() }];
    }
    return [];
  });
  return () => {
    const started = coming.flatMap(({ selector, seen, left, carried }) => {
      const el = findOnScreen(selector);
      if (!el || carried.has(el)) return [];
      /* Another page's bar takes it from where the last one had got to. */
      const [last] = [...carried.values()].slice(-1);
      const gone = last ? Number(last.currentTime ?? left) / left : 0;
      if (gone >= 1) return [];
      const part = el.animate({ opacity: [seen + (1 - seen) * gone, 1] }, { duration: left * (1 - gone), easing: "linear" });
      carried.set(el, part);
      return [part];
    });
    /* The next screen is painted meanwhile: that is no time passed either. */
    if (started.length) steadyStart(started);
  };
}
