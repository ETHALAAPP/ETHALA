import { startTransition, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Router } from "react-router-dom";
import { createBrowserHistory, type Action, type Location } from "@remix-run/router";
import { CoverContext, coverAt } from "@/components/layout/Cover";
import { bookingOrigin } from "@/data/booking-animal";
import { homeViewFrom, isConversationPath, splitPageKey } from "@/data/navigation";
import { motionReduced } from "@/lib/motion";
import { forget, tell } from "@/lib/moving-values";
import { allOnScreen, findOnScreen, onScreen } from "@/lib/on-screen";
import { routeSettled } from "@/lib/route-settled";
import { restoreScroll, settleScroll } from "@/lib/scroll";
import { isCovered } from "@/lib/start";
import { pictures, steadyTransition } from "@/lib/steady-start";
import { isReturn, lastScroll, rememberScreen, viewIn } from "@/lib/view-memory";
import { stateChangedThisTask } from "@/state/demo/store";
import { carryBars, markBands, unmarkBands } from "./screen-bars";
import "./profile-motion.css";

/* Demandes' workspace: a request opened in place (`?open=kind:id`). The card
   grows into the request's sheet as it does into the request's own screen. */
const HUB_PATH = /^\/(?:owner|sitter)\/requests$/;
const openedIn = (l: Location) => (HUB_PATH.test(l.pathname) ? new URLSearchParams(l.search).get("open") : null);
function hubPair(from: Location, to: Location) {
  if (from.pathname !== to.pathname) return;
  const before = openedIn(from), after = openedIn(to);
  if (Boolean(before) === Boolean(after)) return;
  const expanding = Boolean(after);
  const detail = expanding ? to : from;
  const origin = detail.state as { requestCard?: string; listKey?: string } | null;
  const id = (after ?? before ?? "").replace(/^[a-z]+:/, "");
  if (!id || !origin?.requestCard || origin.listKey !== (expanding ? from : to).key) return;
  return {
    opening: expanding, id: "request:" + origin.requestCard,
    card: `[data-request-card="${CSS.escape(origin.requestCard)}"]`,
    sheet: `[data-request-detail="${CSS.escape(id)}"]`,
  };
}

function profilePair(from: Location, to: Location) {
  const hub = hubPair(from, to);
  if (hub) return hub;
  const detailPath = /^\/(?:owner\/requests|owner\/posts|sitter\/posts)\/([^/]+)$/;
  const expanding = detailPath.test(to.pathname);
  const detail = expanding ? to : from;
  const detailId = detailPath.exec(detail.pathname)?.[1];
  const origin = detail.state as { requestCard?: string; listKey?: string } | null;
  if (detailId && origin?.requestCard && origin.listKey === (expanding ? from : to).key) {
    /* The sitter's feed is the owner's Explorer read for an animal: the whole
       card grows into the request, its picture and name travelling with it,
       as « Voir le profil » does. */
    const feedPost = /^feed-(.+)$/.exec(origin.requestCard)?.[1];
    if (feedPost) return {
      opening: expanding, id: "request:" + origin.requestCard, shared: true,
      card: `[data-row-id="${CSS.escape(feedPost)}"] .sitter-sheet`,
      sheet: `[data-request-detail="${CSS.escape(decodeURIComponent(detailId))}"]`,
    };
    return {
      opening: expanding, id: "request:" + origin.requestCard,
      card: `[data-request-card="${CSS.escape(origin.requestCard)}"]`,
      sheet: `[data-request-detail="${CSS.escape(decodeURIComponent(detailId))}"]`,
    };
  }
  const opening = to.pathname.startsWith("/sitters/");
  const profile = opening ? to : from;
  const list = opening ? from : to;
  const id = /^\/sitters\/([^/]+)$/.exec(profile.pathname)?.[1];
  if (!id || (profile.state as { resultsKey?: string } | null)?.resultsKey !== list.key) return;
  const key = CSS.escape(id);
  /* Phone: a rate tapped on a card opens the request, not the top of the
     profile — the pill itself grows into the « Votre demande » panel, the
     page already standing at it. From 1024 px the panel sits beside the
     profile, so the card grows into the profile as « Voir le profil » does. */
  const care = new URLSearchParams(profile.search).get("care");
  const panel = ".booking-panel[data-booking] .booking-scroll";
  const rate = `[data-row-id="${key}"] .sitter-rate` + (care ? `[data-service="${CSS.escape(care)}"]` : "[data-primary]");
  if (matchMedia("(max-width: 1023px)").matches) {
    if (opening && care && (to.state as { fromRate?: boolean } | null)?.fromRate &&
        findOnScreen(rate)) {
      return { opening, id: "rate:" + id, rate: true, card: rate, sheet: panel };
    }
    /* Back while the request is what the screen shows: the panel shrinks into
       the card's rate, the reverse of the opening — never the profile's
       sheet, which stands off screen above it. */
    const shown = document.querySelector(panel)?.getBoundingClientRect();
    const sheet = document.querySelector(`[data-profile-id="${key}"]`)?.getBoundingClientRect();
    if (!opening && shown && shown.height && shown.top < innerHeight * 0.5 && shown.bottom > 0 &&
        (!sheet || sheet.bottom < innerHeight * 0.35)) {
      return { opening, id: "rate:" + id, rate: true, card: rate, sheet: panel };
    }
  }
  return { opening, id, card: `[data-row-id="${key}"] .sitter-sheet`, sheet: `[data-profile-id="${key}"]` };
}

/** The surfaces of a card and its sheet, as they are at rest. */
function unmark() {
  document.querySelectorAll<HTMLElement>("[data-morph]").forEach(el => {
    delete el.dataset.morph;
    if (el.matches("[data-profile-id], [data-request-detail]")) {
      el.style.maxHeight = el.style.marginBottom = el.style.overflow = "";
      el.style.position = el.style.top = "";
    }
  });
}

// Limit the animated surface to the visible sheet, preserving document height.
function mark(sheet: HTMLElement, edge: "from" | "to") {
  /* All of it measured, then all of it written: measured in between, the page
     was worked out once for each. */
  const from = sheet.closest("main")!.getBoundingClientRect().top;
  const { top, height } = sheet.getBoundingClientRect();
  const heading = sheet.querySelector("header")?.offsetHeight ?? 0;
  const nameBands = markBands();
  let cropped = false;
  /* One surface at a time: the page the card is in is still there, under the
     screen it opened. */
  unmark();
  tell("picture", `--profile-${edge}`, from + "px");
  if (sheet.matches("[data-profile-id], [data-request-detail]") && height > innerHeight) {
    const offset = Math.min(Math.max(0, -top), height - innerHeight);
    sheet.style.maxHeight = innerHeight + "px";
    sheet.style.marginBottom = height - innerHeight + "px";
    sheet.style.overflow = "hidden";
    if (offset > 0) {
      sheet.style.position = "relative";
      sheet.style.top = offset + "px";
      sheet.scrollTop = offset;
      cropped = offset > heading;
    }
  }
  nameBands();
  sheet.dataset.morph = sheet.matches(".sitter-rate, .booking-scroll") ? "rate" : cropped ? "scrolled" : "";
}

/* ---- Direction-aware horizontal slide between tabs --------------------
   A navigation between two destinations of the bar (Accueil → Demandes →
   Messages → Compte, top bar or phone bar) or between two views of a
   Segmented control (Mes animaux / Explorer, Reçues / Envoyées / Validées…)
   pushes the old content out on one side while the new one enters from the
   other. The side is read from where the two tabs sit on screen, so it
   follows the bar in Arabic too. The snapshot layer is clipped under the
   bars: they stay live and fixed, their capsule sliding. */
type TabMove = { kind: "page" | "animal" | "conversation"; dir: number } | { kind: "view"; from: DOMRect };

/** One screen, the same view of it: Accueil opens on Mes animaux, whether or
    not its address says so. */
function sameView(from: Location, to: Location): boolean {
  const view = (l: Location) => (l.pathname === "/" ? homeViewFrom(new URLSearchParams(l.search)) : viewIn(l.search));
  return view(from) === view(to);
}
function tabMove(from: Location, to: Location): TabMove | null {
  if (from.pathname !== to.pathname) {
    const openingProfile = isConversationPath(from.pathname);
    if ((openingProfile || isConversationPath(to.pathname)) &&
        /^\/sitters\/[^/]+\/?$/.test(openingProfile ? to.pathname : from.pathname)) {
      const forward = document.documentElement.dir === "rtl" ? -1 : 1;
      return { kind: "conversation", dir: openingProfile ? forward : -forward };
    }
    // Drafts share the booking slide, with Requests on the right.
    const detail = from.pathname === "/owner/requests" ? to : to.pathname === "/owner/requests" ? from : null;
    if (detail?.pathname.startsWith("/sitters/") && (detail.state as { fromRequestDraft?: boolean } | null)?.fromRequestDraft) {
      return { kind: "animal", dir: detail === to ? -1 : 1 };
    }
    const entering = bookingOrigin(to);
    const origin = entering ?? bookingOrigin(from);
    const profile = (entering ? from : to).pathname;
    if (origin && profile === "/sitters/" + origin.sitterId) {
      return { kind: "animal", dir: entering ? -1 : 1 };
    }
    const links = [...document.querySelectorAll<HTMLAnchorElement>("header nav a[href], .workspace-bar a[href]")].filter(onScreen);
    const current = links.find((a) => a.getAttribute("aria-current") === "page");
    const target = links.find((a) => new URL(a.href).pathname === to.pathname);
    if (!current || !target || current === target) return null;
    const dir = Math.sign(target.getBoundingClientRect().left - current.getBoundingClientRect().left);
    return dir ? { kind: "page", dir } : null;
  }
  if (sameView(from, to)) return null;
  const selected = [...document.querySelectorAll("main [role=tab][aria-selected=true]")].find(onScreen);
  return selected ? { kind: "view", from: selected.getBoundingClientRect() } : null;
}
/** Where the page stands on screen in one state, and which
    views bar stays out of the slide (profile-motion.css). */
function markTab(edge: "from" | "to") {
  const main = document.querySelector("main");
  if (main) tell("picture", `--tab-${edge}`, main.getBoundingClientRect().top + "px");
  document.querySelectorAll("[data-tab-subnav]").forEach((el) => el.removeAttribute("data-tab-subnav"));
  [...document.querySelectorAll(".workspace-tabs")].find(onScreen)?.setAttribute("data-tab-subnav", "");
}

/* ---- Any other change of screen ---------------------------------------
   Every navigation to another screen moves: what the motions above do not
   take is pushed sideways like a tab (forward from the inline end, Back from
   the inline start), with the bars that differ fading in or out in place and
   the ones both screens share staying put (profile-motion.css,
   `data-screen-motion`). Journey and entry screens push too, from one step
   to the next, their back/progress bar and action bar staying put. Only a
   shell page without a views bar keeps its own entrance (`page-in`). */

/** How a page is acted on, and a card moved from under a finger. */
const LEAVING = ["pointerdown", "click", "keydown"] as const;

/** React Router keeps the position of the entry in `history.state.idx`. */
function historyIdx(): number | null {
  const idx = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof idx === "number" ? idx : null;
}
/** The same screen under another address: a pane beside a list that stays
    (Layout's page key), or a navigation marked `inPlace`. */
function sameScreen(from: string, to: Location) {
  if ((to.state as { inPlace?: unknown } | null)?.inPlace) return true;
  const wide = matchMedia("(min-width: 1024px)").matches;
  const key = splitPageKey(from, wide);
  if (key !== null && key === splitPageKey(to.pathname, wide)) return true;
  return !wide && isConversationPath(from) && isConversationPath(to.pathname);
}
const inShell = () => [...document.querySelectorAll(".workspace-shell")].some(onScreen);
/** A screen outside the shell (a journey step, the entry): what holds its <main>. */
/** The element a route renders at the top (a child of #root): all of a
    standalone screen, its decoration included. */
function routeRoot(el: HTMLElement): HTMLElement {
  let at = el;
  while (at.parentElement && at.parentElement !== document.body && at.parentElement.id !== "root") at = at.parentElement;
  return at;
}
/** Its own bars, told apart from its page (profile-motion.css). */
function markFlow(screen: HTMLElement) {
  screen.dataset.screenFlow = "";
  const bar = (el: Element | null, name: string) => { if (el instanceof HTMLElement && el.tagName !== "MAIN") el.dataset.screenBar = name; };
  bar(screen.firstElementChild, "top");
  bar(screen.lastElementChild, "actions");
}
function standaloneScreen(): HTMLElement | null {
  const parent = [...document.querySelectorAll("main")].find(onScreen)?.parentElement;
  if (!parent || parent === document.body || parent.id === "root" || parent.classList.contains("workspace-shell")) return null;
  return parent;
}

/* ---- Where each screen was left -----------------------------------------
   The browser's own restoration runs before a screen's code has arrived, so
   the page keeps the positions itself, for every screen: Back, Forward, a
   reload and a tab of the bar come back to where the person was; anything
   else starts at the top. A second view of one screen (`?view=`, `?tab=`)
   has a position of its own. Filters, panels and `inPlace` move nothing. */
function placeScreen(from: Location | null, to: Location, action: string) {
  if (!from) {
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (entry && entry.type !== "navigate") restoreScroll(lastScroll(to));
    return;
  }
  const placed = document.documentElement.hasAttribute("data-deck-motion");
  if (from.pathname === to.pathname) {
    if (!sameView(from, to)) restoreScroll(lastScroll(to), placed);
    return;
  }
  if (sameScreen(from.pathname, to)) return;
  restoreScroll(action === "POP" || isReturn(to.state) ? lastScroll(to) : 0, placed);
}

/* Back gives the focus to the link that led away, as a page would. */
const FOCUSABLE = "a[href], button";
const openers = new Map<string, { kind: string; at: number }>();
const openerKind = (el: Element) => el.tagName + (el.getAttribute("href") ?? el.textContent ?? "");
function rememberOpener(key: string) {
  const el = document.activeElement;
  if (!el?.matches(FOCUSABLE) || !el.closest("main")) return openers.delete(key);
  const kind = openerKind(el);
  openers.set(key, { kind, at: allOnScreen(FOCUSABLE).filter((other) => openerKind(other) === kind).indexOf(el as HTMLElement) });
}
async function focusOpener(key: string) {
  const opener = openers.get(key);
  if (!opener) return;
  openers.delete(key);
  await routeSettled();
  if (document.activeElement && document.activeElement !== document.body) return;
  const same = allOnScreen(FOCUSABLE).filter((el) => openerKind(el) === opener.kind);
  (same[opener.at] ?? same[0])?.focus({ preventScroll: true });
}

// A real history entry is still committed on every navigation. Wrapping the
// history notification also covers browser Back and Forward, not just clicks.
export default function ProfileRouter({ children }: { children: ReactNode }) {
  const [history] = useState(() => {
    /* An entry written outside the router (another script, a test) can carry
       a position that is not a number; the router would then count NaN for
       every later entry, and Back would believe nothing is behind it. Start
       the count again from here. */
    const state = window.history.state as { idx?: unknown } | null;
    if (state && "idx" in state && !(typeof state.idx === "number" && Number.isInteger(state.idx))) {
      window.history.replaceState({ ...state, idx: 0 }, "");
    }
    return createBrowserHistory({ v5Compat: true });
  });
  /* `cover`: what a card opens, being made under the page still on screen
     (`Cover`). One state with the screen shown: wherever the person goes, it
     is gone as they get there, shown or left before that. */
  const [route, setRoute] = useState<{ action: Action; location: Location; cover?: Location }>(() => ({ action: history.action, location: history.location }));

  const shown = useRef<Location | null>(null);
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = route.location;
    if (from === route.location) return;
    placeScreen(from, route.location, route.action);
    if (route.action === "POP" && from && from.pathname !== route.location.pathname) void focusOpener(route.location.key);
  }, [route]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    window.history.scrollRestoration = "manual";
    const remember = () => rememberScreen(history.location, window.scrollY);
    window.addEventListener("pagehide", remember);
    let previous = history.location;
    let lastIdx = historyIdx();
    let running: { transition: ViewTransition; id: string; opening: boolean; pending?: boolean; finish?: () => void } | undefined;
    let resolveReady: (() => void) | undefined;
    let carry = () => {};

    /* A profile is made before its movement, not in it: there nothing is drawn,
       and the whole of it was one freeze. The page stays on screen meanwhile,
       and alive; the address is already the profile's, so Back, or any other
       way out, leaves it unmade. */
    let preparing: { from: Location; drop: () => void } | undefined;
    const prepare = (from: Location, next: { action: Action; location: Location }, play: () => void) => {
      let turn = 0;
      const go = () => {
        if (preparing !== mine) return;
        mine.drop();
        play();
      };
      /* In the document. The movement is a task of its own, not the end of the
         one that put it there; a frame waited for in between would be one more
         layout and paint of the page, for nothing. */
      const made = () => { turn = window.setTimeout(go); };
      /* Its code is late, or the page is not being drawn: open it all the same. */
      const late = window.setTimeout(go, 800);
      const mine = {
        from,
        drop() {
          window.clearTimeout(late);
          window.clearTimeout(turn);
          document.removeEventListener("profile-route-ready", made);
          preparing = undefined;
        },
      };
      preparing = mine;
      document.addEventListener("profile-route-ready", made, { once: true });
      startTransition(() => setRoute((shown) => ({ ...shown, cover: next.location })));
    };
    const clear = () => {
      resolveReady?.();
      resolveReady = undefined;
      running = undefined;
      delete root.dataset.profileMotion;
      delete root.dataset.profileShared;
      delete root.dataset.profileRate;
      delete root.dataset.tabMotion;
      delete root.dataset.screenMotion;
      document.querySelectorAll("[data-screen-flow], [data-screen-root], [data-screen-bar]").forEach((el) => {
        el.removeAttribute("data-screen-flow");
        el.removeAttribute("data-screen-root");
        el.removeAttribute("data-screen-bar");
      });
      document.dispatchEvent(new Event("profile-motion-end"));
      forget("picture");
      document.querySelectorAll("[data-tab-subnav]").forEach((el) => el.removeAttribute("data-tab-subnav"));
      unmarkBands();
      unmark();
    };

    /* The screen push (see `sameScreen` and above). Returns false when it does
       not apply, and the caller renders the new screen as it is. */
    const screenMotion = (from: Location, to: Location, backward: boolean) => {
      if (from.pathname === to.pathname || sameScreen(from.pathname, to)) return false;
      /* Under the cover of a first visit there is no screen to push away. */
      if (isCovered()) return false;
      const shellFrom = inShell();
      const screenFrom = shellFrom ? null : standaloneScreen();
      if (!shellFrom && !screenFrom) return false;
      /* A shell screen marked `data-screen-push` (Compte) pushes to and from
         the screens under it — Paramètres like Informations personnelles —
         though it has no views bar. */
      const pushes = () => [...document.querySelectorAll("[data-screen-push]")].some(onScreen);
      const pushFrom = pushes();

      root.dataset.screenMotion = "out";
      tell("picture", "--tab-dir", (backward ? -1 : 1) * (root.dir === "rtl" ? -1 : 1));
      if (screenFrom) markFlow(screenFrom);
      // What surrounds the step (ground, decoration) fades over the new screen.
      if (screenFrom) routeRoot(screenFrom).setAttribute("data-screen-root", "");
      const transition = document.startViewTransition(async () => {
        // Always the latest entry: a redirect may have followed `next`, and a
        // skipped push must still show where the person went.
        flushSync(() => setRoute({ action: history.action, location: history.location }));
        carry();
        if (running?.transition !== transition) return;
        // The second snapshot waits for the screen's code and any redirect.
        await routeSettled();
        if (running?.transition !== transition) return;
        running.pending = false;
        settleScroll();
        const shellTo = inShell();
        const screenTo = shellTo ? null : standaloneScreen();
        const ownEntrance = shellFrom && shellTo && !pushFrom && !pushes()
          && ![...document.querySelectorAll(".workspace-shell .workspace-tabs")].some(onScreen);
        if (ownEntrance || (!shellTo && !screenTo)) return transition.skipTransition();
        if (screenTo) markFlow(screenTo);
        root.dataset.screenMotion = "in";
        // The push is the arrival: the screen's own entrance would play twice.
        document.querySelectorAll<HTMLElement>(".page-in, .entry-stage > main, .welcome-paper > main")
          .forEach(el => { el.style.animation = "none"; });
      });
      running = { transition, id: "screen", opening: false, pending: true };
      steadyTransition(transition);
      transition.ready.catch(() => { /* Kept its own entrance, or skipped in a hidden tab. */ });
      // A page that is not being painted never runs the push: end it.
      const guard = window.setTimeout(() => {
        transition.skipTransition();
        if (running?.transition === transition) clear();
      }, 3000);
      transition.finished.finally(() => {
        clearTimeout(guard);
        if (running?.transition === transition) clear();
      });
      return true;
    };

    /* A navigation made in the same tap as a save renders together with it,
       straight away (see `stateChangedThisTask`), so it cannot take the push:
       the new screen gets an entrance in CSS instead (`data-screen-enter`) —
       its content slides in from the same side, and the bars it does not share
       with the screen left fade in. */
    let enterTimer = 0;
    const enterMotion = (from: Location, to: Location, backward: boolean) => {
      if (from.pathname === to.pathname || sameScreen(from.pathname, to)) return;
      root.dataset.screenEnter = inShell() ? "from-shell" : "from-screen";
      root.dataset.screenEnterFrom = backward === (root.dir === "rtl") ? "right" : "left";
      window.clearTimeout(enterTimer);
      enterTimer = window.setTimeout(() => {
        delete root.dataset.screenEnter;
        delete root.dataset.screenEnterFrom;
      }, 500);
    };

    /* The second half of a double click belongs to the screen that was left:
       it never acts on what the new one shows under the pointer. Going back
       may be repeated. */
    let arrived = -Infinity;
    const swallow = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const guardDoubleClick = (event: MouseEvent) => {
      if (event.detail >= 2 && event.timeStamp - arrived <= 500) swallow(event);
    };
    window.addEventListener("click", guardDoubleClick, true);
    /* A card has been opened: what is pressed on its page while the profile is
       being made is not for that page any more, and Tab would enter a screen
       nobody sees yet. The bars still answer. */
    const guardLeaving = (event: Event) => {
      if (preparing && ((event as KeyboardEvent).key === "Tab" || (event.target as Element).closest?.("main"))) swallow(event);
    };
    LEAVING.forEach((type) => window.addEventListener(type, guardLeaving, true));

    /* A profile taken away with the focus in it has the whole page worked out
       once more, in the middle of its closing: the browser's own Back leaves it
       there, the profile's own leaves it on itself, in the bar, and goes too. It
       is given up first, and the card has it back all the same. */
    const show = (next: { action: Action; location: Location }) => {
      const left = shown.current?.pathname, held = document.activeElement;
      if (left && left !== next.location.pathname && coverAt(left) && held?.closest("main, [data-back-slot]")) (held as HTMLElement).blur();
      flushSync(() => setRoute(next));
    };

    /* A swipe from the edge of the screen: Safari has already slid the screen
       behind back in, under the finger. Closing the card again after it would
       show everything twice. (Heard before the router's own listener.) */
    let swiped = false;
    const hearSwipe = (event: PopStateEvent) => { swiped = event.hasUAVisualTransition === true; };
    window.addEventListener("popstate", hearSwipe);

    const listen = history.listen(next => {
      if (preparing) {
        previous = preparing.from;
        preparing.drop();
      }
      const from = previous;
      rememberScreen(from, window.scrollY);
      /* « Modifier » and a Back control without history go back by a link:
         they say so, and the screen moves as Back does. */
      const intent = next.location.state as { stepMotion?: string; backward?: boolean } | null;
      const retreat = next.action !== "POP" && (intent?.stepMotion === "retreat" || Boolean(intent?.backward));
      const returning = next.action === "POP" || retreat;
      if (from.pathname !== next.location.pathname) arrived = returning ? -Infinity : performance.now();
      if (next.action === "PUSH") rememberOpener(from.key);
      const pair = profilePair(previous, next.location);
      previous = next.location;
      const idx = historyIdx();
      const backward = retreat || (next.action === "POP" && idx !== null && lastIdx !== null && idx < lastIdx);
      lastIdx = idx;
      // The welcome push (onboarding/welcome-motion.ts), the space crossfade
      // (hooks/use-workspace.ts) and the finger, which has already moved the
      // pages (layout/deck), own their navigations.
      if (root.matches("[data-welcome-motion], [data-space-motion], [data-deck-motion], [data-theme-motion]")) {
        setRoute(next);
        return;
      }
      if (next.action === "POP" && swiped) {
        swiped = false;
        running?.transition.skipTransition();
        clear();
        root.dataset.alreadyShown = "";
        show(next);
        settleScroll();
        delete root.dataset.alreadyShown;
        return;
      }
      const motionAllowed = document.startViewTransition && !motionReduced();
      const enabled = pair && motionAllowed;
      const move = !pair && motionAllowed ? tabMove(from, next.location) : null;

      // A redirect while a screen push waits for its screen: the push
      // captures where it finally lands, never the hop.
      if (running?.pending) {
        setRoute(next);
        return;
      }
      const reversible = move?.kind === "animal" || move?.kind === "conversation";
      const slideId = reversible ? "slide-" + move.kind : "";
      if (running) {
        // Reverse the actual compositor timelines from their current positions.
        const active = running;
        const reverse = enabled && active.id === pair.id && active.opening !== pair.opening;
        const reverseSlide = reversible && active.id === slideId
          && active.opening !== (move.dir < 0);
        if (reverse || reverseSlide) {
          const animations = pictures();
          if (animations.length) {
            active.opening = !active.opening;
            animations.forEach(a => a.reverse());
            // Keep the live snapshot's DOM until the reversed timeline ends.
            active.finish = () => show(next);
            return;
          }
          /* Turned back before its first picture: the person has not left the
             screen they are on. There is nothing to play. */
          active.transition.skipTransition();
          clear();
          show(next);
          settleScroll();
          return;
        }
        carry = carryBars(pictures());
        active.transition.skipTransition();
        clear();
        carry();
      }
      if (move) {
        root.dataset.tabMotion = move.kind;
        if (move.kind !== "view") tell("picture", "--tab-dir", move.dir);
        markTab("from");
        const transition = document.startViewTransition(async () => {
          if (running?.transition !== transition) return;
          const ready = new Promise<void>(resolve => { resolveReady = resolve; });
          show(next);
          carry();
          if (move.kind === "conversation") await routeSettled();
          else if (findOnScreen("main .page-in > [aria-busy=true]")) await ready;
          if (running?.transition !== transition) return;
          settleScroll();
          if (move.kind === "animal") {
            if (bookingOrigin(next.location)) window.scrollTo({ top: 0, behavior: "instant" });
            // Only suppress this arrival. Subsequent steps get their normal entrance.
            document.querySelectorAll<HTMLElement>(".booking-scroll .page-in, [data-panel-flow] .page-in, [data-animal-profile][role=dialog]")
              .forEach(el => { el.style.animation = "none"; });
          }
          markTab("to");
          if (move.kind === "view") {
            const selected = [...document.querySelectorAll("main [role=tab][aria-selected=true]")].find(onScreen);
            const dir = selected ? Math.sign(selected.getBoundingClientRect().left - move.from.left) : 0;
            if (!dir) return transition.skipTransition();
            tell("picture", "--tab-dir", dir);
          }
        });
        running = { transition, id: slideId, opening: reversible && move.dir < 0 };
        steadyTransition(transition);
        transition.ready.catch(() => { /* Skipped in hidden tabs, or no direction. */ });
        // A page that is not being painted never runs the slide: end it.
        // (A frozen document never settles `finished` either, so clear here.)
        const guard = window.setTimeout(() => {
          transition.skipTransition();
          if (running?.transition === transition) {
            running.finish?.();
            clear();
          }
        }, 1500);
        transition.finished.finally(() => {
          clearTimeout(guard);
          if (running?.transition === transition) {
            running.finish?.();
            clear();
          }
        });
        return;
      }
      const source = enabled && findOnScreen(pair.opening ? pair.card : pair.sheet);
      if (!source || !pair || !source.getClientRects().length) {
        if (motionAllowed && stateChangedThisTask()) enterMotion(from, next.location, backward);
        else if (motionAllowed && screenMotion(from, next.location, backward)) return;
        setRoute(next);
        return;
      }

      const play = () => {
        /* While the profile was made, the page may have been scrolled a little
           further, and the card may have gone. */
        if (pair.opening) rememberScreen(from, window.scrollY);
        const source = findOnScreen(pair.opening ? pair.card : pair.sheet);
        if (!source) return setRoute(next);
        mark(source, "from");
        root.dataset.profileMotion = pair.opening ? "expand" : "collapse";
        if ("shared" in pair) root.dataset.profileShared = "animal";
        if ("rate" in pair) root.dataset.profileRate = "";
        const transition = document.startViewTransition(async () => {
          if (running?.transition !== transition) return;
          // Wait for the lazy route to commit and the list to restore its scroll
          // before the browser takes the second snapshot.
          const ready = new Promise<void>(resolve => { resolveReady = resolve; });
          show(next);
          carry();
          if (findOnScreen("main .page-in > [aria-busy=true]")) await ready;
          if (running?.transition !== transition) return;
          settleScroll();
          const target = findOnScreen(pair.opening ? pair.sheet : pair.card);
          if (!target) return transition.skipTransition();
          if (target.hasAttribute("data-request-card")) {
            target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
          }
          // The request panel is where the page lands: stand there before the
          // snapshot, as the booking's own focus will (no jump afterwards).
          if ("rate" in pair) target.closest(".booking-panel")?.scrollIntoView({ block: "start", behavior: "instant" });
          mark(target, "to");
        });
        running = { transition, id: pair.id, opening: pair.opening };
        steadyTransition(transition);
        transition.ready.catch(() => { /* Native transitions may be skipped in hidden tabs. */ });
        transition.finished.finally(() => {
          if (running?.transition !== transition) return;
          running.finish?.();
          clear();
        });
      };
      if (pair.opening && coverAt(next.location.pathname) && inShell()) prepare(from, next, play);
      else play();
    });
    const ready = () => resolveReady?.();
    document.addEventListener("profile-route-ready", ready);
    return () => {
      listen();
      window.removeEventListener("popstate", hearSwipe);
      document.removeEventListener("profile-route-ready", ready);
      window.removeEventListener("pagehide", remember);
      window.removeEventListener("click", guardDoubleClick, true);
      LEAVING.forEach((type) => window.removeEventListener(type, guardLeaving, true));
      preparing?.drop();
      running?.transition.skipTransition();
      clear();
    };
  }, [history]);

  return (
    <CoverContext.Provider value={route.cover ?? null}>
      <Router navigator={history} location={route.location} navigationType={route.action}>{children}</Router>
    </CoverContext.Provider>
  );
}
