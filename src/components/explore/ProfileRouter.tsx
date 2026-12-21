import { useLayoutEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Router } from "react-router-dom";
import { createBrowserHistory, type Location } from "@remix-run/router";
import { bookingOrigin } from "@/data/booking-animal";
import "./profile-motion.css";

function profilePair(from: Location, to: Location) {
  const opening = to.pathname.startsWith("/sitters/");
  const profile = opening ? to : from;
  const list = opening ? from : to;
  const id = /^\/sitters\/([^/]+)$/.exec(profile.pathname)?.[1];
  if (!id || (profile.state as { resultsKey?: string } | null)?.resultsKey !== list.key) return;
  const key = CSS.escape(id);
  return { opening, id, card: `[data-row-id="${key}"] .sitter-sheet`, sheet: `[data-profile-id="${key}"]` };
}

// Limit the animated surface to the visible sheet, preserving document height.
function mark(sheet: HTMLElement, edge: "from" | "to") {
  const main = sheet.closest("main")!;
  const root = document.documentElement;
  root.style.setProperty("--profile-" + edge, main.getBoundingClientRect().top + "px");
  const { top, height } = sheet.getBoundingClientRect();
  let cropped = false;
  if (sheet.hasAttribute("data-profile-id") && height > innerHeight) {
    const offset = Math.min(Math.max(0, -top), height - innerHeight);
    sheet.style.maxHeight = innerHeight + "px";
    sheet.style.marginBottom = height - innerHeight + "px";
    sheet.style.overflow = "hidden";
    if (offset > 0) {
      sheet.style.position = "relative";
      sheet.style.top = offset + "px";
      sheet.scrollTop = offset;
      cropped = offset > (sheet.querySelector("header")?.offsetHeight ?? 0);
    }
  }
  sheet.dataset.morph = cropped ? "scrolled" : "";
}

/* ---- Direction-aware horizontal slide between tabs --------------------
   A navigation between two destinations of the bar (Accueil → Demandes →
   Messages → Compte, top bar or phone bar) or between two views of a
   Segmented control (Mes animaux / Explorer, Reçues / Envoyées / Validées…)
   pushes the old content out on one side while the new one enters from the
   other. The side is read from where the two tabs sit on screen, so it
   follows the bar in Arabic too. The snapshot layer is clipped under the
   bars: they stay live and fixed, their capsule sliding. */
type TabMove = { kind: "page" | "animal"; dir: number } | { kind: "view"; from: DOMRect };

const visible = (el: Element) => el.getClientRects().length > 0;
function tabMove(from: Location, to: Location): TabMove | null {
  if (from.pathname !== to.pathname) {
    const entering = bookingOrigin(to);
    const origin = entering ?? bookingOrigin(from);
    const profile = (entering ? from : to).pathname;
    if (origin && (profile === "/sitters/" + origin.sitterId || profile === "/owner/request/" + origin.sitterId)) {
      return { kind: "animal", dir: entering ? -1 : 1 };
    }
    const links = [...document.querySelectorAll<HTMLAnchorElement>("header nav a[href], nav.fixed a[href]")].filter(visible);
    const current = links.find((a) => a.getAttribute("aria-current") === "page");
    const target = links.find((a) => new URL(a.href).pathname === to.pathname);
    if (!current || !target || current === target) return null;
    const dir = Math.sign(target.getBoundingClientRect().left - current.getBoundingClientRect().left);
    return dir ? { kind: "page", dir } : null;
  }
  const a = new URLSearchParams(from.search), b = new URLSearchParams(to.search);
  if (a.get("view") === b.get("view") && a.get("tab") === b.get("tab")) return null;
  const selected = [...document.querySelectorAll("main [role=tab][aria-selected=true]")].find(visible);
  return selected ? { kind: "view", from: selected.getBoundingClientRect() } : null;
}
/** Bottom of the fixed bars: the slide happens below it. */
function barBottom() {
  return Math.max(0, ...[...document.querySelectorAll(".workspace-shell > :is(header, nav.fixed)")].filter(visible).map((el) => el.getBoundingClientRect().bottom));
}
/** Where the page and its footer stand on screen in one state, and which
    views bar stays out of the slide (profile-motion.css). */
function markTab(edge: "from" | "to") {
  const root = document.documentElement;
  const main = document.querySelector("main");
  if (main) root.style.setProperty(`--tab-${edge}`, main.getBoundingClientRect().top + "px");
  const foot = document.querySelector(".workspace-shell > footer");
  if (foot) root.style.setProperty(`--tab-foot-${edge}`, foot.getBoundingClientRect().top + "px");
  document.querySelectorAll("[data-tab-subnav]").forEach((el) => el.removeAttribute("data-tab-subnav"));
  [...document.querySelectorAll(".workspace-tabs")].find(visible)?.setAttribute("data-tab-subnav", "");
}

// A real history entry is still committed on every navigation. Wrapping the
// history notification also covers browser Back and Forward, not just clicks.
export default function ProfileRouter({ children }: { children: ReactNode }) {
  const [history] = useState(() => createBrowserHistory({ v5Compat: true }));
  const [route, setRoute] = useState(() => ({ action: history.action, location: history.location }));

  useLayoutEffect(() => {
    const root = document.documentElement;
    let previous = history.location;
    let running: { transition: ViewTransition; id: string; opening: boolean; finish?: () => void } | undefined;
    let resolveReady: (() => void) | undefined;
    const clear = () => {
      resolveReady?.();
      resolveReady = undefined;
      running = undefined;
      delete root.dataset.profileMotion;
      delete root.dataset.tabMotion;
      document.dispatchEvent(new Event("profile-motion-end"));
      for (const key of ["--profile-from", "--profile-to", "--profile-bar", "--tab-bar", "--tab-dir", "--tab-from", "--tab-to", "--tab-foot-from", "--tab-foot-to"]) root.style.removeProperty(key);
      document.querySelectorAll("[data-tab-subnav]").forEach((el) => el.removeAttribute("data-tab-subnav"));
      document.querySelectorAll<HTMLElement>("[data-morph]").forEach(el => {
        delete el.dataset.morph;
        if (el.hasAttribute("data-profile-id")) {
          el.style.maxHeight = el.style.marginBottom = el.style.overflow = "";
          el.style.position = el.style.top = "";
        }
      });
    };

    const listen = history.listen(next => {
      const from = previous;
      const pair = profilePair(previous, next.location);
      previous = next.location;
      const motionAllowed = document.startViewTransition && !root.classList.contains("reduce-motion")
        && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      const enabled = pair && motionAllowed;
      const move = !pair && motionAllowed ? tabMove(from, next.location) : null;

      if (running) {
        // Reverse the actual compositor timelines from their current positions.
        const active = running;
        const reverse = enabled && active.id === pair.id && active.opening !== pair.opening;
        const reverseAnimal = move?.kind === "animal" && active.id === "booking-animal"
          && active.opening !== (move.dir < 0);
        if (reverse || reverseAnimal) {
          const animations = document.getAnimations().filter(a =>
            (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition"));
          if (animations.length) {
            active.opening = !active.opening;
            animations.forEach(a => a.reverse());
            // Keep the live snapshot's DOM until the reversed timeline ends.
            active.finish = () => flushSync(() => setRoute(next));
            return;
          }
        }
        active.transition.skipTransition();
        clear();
      }
      if (move) {
        root.dataset.tabMotion = move.kind;
        root.style.setProperty("--tab-bar", move.kind === "animal" ? "0px" : barBottom() + "px");
        if (move.kind !== "view") root.style.setProperty("--tab-dir", String(move.dir));
        markTab("from");
        const transition = document.startViewTransition(async () => {
          if (running?.transition !== transition) return;
          const ready = new Promise<void>(resolve => { resolveReady = resolve; });
          flushSync(() => setRoute(next));
          if (document.querySelector("main .page-in > [aria-busy=true]")) await ready;
          if (running?.transition !== transition) return;
          if (move.kind === "animal") {
            if (move.dir < 0) window.scrollTo({ top: 0, behavior: "instant" });
            // Only suppress this arrival. Subsequent steps get their normal entrance.
            document.querySelectorAll<HTMLElement>(".booking-scroll .page-in, [data-panel-flow] .page-in, [data-animal-profile][role=dialog]")
              .forEach(el => { el.style.animation = "none"; });
          }
          markTab("to");
          if (move.kind === "view") {
            const selected = [...document.querySelectorAll("main [role=tab][aria-selected=true]")].find(visible);
            const dir = selected ? Math.sign(selected.getBoundingClientRect().left - move.from.left) : 0;
            if (!dir) return transition.skipTransition();
            root.style.setProperty("--tab-dir", String(dir));
          }
        });
        running = { transition, id: move.kind === "animal" ? "booking-animal" : "", opening: move.kind === "animal" && move.dir < 0 };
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
      const source = enabled && document.querySelector<HTMLElement>(pair.opening ? pair.card : pair.sheet);
      if (!source || !pair || !source.getClientRects().length) {
        setRoute(next);
        return;
      }

      root.dataset.profileMotion = pair.opening ? "expand" : "collapse";
      root.style.setProperty("--profile-bar", (document.querySelector("header")?.offsetHeight ?? 0) + "px");
      mark(source, "from");
      const transition = document.startViewTransition(async () => {
        if (running?.transition !== transition) return;
        // Wait for the lazy route to commit and the list to restore its scroll
        // before the browser takes the second snapshot.
        const ready = new Promise<void>(resolve => { resolveReady = resolve; });
        flushSync(() => setRoute(next));
        if (document.querySelector("main .page-in > [aria-busy=true]")) await ready;
        if (running?.transition !== transition) return;
        if (pair.opening) window.scrollTo({ top: 0, behavior: "instant" });
        const target = document.querySelector<HTMLElement>(pair.opening ? pair.sheet : pair.card);
        if (!target) return transition.skipTransition();
        mark(target, "to");
      });
      running = { transition, id: pair.id, opening: pair.opening };
      transition.ready.catch(() => { /* Native transitions may be skipped in hidden tabs. */ });
      transition.finished.finally(() => {
        if (running?.transition !== transition) return;
        running.finish?.();
        clear();
      });
    });
    const ready = () => resolveReady?.();
    document.addEventListener("profile-route-ready", ready);
    return () => {
      listen();
      document.removeEventListener("profile-route-ready", ready);
      running?.transition.skipTransition();
      clear();
    };
  }, [history]);

  return <Router navigator={history} location={route.location} navigationType={route.action}>{children}</Router>;
}
