import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { publicPoint, type Placed } from "@/data/location";
import { useEvent } from "@/hooks/use-event";
import type { useOwnPlace } from "@/hooks/use-own-place";
import { positionError } from "@/hooks/use-device-position";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { readExploreView, writeExploreView } from "@/lib/view-memory";
import { scrolledBy } from "@/lib/on-screen";

import type { Where } from "./explore-format";
import { DisplayToggle, ExploreSummary, FiltersButton, type ExploreDisplay, type ResultOrder } from "./ExploreBar";
import ExploreMap from "./ExploreMap";
import { createHovered } from "./hovered";
import type { MapPin, MapPinsConfig } from "./MapPins";
import type { Bbox } from "./map-support";
import MapPickBar from "./MapPickBar";
import { useMapHandoff, useMapLift } from "./map-pick";
import { useSitterLoop } from "./use-sitter-loop";
import { groupByZone } from "./zones";

/** What the map and the phone's selection say about one result. */
export type Described = Pick<MapPin, "name" | "place" | "label" | "species"> & {
  /** Its own page. */
  to: ComponentProps<typeof Link>["to"];
};

/** Everything a card needs to take part in the selection. The handlers never
    change, so a card (`memo`) is drawn again only for what concerns it. A
    card carries its id as `data-row-id`. */
export type CardProps = {
  selected: boolean;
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
 * switch between two views of ONE result set. The selection is an id, taken
 * only by a tap on a pin or on a card. It does the same three things: the
 * camera flies to the place, the pin opens on the name and the place, the
 * card comes to the front. Running through the cards (wheel, drag, arrows)
 * never moves the map; pressing the selected card again, or the map, lets go.
 *
 * What was selected, which card was in front and where the map stood come
 * back with the screen (`view-memory.ts`); the criteria are the address.
 */
export default function Explorer<T extends { id: string }>({
  context, viewKey, items, placed, describe, renderCard, icon, bar, display, area, onView, frameKey,
  own, before, empty, mapLabel, openLabel, groupLabel,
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
  bar: {
    /** Every result counted, wherever it is: the list's name. */
    total: string;
  } & Where & {
    order: ResultOrder | null;
    /** Active criteria, the place included when it is not the default. */
    filterCount: number;
    onFilters: () => void;
  };
  display: ExploreDisplay;
  area: Bbox | null;
  onView: (view: { display?: ExploreDisplay; area?: Bbox | null }) => void;
  frameKey: string;
  own: ReturnType<typeof useOwnPlace>;
  /** Said once, above the cards. */
  before?: ReactNode;
  empty: ReactNode;
  mapLabel: string;
  /** « Voir le profil », « Voir la demande ». */
  openLabel: string;
  groupLabel: MapPinsConfig["groupLabel"];
}) {
  const { t } = useTranslation();
  const handoff = useMapHandoff();
  const wide = useIsWide();
  const showList = wide || display === "list";
  const showMap = wide || display === "map";
  const barRef = useRef<HTMLDivElement>(null);
  const mapColumn = useMapColumn(showMap);
  useMapLift(mapColumn);
  /* The phone's Liste ↔ Carte slides like every Segmented view: the arriving
     view comes from the side of the tab chosen (Carte sits after Liste, so it
     comes from the end; mirrored in Arabic). First draw: no movement. */
  const swap = useRef({ display, from: 0, swapped: false });
  if (swap.current.display !== display) {
    const rtl = document.documentElement.dir === "rtl";
    swap.current = { display, from: (display === "map" ? 28 : -28) * (rtl ? -1 : 1), swapped: !wide };
  }
  const slide = swap.current.swapped && !wide
    ? { className: "segment-panel-in", style: { "--panel-from": `${swap.current.from}px` } as CSSProperties }
    : { className: undefined, style: undefined };
  const showDisplay = (next: ExploreDisplay) => {
    onView({ display: next });
    /* The map is a whole view: it starts at the top, under the bar. */
    if (next === "map") window.scrollTo({ top: 0 });
  };

  /* ---------------------------------------------------------- selection */
  const [restored] = useState(() => readExploreView(context, viewKey));
  /* What stands above the cards comes or goes: they are placed again. */
  const announced = Boolean(before);
  const ids = useMemo(() => new Set(items.map((item) => item.id)), [items, announced]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<string | null>(() => restored?.selected ?? null);
  /* Kept while it is still a result; let go when the criteria drop it. */
  const selected = picked && ids.has(picked) ? picked : null;
  if (picked && !selected) setPicked(null);
  const approach = useRef<string | null>(null);
  const choose = (id: string | null) => {
    approach.current = id;
    setPicked(id);
  };
  /* Only a press on a card behind the front one chooses it; a card brought
     forward by scrolling leaves the map where it is. */
  const { list, align, active } = useSitterLoop(ids, barRef, showList, restored?.card ?? undefined, { onPick: choose });
  const cardOf = useCallback((id: string | null) => id === null ? undefined
    : Array.from(list.current?.children ?? []).find((el): el is HTMLElement => (el as HTMLElement).dataset.rowId === id), [list]);
  /* The card and the pin the pointer is on. A card just drawn may be it. */
  const [hovered] = useState(createHovered);
  useLayoutEffect(() => {
    let lit: HTMLElement | undefined;
    const light = () => {
      const card = cardOf(hovered.id);
      if (card === lit) return;
      lit?.removeAttribute("data-hot");
      card?.setAttribute("data-hot", "");
      lit = card;
    };
    light();
    const stop = hovered.listen(light);
    return () => {
      stop();
      lit?.removeAttribute("data-hot");
    };
  }, [hovered, cardOf, showList, items]);
  /* On a phone, a tap on a card shows it on the map: chosen, camera on it. */
  const selectFromList = useEvent((id: string) => {
    if (wide) return choose(selected === id ? null : id);
    choose(id);
    active.current = id;
    showDisplay("map");
  });
  const selectFromMap = useEvent((id: string | null) => {
    choose(id);
    if (!id) return;
    active.current = id;
    const card = cardOf(id);
    if (card) align(card);
  });

  /* « Voir dans la liste »: the card is in front, and takes the focus. */
  const focusCard = useRef(false);
  useLayoutEffect(() => {
    if (!showList || !focusCard.current) return;
    focusCard.current = false;
    const card = cardOf(active.current ?? null);
    if (card) align(card, true);
  }, [showList, align, active, cardOf]);

  /* ------------------------------------------------- leaving, returning */
  const view = useRef({ key: viewKey, selected });
  const keep = useCallback(() => {
    writeExploreView(context, { ...view.current, card: active.current ?? null });
  }, [context, active]);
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
  const leave = useEvent((id: string) => {
    active.current = id;
    keep();
  });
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
        const { name, place, label, species } = describe(item);
        return [{ id: item.id, name, place, label, species, position: location.point, precision: location.precision }];
      }),
    };
  }, [items, placed, describe]);
  const chosen = selected ? items.find((item) => item.id === selected) : undefined;
  const chosenText = chosen && describe(chosen);
  const afterMap = `${context}-after-map`;

  return (
    /* The bar heads the list column and the map stands beside it from the
       bar's row down — no empty band above the map. */
    <div className="split-view lg:grid lg:grid-cols-12 lg:gap-x-8">
      <div className="min-w-0 lg:col-span-5">
        {/* One row above the cards, in both spaces: the count and the place,
            then Liste / Carte (until list and map stand side by side) and
            « Filtres » — its word from md, the icon alone below. */}
        <div ref={barRef} className="chrome-bar explore-tools sticky top-[var(--explore-top)] z-20 -mx-4 px-4 pb-2 pt-1 md:mx-0 md:px-0">
          <div className="flex min-h-11 items-center gap-2">
            <ExploreSummary countText={bar.countText} placeText={bar.placeText} order={bar.order} split={bar.split} inline="md" className="flex-1" />
            <DisplayToggle display={display} onDisplay={showDisplay} className="lg:hidden" />
            <FiltersButton count={bar.filterCount} onClick={bar.onFilters} />
          </div>
          {own.unsaved && <p role="status" className="mt-2 text-caption text-muted-foreground">{t("explore.place.unsaved")}</p>}
        </div>
        {showList && (
          <div className={cn("stack-column mt-2", slide.className)} style={slide.style}>
            {before}
            {items.length === 0 ? <div className="empty-results" {...entrance}>{empty}</div> : (
              <>
                <ul role="list" aria-label={bar.total} tabIndex={0} ref={list} className="sitter-list" {...entrance}>
                  {items.map((item) => renderCard(item, {
                    selected: item.id === selected,
                    onSelect: selectFromList,
                    onHover: hovered.set,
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
        <div ref={mapColumn} className={cn("explore-map-column mt-1 flex-col gap-2.5 lg:sticky lg:top-[calc(var(--explore-top)+0.25rem)] lg:col-span-7 lg:mt-1", showMap ? "flex" : "hidden", slide.className)} style={slide.style}>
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
              pins: { pins, icon, selectedId: selected, hovered, onSelect: selectFromMap, approach, groupLabel },
            }}
          />
          <div id={afterMap} tabIndex={-1} className="shrink-0 px-1 text-caption text-muted-foreground focus:outline-none">
            {/* The pin says who and where; what to do with it is under the
                map, in a row that is always there, so nothing moves. */}
            {!wide && !mapFailed && (
              <div className="flex min-h-11 items-center gap-2">
                {handoff ? (
                  /* Choosing a point for « Filtres »: the pins are hidden, so
                     the hint gives way to the choice's own two answers. */
                  <MapPickBar />
                ) : chosen && chosenText ? (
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
                    <Link to={chosenText.to} onClick={() => leave(chosen.id)} className={cn(STRIP, "bg-primary text-primary-foreground")}>
                      <span className="truncate">{openLabel}</span>
                      <span className="sr-only"> — {chosenText.name}</span>
                    </Link>
                  </div>
                ) : (
                  <p className="w-full text-center">{pins.length > 0 && t("map.hint")}</p>
                )}
              </div>
            )}
            {unplaced > 0 && !mapFailed && !handoff && <p data-map-unplaced="" className="text-center">{t("map.unplacedShort", { count: unplaced })}</p>}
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
function useMapColumn(shown: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const column = ref.current;
    const row = column?.parentElement;
    if (!shown || !column || !row) return;
    const measure = () => {
      /* Side by side the column sticks: its row says where it starts. */
      const beside = getComputedStyle(column).position === "sticky";
      const top = (beside ? row.getBoundingClientRect().top + 4 : column.getBoundingClientRect().top) + scrolledBy(column);
      column.style.setProperty("--map-top", `${Math.ceil(top)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    if (row.firstElementChild) observer.observe(row.firstElementChild);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [shown]);
  return ref;
}
