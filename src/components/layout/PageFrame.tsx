import { Suspense, useContext, useDeferredValue, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { UNSAFE_LocationContext as LocationContext, UNSAFE_NavigationContext as NavigationContext, useNavigationType, type Location } from "react-router-dom";

import RouteLoading from "@/components/shared/RouteLoading";
import { BackSlotContext } from "@/components/shared/top-bar";
import { whenIdle } from "@/lib/idle";
import { quietWhile } from "@/lib/still-screen";
import { DemoContext, useDemo } from "@/state/demo/context";
import { PaneContext } from "./deck/pane";

/** A save is shown where it was made; the pages that wait hear of it right
    after, a little at a time, and give way to whatever the finger does. The
    page on screen always has the state as it is. */
function PageState({ waiting, children }: { waiting: boolean; children: ReactNode }) {
  const live = useDemo();
  const told = useDeferredValue(live);
  return <DemoContext.Provider value={waiting ? told : live}>{children}</DemoContext.Provider>;
}

/**
 * WHAT A PAGE HEARS, on screen or waiting — beside the current one (`Deck`), or
 * under the screen a card of it opened (`Layout`). Waiting, it keeps its own
 * address, can navigate nowhere and does not speak for the app
 * (`usePaneActive`). `id` tells its elements from those of the page on screen.
 */
export default function PageFrame({ id, location, waiting, backSlot, children }: {
  id: string;
  location: Location;
  waiting: boolean;
  backSlot: HTMLElement | null;
  children: ReactNode;
}) {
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
  const pane = useMemo(() => ({ beside: waiting ? id : null }), [waiting, id]);
  return (
    <PaneContext.Provider value={pane}>
      <NavigationContext.Provider value={navigator}>
        <LocationContext.Provider value={place}>
          <BackSlotContext.Provider value={waiting ? null : backSlot}>
            <PageState waiting={waiting}>
              <Suspense fallback={<RouteLoading />}>{children}</Suspense>
            </PageState>
          </BackSlotContext.Provider>
        </LocationContext.Provider>
      </NavigationContext.Provider>
    </PaneContext.Provider>
  );
}

/** Where a page waits: on a side of the current one, laid out and drawn; or
    under the screen it opened, where the browser skips it altogether. */
export type Beside = "before" | "after" | "under";

const SKIPPED = typeof CSS !== "undefined" && CSS.supports("content-visibility", "hidden");

/** `inert` is inherited: said of a page, the browser works out every element
    it holds again. A page laid out beside is born with it; the one just left
    is off the screen already, and is told once nothing else is going on. Under
    a screen it needs no telling: skipped, it can be neither pressed, nor
    focused, nor read, and says nothing to what it holds as it comes back. */
export function useInertWhile(beside: Beside | null, box: RefObject<HTMLElement>) {
  const waiting = beside !== null && !(beside === "under" && SKIPPED);
  const laid = useRef(false);
  useLayoutEffect(() => {
    const el = box.current!;
    const first = !laid.current;
    laid.current = true;
    if (!waiting) el.inert = false;
    else if (first) el.inert = true;
    else return whenIdle(() => { el.inert = true; });
  }, [waiting, box]);
}
