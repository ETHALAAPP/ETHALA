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

   There is one opening at a time, and it can be steered: chosen again while
   the circle runs, it turns back from where it is, as often as asked. A second
   one is never started over it.
   ------------------------------------------------------------------------ */

export const THEME_KEY = "ethala.theme";
export type Theme = "light" | "dark";
/** `auto`: the device's own setting, followed as it changes. */
export type ThemeChoice = Theme | "auto";

const DEVICE = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listen) => listen());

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
  tell();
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

type Opening = {
  /** The theme of the still picture, and the one that opens over it. */
  from: Theme;
  to: Theme;
  /** What was asked for last: one of the two. */
  wanted: Theme;
  /** What it was chosen with: pressed again, it steers this same opening. */
  control: Element | null | undefined;
  transition: ReturnType<typeof document.startViewTransition>;
  /** What moves, once the picture is up: the circle, or the plain fade. */
  motion: Animation[];
};

let opening: Opening | null = null;
/** The last picture put over the page, and whether a press began on it. */
let picture: Opening["transition"] | null = null;
let pressed = false;

/** The theme asked for, which the screen may still be opening on. The next
    press counts from this one, never from what is painted so far. */
const wantedTheme = (): Theme => opening?.wanted ?? currentTheme();

/** Keeps the choice and shows it, spreading from where it was made. */
export function setTheme(choice: ThemeChoice, control?: Element | null) {
  try {
    if (choice === "auto") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    /* Private browsing: the choice holds until the page is closed. */
  }
  show(themeOf(choice), control);
}

/** The switch: the other theme than the one asked for last. */
export const toggleTheme = (control?: Element | null) => setTheme(wantedTheme() === "dark" ? "light" : "dark", control);

function show(theme: Theme, control?: Element | null) {
  if (theme === wantedTheme()) return tell();
  if (!opening) return reveal(theme, control);
  opening.wanted = theme;
  steer(opening);
  tell();
}

/** Forward to the new theme or back to the old one, from where it stands. */
function steer({ motion, wanted, to }: Opening) {
  const pace = wanted === to ? 1 : -1;
  motion.forEach((part) => {
    if (part.playbackRate !== pace) part.reverse();
  });
}

function reveal(theme: Theme, control?: Element | null) {
  const root = document.documentElement;
  const from = pointFrom(control);
  if (!from || typeof document.startViewTransition !== "function" || document.hidden) return flushSync(() => paint(theme));

  /* Every other transition gives way: one picture of the whole screen, no
     colour easing on its own underneath (profile-motion.css). */
  root.dataset.themeMotion = motionReduced() ? "fade" : "spread";
  const transition = document.startViewTransition(() => settle(self));
  const self: Opening = { from: currentTheme(), to: theme, wanted: theme, control, transition, motion: [] };
  opening = self;
  picture = transition;
  transition.ready
    .then(() => {
      /* Taken back before anything was seen of it. */
      if (self.wanted === self.from) return end(self);
      settle(self);
      self.motion = root.dataset.themeMotion === "spread" ? [spread(from)] : fades();
      Promise.all(self.motion.map((part) => part.finished)).then(() => end(self), () => undefined);
    })
    .catch(() => undefined);
  /* Whatever ended it (the circle, a tap elsewhere, a hidden tab, another
     transition), what it drew goes with it. A scripted animation would hold
     on to the browser's picture, and the next transition would start with
     this one's circle: Chromium 159 closes the page over that. */
  const clear = () => {
    end(self);
    self.motion.forEach((part) => part.cancel());
    if (!opening) delete root.dataset.themeMotion;
  };
  transition.finished.then(clear, clear);
}

/** The page takes the theme asked for last. */
function settle({ wanted }: Opening) {
  if (wanted !== currentTheme()) flushSync(() => paint(wanted));
}

/** Under the picture first, so nothing flashes; then the picture goes. */
function end(self: Opening) {
  if (opening !== self) return;
  opening = null;
  settle(self);
  self.transition.skipTransition();
}

/** Under this point, what the theme was chosen with, or another answer to the
    same question (light, dark, as the device). */
function controlAt(x: number, y: number) {
  const control = opening?.control;
  const answers = control?.closest("[role=radiogroup]")?.querySelectorAll("[role=radio]") ?? (control ? [control] : []);
  return Array.from(answers).find((answer): answer is HTMLButtonElement => {
    if (!(answer instanceof HTMLButtonElement)) return false;
    const box = answer.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  });
}

/** The circle, from the finger to past the farthest corner. */
function spread(from: RevealPoint) {
  const root = document.documentElement;
  /* The picture covers the browser's own bar too where it is shown over
     the page (phones): the finger's place is counted from under it. */
  const picture = parseFloat(getComputedStyle(root, "::view-transition-group(root)").height);
  const bar = Number.isFinite(picture) ? Math.max(0, picture - window.innerHeight) : 0;
  const y = from.y + bar;
  const w = window.innerWidth;
  const h = window.innerHeight + bar;
  const reach = Math.ceil(Math.hypot(Math.max(from.x, w - from.x), Math.max(y, h - y))) + 2;
  return root.animate(
    { clipPath: [`circle(0px at ${from.x}px ${y}px)`, `circle(${reach}px at ${from.x}px ${y}px)`] },
    { duration: MOTION.theme, easing: EASE_SPREAD, fill: "both", pseudoElement: "::view-transition-new(root)" },
  );
}

/** Reduced motion: the browser's own fade between the two pictures. */
const fades = () =>
  document.getAnimations().filter((part) => part.effect instanceof KeyframeEffect && part.effect.pseudoElement?.startsWith("::view-transition"));

/** Follows the device while nothing was chosen, and the other tabs always. */
export function watchTheme() {
  const follow = () => {
    const theme = themeOf(themeChoice());
    if (opening || theme === currentTheme()) show(theme);
    else paint(theme);
  };
  window.matchMedia(DEVICE).addEventListener("change", follow);
  window.addEventListener(
    "click",
    (event) => {
      if (event.isTrusted && event.detail > 0 && (event.clientX || event.clientY)) click = { x: event.clientX, y: event.clientY, at: performance.now() };
      /* While the circle opens, the browser's picture lies over the page and
         takes the tap. It is given to what is really there: the control steers
         the circle; anything else ends it first, then answers. A press begun
         on the picture may be released on the page: it counts all the same. */
      if (!picture || !(opening || pressed) || !event.isTrusted || event.target !== document.documentElement) return;
      const { clientX, clientY } = event;
      const control = controlAt(clientX, clientY);
      if (control) return control.click();
      const passOn = () => document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("a, button, input, label, select, textarea, [role], [tabindex]")?.click();
      picture.finished.then(passOn, passOn);
      if (opening) end(opening);
    },
    true,
  );
  /* Pressed quickly, a mouse selects the nearest words. The picture has none:
     they would be some of the page's, far from the pointer. */
  window.addEventListener(
    "mousedown",
    (event) => {
      const root = document.documentElement;
      pressed = event.target === root && root.dataset.themeMotion !== undefined;
      if (pressed) event.preventDefault();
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
