import { Suspense, createContext, memo, useContext, useLayoutEffect, useMemo, useState } from "react";
import {
  UNSAFE_LocationContext as LocationContext, UNSAFE_RouteContext as RouteContext, matchPath, useNavigationType, type Location, type NavigationType,
} from "react-router-dom";

import { BackSlotContext } from "@/components/shared/top-bar";
import RouteLoading from "@/components/shared/RouteLoading";
import { ArrivalContext, arrival } from "@/lib/arrival";
import { screen, type Screen } from "@/lib/screen";
import "./cover.css";

/**
 * WHAT A CARD OPENS — a pet-sitter's profile, a request of the feed: a screen
 * over the page it was opened from (docs/ETHALA-2.0-DESIGN-SYSTEM.md,
 * « A screen over the page »).
 *
 * The movement starts from a picture of the screen, and nothing is drawn while
 * the next one is made: a whole profile made there froze the phone for a third
 * of a second. So the profile is made first, out of sight under the page that
 * is still there and still answers, a little at a time; the movement then only
 * puts one in the place of the other. It is the same element from the first
 * moment to the last: what was made ready is what is shown.
 */
export const SitterProfile = screen(() => import("@/pages/SitterProfile"));
export const SitterPostDetail = screen(() => import("@/pages/sitter/SitterPostDetail"));

const COVERS: [path: string, page: Screen][] = [["/sitters/:id", SitterProfile], ["/sitter/posts/:id", SitterPostDetail]];

export function coverAt(pathname: string) {
  for (const [path, Page] of COVERS) {
    const match = matchPath(path, pathname);
    if (match) return { Page, match };
  }
  return null;
}

/** The address being made ready, said by the router (`ProfileRouter`). */
export const CoverContext = createContext<Location | null>(null);

/** Beside the screen's content, inside its Suspense: its code is there, and it
    is in the document. */
function Made() {
  useLayoutEffect(() => { document.dispatchEvent(new Event("profile-route-ready")); }, []);
  return null;
}

const Cover = memo(function Cover({ location, waiting, backSlot }: { location: Location; waiting: boolean; backSlot: HTMLElement | null }) {
  /* One address for all its life (its key): the page and the route it reads
     its parameters from are made once. */
  const [{ page, route }] = useState(() => {
    const { Page, match } = coverAt(location.pathname)!;
    return { page: <Page />, route: { outlet: null, isDataRoute: false, matches: [{ ...match, route: { path: match.pattern.path } }] } };
  });
  /* Landing tells it nothing new: it was made for this very entry. */
  const type = useNavigationType();
  const navigationType = waiting ? ("PUSH" as NavigationType) : type;
  /* The router makes another object of the same address as it lands: told by
     what it says, or the whole profile was drawn a second time. */
  const { key, pathname, search, hash } = location;
  const place = useMemo(() => ({ location, navigationType }), [key, pathname, search, hash, navigationType]); // eslint-disable-line react-hooks/exhaustive-deps -- see above
  /* Made ready, or shown by a transition: no entrance of its own, then or later. */
  const [still] = useState(() => waiting || document.documentElement.matches("[data-profile-motion], [data-tab-motion], [data-welcome-motion], [data-space-motion], [data-already-shown]"));
  const [reached] = useState(arrival);
  useLayoutEffect(() => { if (!waiting) reached.land(); }, [waiting, reached]);
  return (
    <div
      className="page-in"
      data-beside={waiting ? "cover" : undefined}
      /* Not `inert`: every element would inherit it, and be worked out again
         as it goes. Nothing is pressed meanwhile, nor entered with Tab: the
         router sees to it (`guardLeaving`). */
      aria-hidden={waiting || undefined}
      style={still ? { animation: "none" } : undefined}
    >
      <RouteContext.Provider value={route}>
        <LocationContext.Provider value={place}>
          <BackSlotContext.Provider value={waiting ? null : backSlot}>
            <ArrivalContext.Provider value={reached}>
              <Suspense fallback={<RouteLoading />}>
                {page}
                <Made />
              </Suspense>
            </ArrivalContext.Provider>
          </BackSlotContext.Provider>
        </LocationContext.Provider>
      </RouteContext.Provider>
    </div>
  );
});

/** The screen of this address (`shown`), or one being made ready under the page
    still on screen. It alone hears that one is: asked by `Layout`, the bars and
    the deck were drawn again for each. */
export function CoverPlace({ location, shown, backSlot }: { location: Location; shown: boolean; backSlot: HTMLElement | null }) {
  const ahead = useContext(CoverContext);
  const cover = shown ? location : ahead;
  return cover && <Cover key={cover.pathname} location={cover} waiting={!shown} backSlot={backSlot} />;
}
