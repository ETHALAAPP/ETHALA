import {
  Suspense, memo, startTransition, useCallback, useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type ReactNode, type RefObject,
} from "react";
import { flushSync } from "react-dom";
import {
  UNSAFE_LocationContext as LocationContext, UNSAFE_NavigationContext as NavigationContext, UNSAFE_RouteContext as RouteContext, useNavigate, useNavigationType, type Location,
} from "react-router-dom";

import RouteLoading from "@/components/shared/RouteLoading";
import { BackSlotContext } from "@/components/shared/top-bar";
import { whenIdle } from "@/lib/idle";
import { quietWhile } from "@/lib/still-screen";
import { RETURN, lastScroll } from "@/lib/view-memory";
import { DemoContext, useDemo } from "@/state/demo/context";
import { restingSearch, slotAddress, type DeckSlot } from "./deck-slots";
import { handOver } from "./followers";
import { DECK_PAGES } from "./pages";
import { PaneContext } from "./pane";
import { useDeckGesture, type DeckControl } from "./use-deck-gesture";
import "./deck.css";

/**
 * THE DECK — on a touch screen, the pages of the bar lie side by side and a
 * finger moves between them (docs/ETHALA-2.0-DESIGN-SYSTEM.md, « Le geste »).
 *
 * Every page is the real screen, with its own address, laid out and drawn
 * before it is needed: the ones next to the current page are mounted while
 * the browser is idle, and keep what they hold — scroll, filters, a typed
 * search, an unfolded section — for as long as they stay close. Passing from
 * one to the other mounts nothing and unmounts nothing: the page that waited
 * becomes the document, the one that was read waits in its turn.
 *
 * A page that waits is `inert`, cannot navigate, and does not speak for the
 * app (`usePaneActive`): one page is on screen, whatever is ready beside it.
 *
 * Links, tabs, Back and Forward are untouched: they change the address, the
 * router plays its own transition, and the deck follows.
 *
 * A screen opened over a page — a pet-sitter's profile, a request — COVERS the
 * deck: the page it was opened from waits like the others, with everything it
 * holds, and is there again when the screen closes. Nothing is unmounted to
 * open it, nothing is made again, searched again or measured again to close it.
 */

/** Mounted next to the current page; kept a little further once visited. */
const NEXT = 1;
const KEPT = 2;

/** Beside the page's content, inside its Suspense: runs once its code is
    there, in the frame it is laid out. */
function Arrived({ onArrive }: { onArrive: () => void }) {
  useLayoutEffect(onArrive, [onArrive]);
  return null;
}

/** A save is shown where it was made; the pages waiting beside hear of it right
    after, a little at a time, and give way to whatever the finger does. The
    page on screen always has the state as it is. */
function PaneState({ waiting, children }: { waiting: boolean; children: ReactNode }) {
  const live = useDemo();
  const told = useDeferredValue(live);
  return <DemoContext.Provider value={waiting ? told : live}>{children}</DemoContext.Provider>;
}

type PaneProps = {
  slot: DeckSlot;
  location: Location;
  /** Null for the page on screen; else which side it waits on. */
  beside: "before" | "after" | null;
  backSlot: HTMLElement | null;
};

const Pane = memo(function Pane({ slot, location, beside, backSlot }: PaneProps) {
  const Page = DECK_PAGES[slot.path];
  /* The same page for as long as it lives: it is drawn again for what it
     listens to, and not because its place among the others changed. */
  const page = useMemo(() => <Page />, [Page]);
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const waiting = beside !== null;
  const navigation = useContext(NavigationContext);
  /* What everything in the page listens to. Landing gives it the router's own
     entry, which is the same address under another key: the page is already
     drawn for it, so what listens is told right after, a little at a time,
     and not in the frame the page lands in. Waiting, it hears of nothing. */
  const type = useNavigationType();
  const heard = useRef(type);
  if (!waiting) heard.current = type;
  const navigationType = heard.current;
  const asked = useMemo(() => ({ location, navigationType }), [location, navigationType]);
  const told = useDeferredValue(asked);
  const place = told.location.pathname === location.pathname && told.location.search === location.search && told.location.hash === location.hash ? told : asked;
  /* One navigation for as long as the page lives: landing on it, or leaving
     it, does not draw every link it holds again. */
  const turn = useRef(waiting);
  useLayoutEffect(() => { turn.current = waiting; }, [waiting]);
  const navigator = useMemo(() => quietWhile(navigation, () => turn.current), [navigation]);
  const pane = useMemo(() => ({ beside: waiting ? slot.key : null }), [waiting, slot.key]);

  /* Waiting, it stands where it was left — and where it will be read. Left by
     the finger, it is there already: it is in the box it was moved in, and
     putting it back had its style worked out once more as the other landed. */
  const address = location.pathname + location.search;
  const read = useRef<string | null>(null);
  const stand = useCallback(() => {
    if (read.current === address && document.documentElement.hasAttribute("data-deck-motion")) return;
    if (waiting && scroller.current) scroller.current.scrollTop = lastScroll(location);
    else if (document.documentElement.matches("[data-profile-motion], [data-tab-motion]")) document.dispatchEvent(new Event("profile-route-ready"));
  }, [waiting, address]); // eslint-disable-line react-hooks/exhaustive-deps -- the address is what the memory is kept by
  useLayoutEffect(stand, [stand]);
  useLayoutEffect(() => { read.current = waiting ? null : address; }, [waiting, address]);

  /* `inert` is inherited: said of a page, the browser works out every element
     it holds again. A page laid out beside is born with it; the one just left
     is off the screen already, and is told once nothing else is going on. */
  const laid = useRef(false);
  useLayoutEffect(() => {
    const el = box.current!;
    const first = !laid.current;
    laid.current = true;
    if (!waiting) el.inert = false;
    else if (first) el.inert = true;
    else return whenIdle(() => { el.inert = true; });
  }, [waiting]);

  /* Laid out beside, or shown by a transition: no entrance of its own, then or later. */
  const [still] = useState(() => waiting || document.documentElement.matches("[data-profile-motion], [data-tab-motion], [data-welcome-motion], [data-space-motion], [data-already-shown]"));

  return (
    <div ref={box} className="deck-pane" data-pane={slot.key} data-beside={beside ?? undefined}>
      <div ref={scroller} className="deck-scroll">
        <div className="page-in" style={still ? { animation: "none" } : undefined}>
          <PaneContext.Provider value={pane}>
            <NavigationContext.Provider value={navigator}>
              <LocationContext.Provider value={place}>
                <BackSlotContext.Provider value={waiting ? null : backSlot}>
                  <PaneState waiting={waiting}>
                    <Suspense fallback={<RouteLoading />}>
                      {page}
                      <Arrived onArrive={stand} />
                    </Suspense>
                  </PaneState>
                </BackSlotContext.Provider>
              </LocationContext.Provider>
            </NavigationContext.Provider>
          </PaneContext.Provider>
        </div>
      </div>
    </div>
  );
});

export default function Deck({ slots, at, location, enabled, rtl, backSlot }: {
  slots: DeckSlot[];
  /** The current page among them, or -1: a screen opened from it covers it. */
  at: number;
  location: Location;
  /** False while something open over the page owns the gesture. */
  enabled: boolean;
  rtl: boolean;
  backSlot: HTMLElement | null;
}) {
  const navigate = useNavigate();
  /* Every page of the deck hangs from the same route, with nothing in it that
     differs from one address to the next: they keep the one they were given.
     The router makes another at each navigation, for which every link of every
     page was drawn again as one landed. */
  const route = useRef(useContext(RouteContext)).current;
  const root = useRef<HTMLDivElement>(null);
  /* Covered, the page is still the one it was: only, it waits. */
  const covered = at < 0;
  const read = useRef("");
  if (!covered) read.current = slots[at].key;
  const place = covered ? Math.max(0, slots.findIndex((slot) => slot.key === read.current)) : at;
  const current = slots[place];

  /* The pages laid out. The current one always is. */
  const [laid, setLaid] = useState<string[]>([current.key]);
  const near = (index: number, distance: number) => Math.abs(index - place) <= distance;
  const shown = slots.filter((slot, index) => index === place || (near(index, KEPT) && laid.includes(slot.key)));
  const wanted = slots.filter((_, index) => near(index, NEXT)).map((slot) => slot.key);
  const missing = wanted.filter((key) => key !== current.key && !laid.includes(key));

  /* What is far now is let go of; it comes back as the memory left it. */
  useEffect(() => {
    const close = slots.filter((_, index) => Math.abs(index - place) <= KEPT).map((slot) => slot.key);
    setLaid((before) => {
      const kept = before.filter((key) => key !== current.key && close.includes(key));
      return [...kept, current.key];
    });
  }, [place, current.key, slots]);

  /* One at a time, when nothing else is going on, the way one is likelier to
     go first. None is asked for under the screen that covers them. */
  const next = covered ? undefined : missing[missing.length - 1];
  useEffect(() => {
    if (!next) return;
    return whenIdle(() => startTransition(() => setLaid((before) => (before.includes(next) ? before : [...before, next]))));
  }, [next, location]);

  /* Each page keeps its address. The current one's is the router's; a page
     left keeps the last it had, with nothing open over it. */
  const places = useRef(new Map<string, Location>());
  const placeOf = (slot: DeckSlot): Location => {
    const kept = places.current.get(slot.key);
    if (slot === current && !covered) {
      places.current.set(slot.key, location);
      return location;
    }
    const search = kept && restingSearch(slot, kept.search);
    if (kept && search === kept.search) return kept;
    const resting: Location = { hash: "", state: null, key: `beside ${slot.key}`, ...(kept ? { pathname: kept.pathname, search: search! } : slotAddress(slot)) };
    places.current.set(slot.key, resting);
    return resting;
  };

  const control = useRef<DeckControl | null>(null);
  control.current = {
    enabled,
    order: rtl ? [...slots].reverse() : slots,
    current: current.key,
    ready() {
      if (missing.length) flushSync(() => setLaid((before) => [...new Set([...before, ...wanted])]));
    },
    go(key) {
      const slot = slots.find((s) => s.key === key);
      if (!slot) return;
      const { pathname, search } = placeOf(slot);
      /* Exactly what a tap does: a view replaces its neighbour in the
         history, a tab is a new step that comes back as it was left. */
      flushSync(() => {
        if (pathname === location.pathname) navigate({ pathname, search }, { replace: true, preventScrollReset: true });
        else navigate({ pathname, search }, { state: RETURN });
      });
    },
  };
  useDeckGesture(root, control as RefObject<DeckControl>);

  /* The page changed by a tap, a link or Back. */
  const before = useRef(current);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = current;
    if (from.key === current.key || !root.current) return;
    const pane = (key: string) => root.current!.querySelector<HTMLElement>(`:scope > [data-pane="${CSS.escape(key)}"]`);
    const old = pane(from.key), now = pane(current.key);
    if (!document.documentElement.hasAttribute("data-deck-motion")) {
      root.current.dispatchEvent(new Event("deck-abandon"));
      if (old && now && from.path === current.path) handOver(old, now);
    }
    /* The bar's focus stays on the bar: the same tabs, on the new page. */
    if (old?.contains(document.activeElement) && document.activeElement?.closest("[role=tablist]")) {
      now?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    }
  }, [current]);

  return (
    <RouteContext.Provider value={route}>
      <div ref={root} className="deck" data-covered={covered || undefined}>
        {shown.map((slot) => {
          const index = slots.indexOf(slot);
          return (
            <Pane
              key={slot.key}
              slot={slot}
              location={placeOf(slot)}
              beside={index === place ? (covered ? "before" : null) : index < place ? "before" : "after"}
              backSlot={backSlot}
            />
          );
        })}
      </div>
    </RouteContext.Provider>
  );
}
