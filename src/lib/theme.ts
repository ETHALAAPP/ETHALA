import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

import { EASE_SPREAD, MOTION, motionReduced } from "./motion";

/* ---------------------------------------------------------------------------
   LIGHT AND DARK.

   One attribute on <html>, `data-theme`, and the tokens of `src/index.css` do
   the rest: no component names a theme. What the person chose is kept on this
   device; until they choose, ETHALA follows it. `index.html` sets the
   attribute before the first paint, with this same rule, so a reload never
   flashes the other theme.

   Choosing spreads the new theme from the finger: the browser freezes a
   picture of the screen (a view transition), the tokens change under it in
   one frame, and a circle opens on the real, live page. Nothing is rendered
   again, so nothing typed, scrolled or opened is lost.
   ------------------------------------------------------------------------ */

export const THEME_KEY = "ethala.theme";
export type Theme = "light" | "dark";
/** `auto`: the device's own setting, followed as it changes. */
export type ThemeChoice = Theme | "auto";

const DEVICE = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

export function themeChoice(): ThemeChoice {
  try {
    const kept = localStorage.getItem(THEME_KEY);
    return kept === "light" || kept === "dark" ? kept : "auto";
  } catch {
    return "auto";
  }
}

const themeOf = (choice: ThemeChoice): Theme => (choice === "auto" ? (window.matchMedia(DEVICE).matches ? "dark" : "light") : choice);

/** The theme on screen. */
export const currentTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function paint(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  listeners.forEach((listen) => listen());
}

type RevealPoint = { x: number; y: number };

/** The last place a finger or a mouse clicked, whatever control it was on. */
let click: (RevealPoint & { at: number }) | null = null;

/** Where the choice was made: under the finger, or the control's centre when
    a keyboard pressed it. */
function pointFrom(control: Element | null | undefined): RevealPoint | undefined {
  if (click && performance.now() - click.at < 600) return click;
  if (!control) return undefined;
  const box = control.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

let revealing: ReturnType<typeof document.startViewTransition> | null = null;

/** Keeps the choice and shows it, spreading from where it was made. */
export function setTheme(choice: ThemeChoice, control?: Element | null) {
  try {
    if (choice === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* Private browsing: the choice holds until the page is closed. */
  }
  const theme = themeOf(choice);
  if (theme === currentTheme()) return paint(theme);
  reveal(theme, pointFrom(control));
}

function reveal(theme: Theme, from?: RevealPoint) {
  const root = document.documentElement;
  const change = () => flushSync(() => paint(theme));
  if (!from || typeof document.startViewTransition !== "function" || document.hidden) return change();

  /* Every other transition gives way: one picture of the whole screen, no
     colour easing on its own underneath (profile-motion.css). */
  root.dataset.themeMotion = motionReduced() ? "fade" : "spread";
  const transition = document.startViewTransition(change);
  revealing = transition;
  if (root.dataset.themeMotion === "spread") {
    transition.ready
      .then(() => {
        /* The picture covers the browser's own bar too where it is shown over
           the page (phones): the finger's place is counted from under it. */
        const picture = parseFloat(getComputedStyle(root, "::view-transition-group(root)").height);
        const bar = Number.isFinite(picture) ? Math.max(0, picture - window.innerHeight) : 0;
        const y = from.y + bar;
        const w = window.innerWidth;
        const h = window.innerHeight + bar;
        const reach = Math.ceil(Math.hypot(Math.max(from.x, w - from.x), Math.max(y, h - y))) + 2;
        root.animate(
          { clipPath: [`circle(0px at ${from.x}px ${y}px)`, `circle(${reach}px at ${from.x}px ${y}px)`] },
          { duration: MOTION.theme, easing: EASE_SPREAD, fill: "both", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => undefined);
  }
  const settle = () => {
    if (revealing !== transition) return;
    revealing = null;
    delete root.dataset.themeMotion;
  };
  transition.finished.then(settle, settle);
}

/** Follows the device while nothing was chosen, and the other tabs always. */
export function watchTheme() {
  const follow = () => {
    const theme = themeOf(themeChoice());
    if (theme !== currentTheme()) paint(theme);
    else listeners.forEach((listen) => listen());
  };
  window.matchMedia(DEVICE).addEventListener("change", follow);
  window.addEventListener(
    "click",
    (event) => {
      if (event.isTrusted && event.detail > 0 && (event.clientX || event.clientY)) click = { x: event.clientX, y: event.clientY, at: performance.now() };
      /* While the circle opens, the browser's picture lies over the page and
         takes the tap. It is given to what is really there: a second tap on
         the control turns the theme back at once. */
      if (revealing && event.isTrusted && event.target === document.documentElement) {
        const { clientX, clientY } = event;
        const passOn = () => document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("a, button, input, label, select, textarea, [role], [tabindex]")?.click();
        revealing.finished.then(passOn, passOn);
        revealing.skipTransition();
      }
    },
    true,
  );
  window.addEventListener("storage", (event) => {
    if (event.key === THEME_KEY || event.key === null) follow();
  });
  follow();
}

export function onTheme(listen: () => void) {
  listeners.add(listen);
  return () => {
    listeners.delete(listen);
  };
}

export const useTheme = () => useSyncExternalStore(onTheme, currentTheme);
export const useThemeChoice = () => useSyncExternalStore(onTheme, themeChoice);
