import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigationType } from "react-router-dom";

import { publicPoint, type Placed } from "@/data/location";
import type { useOwnPlace } from "@/hooks/use-own-place";
import { positionError } from "@/hooks/use-device-position";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { readExploreView, writeExploreView } from "@/lib/view-memory";

import ExploreBar, { type ExploreDisplay } from "./ExploreBar";
import ExploreMap from "./ExploreMap";
import type { MapPin, MapPinsConfig } from "./MapPins";
import type { Bbox } from "./map-support";
import { useSitterLoop } from "./use-sitter-loop";
import { groupByZone } from "./zones";

/** What the map and the phone's selection say about one result. */
export type Described = Pick<MapPin, "name" | "place" | "label" | "art"> & {
  /** Its own page. */
  to: ComponentProps<typeof Link>["to"];
};

/** Everything a card needs to take part in the selection. */
export type CardProps = {
  ref: Ref<HTMLLIElement>;
  selected: boolean;
  hot: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Before following the card's own link: it is the card to come back to. */
  onLeave: (id: string) => void;
};

/**
 * THE EXPLORER — the card loop and the map, one selection, for both spaces:
 * the owner looking for a sitter, the sitter looking at requests.
 *
 * From 1024px the cards and the map stand side by side; below, Liste / Carte
 * switch between two views of ONE result set. The selection is an id. Taking
 * it from a pin or from a card does the same three things: the camera comes
 * closer, the pin opens on the name and the place, the card comes to the
 * front. While something is selected, moving another card to the front
 * selects that one; pressing the selected one again, or the map, lets go.
 *
 * What was selected, which card was in front and where the map stood come
 * back with the screen (`view-memory.ts`); the criteria are the address.
 */
export default function Explorer<T extends { id: string }>({
  context, viewKey, items, placed, describe, renderCard, icon, bar, display, area, onView, frameKey,
  own, before, empty, embedded = false, mapLabel, openLabel, groupLabel,
}: {
  /** Whose map and whose memory: « owner », « search », « feed »… */
  context: string;
  /** The criteria on screen: a kept selection belongs to them. */
  viewKey: string;
  items: T[];
  placed: (item: T) => Placed;
  describe: (item: T) => Described;
  renderCard: (item: T, card: CardProps) => ReactNode;
  icon: MapPinsConfig["icon"];
  bar: Pick<ComponentProps<typeof ExploreBar>, "placeLabel" | "nearMe" | "onPlace" | "filterCount" | "onFilters" | "countText" | "orderText">;
  display: ExploreDisplay;
  area: Bbox | null;
  onView: (view: { display?: ExploreDisplay; area?: Bbox | null }) => void;
  frameKey: string;
  own: ReturnType<typeof useOwnPlace>;
  /** Said once, above the cards. */
  before?: ReactNode;
  empty: ReactNode;
  /** Inside the animal's panel: its scroll and its width, not the page's. */
  embedded?: boolean;
  mapLabel: string;
  /** « Voir le profil », « Voir la demande ». */
  openLabel: string;
  groupLabel: MapPinsConfig["groupLabel"];
}) {
  const { t } = useTranslation();
  const wide = useIsWide() && !embedded;
  const showList = wide || display === "list";
  const showMap = wide || display === "map";
  const barRef = useRef<HTMLDivElement>(null);
  const mapColumn = useMapColumn(showMap, embedded);

  /* ---------------------------------------------------------- selection */
  const [restored] = useState(() => (embedded ? null : readExploreView(context, viewKey)));
  const ids = useMemo(() => new Set(items.map((item) => item.id)), [items]);
  const [picked, setPicked] = useState<string | null>(() => restored?.selected ?? null);
  /* Kept while it is still a result; let go when the criteria drop it. */
  const selected = picked && ids.has(picked) ? picked : null;
  if (picked && !selected) setPicked(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const approach = useRef<string | null>(null);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const choose = (id: string | null) => {
    approach.current = id;
    setPicked(id);
  };
  const { list, align, active } = useSitterLoop(ids, barRef, showList, restored?.card ?? undefined, {
    onSettle: (id) => {
      if (selected && selected !== id) choose(id);
    },
    onPick: choose,
  });
  const selectFromList = (id: string) => choose(selected === id ? null : id);
  const selectFromMap = (id: string | null) => {
    choose(id);
    if (!id) return;
    active.current = id;
    const card = cards.current.get(id);
    if (card) align(card);
  };

  /* « Voir dans la liste »: the card is in front, and takes the focus. */
  const focusCard = useRef(false);
  useLayoutEffect(() => {
    if (!showList || !focusCard.current) return;
    focusCard.current = false;
    const card = active.current ? cards.current.get(active.current) : null;
    if (card) align(card, true);
  }, [showList, align, active]);

  /* ------------------------------------------------- leaving, returning */
  const view = useRef({ key: viewKey, selected });
  const keep = useCallback(() => {
    if (!embedded) writeExploreView(context, { ...view.current, card: active.current ?? null });
  }, [context, embedded, active]);
  useLayoutEffect(() => {
    view.current = { key: viewKey, selected };
  }, [viewKey, selected]);
  useLayoutEffect(() => {
    window.addEventListener("pagehide", keep);
    return () => {
      window.removeEventListener("pagehide", keep);
      keep();
    };
  }, [keep]);
  /* The card's own page: that card is the one to come back to. The front card
     moves, not the selection — reading a profile is not choosing it. */
  const leave = (id: string) => {
    active.current = id;
    keep();
  };
  const navigationType = useNavigationType();
  const stripLink = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    const card = restored?.card;
    if (navigationType !== "POP" || !card || !ids.has(card)) return;
    const target = showList ? cards.current.get(card)?.querySelector<HTMLElement>("a[href], h2 button") : stripLink.current;
    target?.focus({ preventScroll: true });
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* From « no result » back to cards and the reverse: one rises in as the
     other goes. Never on arrival. */
  const wasEmpty = useRef(items.length === 0);
  const [entering, setEntering] = useState(false);
  useLayoutEffect(() => {
    const isEmpty = items.length === 0;
    if (wasEmpty.current !== isEmpty) setEntering(true);
    wasEmpty.current = isEmpty;
  }, [items.length]);
  const entrance = {
    "data-entering": entering || undefined,
    onAnimationEnd: (event: React.AnimationEvent) => {
      if (event.target === event.currentTarget) setEntering(false);
    },
  };

  /* -------------------------------------------------------------- map */
  /* Kept mounted once opened: the phone's Liste ↔ Carte is a class. */
  const [mapOpened, setMapOpened] = useState(showMap);
  if (showMap && !mapOpened) setMapOpened(true);
  const [mapFailed, setMapFailed] = useState(false);
  const { places, pins, unplaced } = useMemo(() => {
    const byPlace = groupByZone(items, (item) => ({ ...placed(item), id: item.id }));
    return {
      places: [...byPlace.zones.values()].map((zone) => zone.location),
      unplaced: byPlace.unplaced.length,
      pins: items.flatMap((item): MapPin[] => {
        const location = publicPoint(placed(item));
        if (!location) return [];
        const { name, place, label, art } = describe(item);
        return [{ id: item.id, name, place, label, art, position: location.point, precision: location.precision }];
      }),
    };
  }, [items, placed, describe]);
  const chosen = selected ? items.find((item) => item.id === selected) : undefined;
  const chosenText = chosen && describe(chosen);
  const afterMap = `${context}-after-map`;

  return (
    /* The bar heads the list column and the map stands beside it from the
       bar's row down — no empty band above the map. */
    <div className={embedded ? undefined : "lg:grid lg:grid-cols-12 lg:gap-x-8"}>
      <div className="min-w-0 lg:col-span-5">
        <div ref={barRef} className={embedded
          ? "relative z-20 bg-card pb-3"
          : "sticky top-[var(--explore-top)] z-20 -mx-4 bg-background px-4 pb-3 pt-2 md:mx-0 md:px-0"}>
          <ExploreBar
            {...bar}
            display={display}
            onDisplay={(next) => {
              onView({ display: next });
              /* The map is a whole view: it starts at the top, under the bar. */
              if (next === "map" && !embedded) window.scrollTo({ top: 0 });
            }}
            toggleClassName={embedded ? undefined : "lg:hidden"}
            areaActive={Boolean(area)}
            onClearArea={() => onView({ area: null })}
          />
          {own.unsaved && <p role="status" className="mt-2 text-caption text-muted-foreground">{t("explore.place.unsaved")}</p>}
        </div>
        {showList && (
          <div className="mt-2">
            {before}
            {items.length === 0 ? <div className="empty-results" {...entrance}>{empty}</div> : (
              <>
                <ul role="list" aria-label={bar.countText} tabIndex={0} ref={list} className="sitter-list" {...entrance}>
                  {items.map((item) => renderCard(item, {
                    ref: (node) => { if (node) cards.current.set(item.id, node); else cards.current.delete(item.id); },
                    selected: item.id === selected,
                    hot: item.id === hoverId,
                    onSelect: selectFromList,
                    onHover: setHoverId,
                    onLeave: leave,
                  }))}
                </ul>
                <span className="sr-only" aria-live="polite" aria-atomic="true" />
              </>
            )}
          </div>
        )}
      </div>

      {mapOpened && (
        <div ref={mapColumn} className={cn("explore-map-column mt-1 flex-col gap-2.5 lg:col-span-7 lg:mt-2", !embedded && "lg:sticky lg:top-[calc(var(--explore-top)+0.5rem)]", showMap ? "flex" : "hidden")}>
          {/* The map is many buttons long: a keyboard can step over it. */}
          <a
            href={`#${afterMap}`}
            onClick={(event) => {
              event.preventDefault();
              document.getElementById(afterMap)?.focus();
            }}
            className="sr-only focus:not-sr-only focus:inline-flex focus:min-h-11 focus:items-center focus:self-start focus:rounded-full focus:bg-card focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-pill focus:outline focus:outline-[3px] focus:outline-ring"
          >
            {t("map.skip")}
          </a>
          <ExploreMap
            context={context}
            label={mapLabel}
            className="min-h-0 flex-1"
            onShowList={wide ? undefined : () => onView({ display: "list" })}
            onFailureChange={setMapFailed}
            explore={{
              places,
              frameKey,
              me: own.me,
              onLocate: own.position.locate,
              locating: own.position.state.status === "locating",
              locateError: positionError(own.position.state),
              onAreaSearch: (bbox) => {
                choose(null);
                onView({ area: bbox });
              },
              pins: { pins, icon, selectedId: selected, hoverId, onSelect: selectFromMap, onHover: setHoverId, approach, groupLabel },
            }}
          />
          <div id={afterMap} tabIndex={-1} className="shrink-0 px-1 text-caption text-muted-foreground focus:outline-none">
            {/* The pin says who and where; what to do with it is under the
                map, in a row that is always there, so nothing moves. */}
            {!wide && !mapFailed && (
              <div className="flex min-h-11 items-center gap-2">
                {chosen && chosenText ? (
                  <div key={chosen.id} className="flex w-full animate-fade-in gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        active.current = chosen.id;
                        focusCard.current = true;
                        onView({ display: "list" });
                      }}
                      className={cn(STRIP, "bg-card text-foreground shadow-pill")}
                    >
                      <span className="truncate">{t("map.showInList")}</span>
                    </button>
                    <Link ref={stripLink} to={chosenText.to} onClick={() => leave(chosen.id)} className={cn(STRIP, "bg-primary text-primary-foreground")}>
                      <span className="truncate">{openLabel}</span>
                      <span className="sr-only"> — {chosenText.name}</span>
                    </Link>
                  </div>
                ) : (
                  <p className="w-full text-center">{pins.length > 0 && t("map.hint")}</p>
                )}
              </div>
            )}
            {unplaced > 0 && !mapFailed && <p className="text-center">{t("map.unplacedShort", { count: unplaced })}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

const STRIP =
  "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-full px-3 text-sm font-semibold transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring";

/** The map takes what the screen leaves below where it starts (`--map-top`);
    the arithmetic is CSS (`.explore-map-column`), so a phone's toolbar
    sliding away or a turned tablet needs no measuring. */
function useMapColumn(shown: boolean, embedded: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const column = ref.current;
    const row = column?.parentElement;
    if (!shown || !column || !row) return;
    const panel = embedded ? column.closest<HTMLElement>("[data-animal-profile]") : null;
    const measure = () => {
      if (panel) {
        const top = column.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
        column.style.height = `${Math.max(300, panel.clientHeight - top - 12)}px`;
        return;
      }
      /* Side by side the column sticks: its row says where it starts. */
      const beside = getComputedStyle(column).position === "sticky";
      const top = (beside ? row.getBoundingClientRect().top + 8 : column.getBoundingClientRect().top) + window.scrollY;
      column.style.setProperty("--map-top", `${Math.round(top)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel ?? row);
    if (row.firstElementChild) observer.observe(row.firstElementChild);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [shown, embedded]);
  return ref;
}
