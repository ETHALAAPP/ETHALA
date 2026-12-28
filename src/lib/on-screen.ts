/**
 * What the person is looking at. The pages beside the current one are real
 * pages, laid out and drawn (`components/layout/deck`): anything that looks
 * for « the heading », « the card », « the selected tab » in the whole
 * document must not find theirs.
 */
export const BESIDE = "[data-beside]";

/* Asked first where it is: measured, one element of a page kept under a screen
   has the whole of that page laid out. */
export const onScreen = (el: Element): boolean => !el.closest(BESIDE) && el.getClientRects().length > 0;

export const allOnScreen = <T extends Element = HTMLElement>(selector: string): T[] =>
  [...document.querySelectorAll<T>(selector)].filter(onScreen);

export const findOnScreen = <T extends Element = HTMLElement>(selector: string): T | null =>
  allOnScreen<T>(selector)[0] ?? null;

/** How far the page holding `el` is scrolled: the window's, or its own while
    it waits beside the current one. */
export const scrolledBy = (el: Element): number =>
  el.closest<HTMLElement>(`${BESIDE} > .deck-scroll`)?.scrollTop ?? window.scrollY;
