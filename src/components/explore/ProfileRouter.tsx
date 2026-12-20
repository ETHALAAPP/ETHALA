import { useLayoutEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Router } from "react-router-dom";
import { createBrowserHistory, type Location } from "@remix-run/router";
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
      document.dispatchEvent(new Event("profile-motion-end"));
      for (const key of ["--profile-from", "--profile-to", "--profile-bar"]) root.style.removeProperty(key);
      document.querySelectorAll<HTMLElement>("[data-morph]").forEach(el => {
        delete el.dataset.morph;
        if (el.hasAttribute("data-profile-id")) {
          el.style.maxHeight = el.style.marginBottom = el.style.overflow = "";
          el.style.position = el.style.top = "";
        }
      });
    };

    const listen = history.listen(next => {
      const pair = profilePair(previous, next.location);
      previous = next.location;
      const enabled = pair && document.startViewTransition && !root.classList.contains("reduce-motion")
        && !matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (running) {
        // Reverse the actual compositor timelines from their current positions.
        const active = running;
        if (enabled && active.id === pair.id && active.opening !== pair.opening) {
          const animations = document.getAnimations().filter(a =>
            (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith("::view-transition"));
          if (animations.length) {
            active.opening = pair.opening;
            animations.forEach(a => a.reverse());
            // Keep the live snapshot's DOM until the reversed timeline ends.
            active.finish = () => flushSync(() => setRoute(next));
            return;
          }
        }
        active.transition.skipTransition();
        clear();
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
