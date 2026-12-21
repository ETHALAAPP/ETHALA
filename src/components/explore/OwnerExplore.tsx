import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";

import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import NativeSelect from "@/components/shared/NativeSelect";
import { DateRangeField } from "@/components/shared/fields";
import { SPECIES_ICON } from "@/components/shared/species";
import { useReasonLabel } from "@/components/sitter/use-reason-label";
import { Button } from "@/components/ui/button";
import { placeName, wilayaName, wilayaOfPlace } from "@/data/algeria";
import { classificationOf, servicesFor } from "@/data/animal-catalogue";
import { pointWilaya, publicPoint, type LocationPoint } from "@/data/location";
import { kindsOf } from "@/data/animal-kinds";
import {
  EMPTY_CRITERIA,
  PRICE_STEPS,
  criteriaToParams,
  filterCount,
  matchSitters,
  needPatchFromCriteria,
  normalizeCriteria,
  parseCriteria,
  partitionReasons,
  type SearchCriteria,
  type SearchResult,
} from "@/data/criteria";
import { FOOD_LABEL_KEY, foodOffer } from "@/data/food";
import { publicSitters } from "@/data/repository";
import { CARE_TYPES, CARE_UNIT_KEY, SPECIES, type CareType, type PetCategory } from "@/data/types";
import { positionError, useDevicePoint, useDevicePosition } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDZD } from "@/utils/format";

import ExploreBar, { type ExploreDisplay } from "./ExploreBar";
import ExploreMap from "./ExploreMap";
import { useSitterLoop } from "./use-sitter-loop";
import ExploreRow from "./ExploreRow";
import ExploreSheet from "./ExploreSheet";
import LocationSheet from "./LocationSheet";
import MapLegend from "./MapLegend";
import type { CartoucheSitter, MapCartouchesConfig } from "./MapCartouches";
import { initialsOf, useSitterPlace } from "./explore-format";
import { readExploreView, writeExploreView } from "./explore-view";
import { bboxFromParam, bboxToParam, type Bbox } from "./map-support";
import { groupByZone, inArea, type MapZone } from "./zones";

const ANY = "any";
/** Below 1024 the floating tab bar covers the screen's last 7rem. */
const TAB_BAR_PX = 112;
const LEGEND_ID = "explore-after-map";

/**
 * THE OWNER'S EXPLORER (ETHALA 1.0 §5.1; ETHALA 1.5 Gate B Q1) — one engine
 * for « Explorer les pet-sitters » on Accueil and for the results of a need
 * (`/search`).
 *
 * The address holds the criteria (`criteria.ts`), `display=map` and a
 * searched map `area`, so list and map are two views of ONE result set and
 * Back, reload and a shared link land on the same thing.
 *
 * From 1024px the list and the map stand side by side (the toggle and
 * `display` are then ignored); below, Liste / Carte switch between them. The
 * map carries only cartouches (`MapCartouches`); the details are in the list.
 * One selection — a sitter id — is read by the row, the cartouche, its group
 * and the phone's strip; it is view state, kept per criteria address in
 * sessionStorage with the scroll position (D10) and restored on Back and
 * reload, never put in the address.
 */
export default function OwnerExplore({
  baseParams = {},
  syncNeed = false,
  heading,
  embedded = false,
  startWithFilters = false,
}: {
  /** Parameters kept beside the criteria (Accueil's `view=explore`). */
  embedded?: boolean;
  baseParams?: Record<string, string>;
  /** Mirror the criteria into the owner's need, so a request later quotes
      what they last asked for (`/search`). */
  syncNeed?: boolean;
  heading?: ReactNode;
  /** Open the Filters sheet on arrival (« Modifier » on a profile's brief). */
  startWithFilters?: boolean;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state, dispatch } = useDemo();
  const [params, setParams] = useSearchParams();
  const paramKey = params.toString();
  const wide = useIsWide() && !embedded;

  const criteria = useMemo(() => parseCriteria(new URLSearchParams(paramKey)), [paramKey]);
  const display: ExploreDisplay = params.get("display") === "map" ? "map" : "list";
  const area = useMemo(() => bboxFromParam(params.get("area")), [params]);
  const [searchPoint, setSearchPoint] = useState<LocationPoint | null>(null);
  const manualPoint = criteria.near || criteria.wilaya || criteria.commune ? null : searchPoint;
  /* Side by side from 1024px: both views, whatever `display` says. */
  const showList = wide || display === "list";
  const showMap = wide || display === "map";
  const mapColumn = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const column = mapColumn.current;
    const grid = column?.parentElement;
    if (!showMap || !column || !grid) return;
    const measure = () => {
      // On desktop the column sticks while scrolling. Measure its original row.
      const top = wide ? grid.getBoundingClientRect().top + 8 : column.getBoundingClientRect().top;
      const bottom = window.matchMedia("(min-width: 768px)").matches ? 16 : TAB_BAR_PX;
      const panel = column.closest("[data-animal-profile]");
      if (panel) {
        column.style.height = Math.max(300, panel.clientHeight - column.offsetTop - 12) + "px";
        return;
      }
      column.style.height = Math.max(260, Math.floor(window.innerHeight - top - window.scrollY - bottom)) + "px";
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    observer.observe(document.documentElement);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [showMap, wide]);

  const write = (next: SearchCriteria, view: { display?: ExploreDisplay; area?: Bbox | null; preservePublicationPlace?: boolean } = {}) => {
    const normalized = normalizeCriteria(next);
    const d = view.display ?? display;
    const a = view.area === undefined ? area : view.area;
    setParams(
      {
        ...baseParams,
        ...criteriaToParams(normalized),
        ...(d === "map" ? { display: "map" } : {}),
        ...(a ? { area: bboxToParam(a) } : {}),
      },
      { replace: true, preventScrollReset: true },
    );
    if (syncNeed) {
      const patch = needPatchFromCriteria(normalized);
      if (state.need.publicLocation || normalized.near || manualPoint || view.preservePublicationPlace) {
        // Browsing from a private search origin must not replace the publication location.
        delete patch.wilayaCode;
        delete patch.communeCode;
        delete patch.nearMe;
      }
      dispatch({ type: "setNeed", patch });
    }
  };

  /* ----------------------------------------------------------- results */
  const device = useDevicePoint();
  const position = useDevicePosition();
  const point = useMemo(() => (device ? ([device.lat, device.lng] as const) : null), [device]);
  const needLocation = syncNeed && criteria.wilaya === state.need.wilayaCode && criteria.commune === state.need.communeCode
    ? state.need.publicLocation : null;
  const needPoint = useMemo(() => needLocation && needLocation.mode !== "administrative"
    ? publicPoint({ publicLocation: needLocation })?.point ?? null
    : null, [needLocation]);
  const home = state.account?.wilayaId || state.account?.communeId
    ? { wilayaCode: state.account.wilayaId, communeCode: state.account.communeId }
    : state.need.wilayaCode || state.need.communeCode
      ? { wilayaCode: state.need.wilayaCode, communeCode: state.need.communeCode }
      : null;
  const pool = useMemo(() => publicSitters(state, { excludeOwn: !syncNeed }), [state, syncNeed]);
  const all = useMemo(
    () => matchSitters(pool, manualPoint || (needPoint && !criteria.near) ? {
      ...criteria, near: true, wilaya: manualPoint ? pointWilaya(manualPoint) : criteria.wilaya,
    } : criteria, home, lng, manualPoint ?? (criteria.near ? point : needPoint)),
    [pool, criteria, home?.wilayaCode, home?.communeCode, lng, point, manualPoint, needPoint], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const results = useMemo(() => all.filter((r) => inArea(area, r.sitter)), [all, area]);
  const { universal, perResult } = useMemo(() => partitionReasons(results), [results]);
  const reasonLabel = useReasonLabel();
  const search = new URLSearchParams(criteriaToParams(criteria)).toString();

  const countText = t("explore.count", { count: results.length });

  const placeLabel = manualPoint ? t("locationPicker.searchPoint") : criteria.near
    ? t("needFlow.location.nearby")
    : (placeName({ wilayaCode: criteria.wilaya, communeCode: criteria.commune }, lng) ?? t("explore.anyWilaya"));

  /* ------------------------------------------------------------ selection */
  /* View state, per criteria address (D10): restored on Back and reload,
     never on a fresh arrival. */
  const navigationType = useNavigationType();
  const { pathname } = useLocation();
  const viewKey = `${pathname}${embedded ? "animal-panel" : ""}?${new URLSearchParams({ ...criteriaToParams(criteria), ...(area ? { area: bboxToParam(area) } : {}) }).toString()}`;
  const [restored] = useState(() => (!embedded && navigationType === "POP" ? readExploreView(viewKey) : null));

  const resultIds = useMemo(() => new Set(results.map((r) => r.sitter.id)), [results]);
  const [picked, setPicked] = useState<string | null>(() => restored?.selected ?? null);
  /* Kept while it is still a result; cleared when the criteria drop it. */
  const selected = picked && resultIds.has(picked) ? picked : null;
  if (picked && !selected) setPicked(null);
  const selectedResult = selected ? results.find((r) => r.sitter.id === selected) ?? null : null;
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [revealToken, setRevealToken] = useState(0);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const bar = useRef<HTMLDivElement>(null);
  const stripLink = useRef<HTMLAnchorElement>(null);
  const { list, align, active } = useSitterLoop(resultIds, bar, showList, state.preferences.reduceMotion, restored?.card);

  /* Pressing the selected one again releases it (`aria-pressed`). */
  const selectFromList = (id: string) => {
    const next = selected === id ? null : id;
    setPicked(next);
    if (next) setRevealToken((n) => n + 1);
  };
  const pendingRow = useRef<string | null>(null);
  const selectFromMap = (id: string) => {
    setPicked(id);
    if (wide) {
      const row = rows.current.get(id);
      if (row) align(row);
    } else {
      pendingRow.current = id;
      write(criteria, { display: "list" });
    }
  };
  useLayoutEffect(() => {
    const id = pendingRow.current;
    if (!id || !showList) return;
    pendingRow.current = null;
    const row = rows.current.get(id);
    if (!row) return;
    align(row, true);
  }, [showList, align]);

  /* The scroll position, followed while here: read when leaving, because by
     then the next screen may already have changed it. */
  const lastScroll = useRef(restored?.scroll ?? 0);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Forward may restore the profile's scroll while the outgoing list
        // is still mounted for an interrupted transition.
        if (window.location.pathname === pathname) lastScroll.current = window.scrollY;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);
  const view = useRef({ key: viewKey, selected });
  useLayoutEffect(() => {
    view.current = { key: viewKey, selected };
  }, [viewKey, selected]);
  useEffect(() => {
    writeExploreView({ key: viewKey, selected, card: active.current, scroll: lastScroll.current });
  }, [viewKey, selected, active]);
  // Full reloads don't run React cleanup. Keep the offset paired with the
  // current order on both pagehide and ordinary in-app navigation.
  useLayoutEffect(() => {
    const save = () => writeExploreView({ ...view.current, card: active.current, scroll: lastScroll.current });
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [active]);
  /* From « no result » back to a stack (clearing criteria): the stack rises in
     instead of replacing the message in one frame. Never on arrival. */
  const wasEmpty = useRef(results.length === 0);
  const [stackEntering, setStackEntering] = useState(false);
  const [emptyEntering, setEmptyEntering] = useState(false);
  useLayoutEffect(() => {
    const empty = results.length === 0;
    if (wasEmpty.current && !empty) setStackEntering(true);
    if (!wasEmpty.current && empty) setEmptyEntering(true);
    wasEmpty.current = empty;
  }, [results.length]);

  /* Following « Voir le profil »: that sitter is the selection to come back to. */
  const leave = (id: string) => {
    active.current = id;
    lastScroll.current = window.scrollY;
    view.current = { key: viewKey, selected: id };
    writeExploreView({ key: viewKey, selected: id, card: active.current, scroll: lastScroll.current });
  };

  // Restore the list ourselves after it mounts. Native POP restoration would
  // scroll the outgoing profile to the list's offset before its snapshot.
  useLayoutEffect(() => {
    if (!document.startViewTransition) return;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = "auto"; };
  }, []);

  /* Back or reload: the same scroll, and focus on the link that was left. */
  useLayoutEffect(() => {
    if (!restored) return;
    if (restored.scroll > 0) window.scrollTo({ top: restored.scroll, behavior: "auto" });
    const id = restored.selected && resultIds.has(restored.selected) ? restored.selected : null;
    if (!id) return;
    const target = !wide && display === "map" ? stripLink.current : rows.current.get(id)?.querySelector<HTMLAnchorElement>("a[href]");
    target?.focus({ preventScroll: true });
    // The sticky header can finish sizing after the initial layout on mobile.
    if (restored.scroll > 0) {
      const observer = new ResizeObserver(() => {
        if (document.documentElement.scrollHeight - innerHeight < restored.scroll) return;
        observer.disconnect();
        window.scrollTo({ top: restored.scroll, behavior: "instant" });
      });
      observer.observe(document.body);
      const limit = window.setTimeout(() => observer.disconnect(), 500);
      return () => {
        clearTimeout(limit);
        observer.disconnect();
      };
    }
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  /* ------------------------------------------------------------------ map */
  // Keep the map's footprint, but don't rebuild WebGL tiles while the browser
  // is compositing the return to a card.
  const [deferMap, setDeferMap] = useState(() => wide && document.documentElement.dataset.profileMotion === "collapse");
  useLayoutEffect(() => {
    if (!deferMap) return;
    const resume = () => setDeferMap(false);
    document.addEventListener("profile-motion-end", resume);
    return () => document.removeEventListener("profile-motion-end", resume);
  }, [deferMap]);
  const [mapOpened, setMapOpened] = useState(showMap);
  if (showMap && !mapOpened) setMapOpened(true);
  const [mapFailed, setMapFailed] = useState(false);
  const placed = useMemo(() => groupByZone(results, (r) => r.sitter), [results]);
  /* The zones still frame the map and draw any privacy area; the sitters
     themselves are cartouches. */
  const zones: MapZone[] = useMemo(
    () =>
      [...placed.zones].map(([id, { items, location }]) => ({
        id,
        position: location.point,
        radiusM: location.radiusM,
        approximate: location.precision !== "precise",
        count: items.length,
        label: null,
        art: null,
        name: t("map.zoneMany", { count: items.length, zone: wilayaName(wilayaOfPlace(items[0].sitter), lng) }),
      })),
    [placed, lng, t],
  );
  const frameKey = new URLSearchParams(criteriaToParams({ ...criteria, sort: "default" })).toString();

  const placeOf = useSitterPlace();
  /* A rate only where rates compare: one service chosen. */
  const cartoucheSitters: CartoucheSitter[] = useMemo(
    () =>
      results.flatMap((r) => {
        const location = publicPoint(r.sitter);
        if (!location) return [];
        const name = r.sitter.publicName;
        const place = placeOf(r.sitter);
        const food = foodOffer(r.sitter);
        const rate = criteria.care ? r.rate.amount : null;
        const facts = { name, place, food: t(FOOD_LABEL_KEY[food]) };
        return [{
          id: r.sitter.id,
          name,
          initials: initialsOf(name),
          place,
          rate,
          food,
          label: rate === null
            ? t("map.cartoucheNoRate", facts)
            : t("map.cartouche", { ...facts, rate: `${formatDZD(rate, lng)} ${t(CARE_UNIT_KEY[r.rate.careType])}` }),
          position: location.point,
        }];
      }),
    [results, criteria.care, placeOf, lng, t],
  );
  const formatRate = useCallback((amount: number) => formatDZD(amount, lng), [lng]);
  const cartouches: MapCartouchesConfig = {
    sitters: cartoucheSitters,
    selectedId: selected,
    hoverId,
    onSelect: selectFromMap,
    onHover: setHoverId,
    revealToken,
    wide,
    formatRate,
    priceRange: (min, max) => t("map.priceRange", { min, max }),
    groupLabel: (count, places, span) => {
      const group = t("map.group", { who: t("explore.count", { count }), places });
      return span ? t("map.groupWithPrice", { group, price: criteria.care ? `${span} ${t(CARE_UNIT_KEY[criteria.care])}` : span }) : group;
    },
  };

  const row = (r: SearchResult) => (
    <ExploreRow
      key={r.sitter.id}
      ref={(node) => (node ? rows.current.set(r.sitter.id, node) : rows.current.delete(r.sitter.id))}
      result={r}
      care={criteria.care}
      reasons={perResult.get(r.sitter.id) ?? []}
      search={search}
      selected={r.sitter.id === selected}
      hot={r.sitter.id === hoverId}
      onSelect={selectFromList}
      onHover={setHoverId}
      onLeave={leave}
    />
  );

  /* Some results are « à confirmer » because the breed or species was not
     given and the sitter takes only some (Nidz 1.7): said once, with the way
     to say it. */
  const someUnknown = criteria.species !== null && !criteria.kind && results.some((r) => r.compat.level === "unknown" && r.compat.reason === "kindNotGiven");

  /* --------------------------------------------------------------- sheets */
  const [placeOpen, setPlaceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(startWithFilters);
  const [draft, setDraft] = useState<SearchCriteria>(criteria);
  const openFilters = () => {
    setDraft(criteria);
    setFiltersOpen(true);
  };
  const budgetLabel = (price: number, care: CareType | null) =>
    `${formatDZD(price, lng)} ${care ? t(CARE_UNIT_KEY[care]) : t("search.filters.perService")}`;

  return (
    <div>
      {heading}
      {/* From 1024 px the bar heads the list column and the map stands beside
          it from the controls' row down — no empty band above the map
          (ETHALA 1.5 finish review). */}
      <div className={embedded ? undefined : "lg:grid lg:grid-cols-12 lg:gap-x-8"}>
      <div className="lg:col-span-5">
      <div ref={bar} className={embedded ? "relative z-20 bg-card pb-3" : "sticky top-[var(--explore-top,3.5rem)] z-20 -mx-4 bg-background/95 px-4 pb-3 pt-2 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:top-[var(--explore-top,4.5rem)] md:mx-0 md:px-0"}>
        <ExploreBar
          placeLabel={placeLabel}
          nearMe={criteria.near}
          onPlace={() => setPlaceOpen(true)}
          filterCount={filterCount(criteria)}
          onFilters={openFilters}
          display={display}
          onDisplay={(next) => {
            write(criteria, { display: next });
            /* The map is a whole view: it starts at the top, under the bar. */
            if (next === "map" && !embedded) window.scrollTo({ top: 0 });
          }}
          toggleClassName={embedded ? "" : "lg:hidden"}
          countText={countText}
          /* On the phone's map the order means nothing. */
          areaActive={Boolean(area)}
          onClearArea={() => write(criteria, { area: null })}
        />
      </div>

        {showList && (
          <div className="mt-2">
            {/* What every result has in common, said once — repeated on each
                row it would discriminate nothing (§5.2). */}
            {universal.length > 0 && results.length > 0 && (
              <p className="mb-3 flex max-w-[70ch] flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                <span>{t("search.results.allOfThem")}</span>
                {universal.map((reason, i) => (
                  <bdi key={i} className="rounded-full bg-card px-2.5 py-1 text-caption font-medium text-foreground shadow-pill">
                    {reasonLabel(reason)}
                  </bdi>
                ))}
              </p>
            )}
            {someUnknown && criteria.species && (
              <p className="mb-3 max-w-[70ch] text-sm text-foreground">
                {t("search.results.kindHint")}{" "}
                <button
                  type="button"
                  onClick={openFilters}
                  className="-my-3 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  {t(`search.results.kindHintAction.${classificationOf(criteria.species) ?? "breed"}`)}
                </button>
              </p>
            )}
            {results.length === 0 ? (
              <div className="empty-results" data-entering={emptyEntering || undefined}
                onAnimationEnd={(e) => { if (e.target === e.currentTarget) setEmptyEntering(false); }}>
              <EmptyState
                className="bg-transparent shadow-none"
                icon={SearchX}
                title={t("search.results.emptyTitle")}
                body={t(area ? "explore.emptyArea" : "explore.emptyBody")}
                action={
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    {area ? (
                      <Button type="button" onClick={() => write(criteria, { area: null })}>
                        {t("explore.area.clear")}
                      </Button>
                    ) : (
                      <Button type="button" onClick={openFilters}>
                        {t("explore.filters.edit")}
                      </Button>
                    )}
                    {(filterCount(criteria) > 0 || criteria.wilaya || criteria.near) && (
                      <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => write({ ...EMPTY_CRITERIA, sort: criteria.sort }, { area: null })}>
                        {t("search.filters.clear")}
                      </Button>
                    )}
                  </div>
                }
              />
              </div>
            ) : (
              <>
                <ul role="list" aria-label={countText} tabIndex={0} ref={list} className="sitter-list"
                  data-entering={stackEntering || undefined}
                  onAnimationEnd={(e) => { if (e.target === e.currentTarget) setStackEntering(false); }}>
                  {results.map(row)}
                </ul>
                <span className="sr-only" aria-live="polite" aria-atomic="true" />
              </>
            )}
          </div>
        )}
      </div>

        {mapOpened && (
          /* Kept mounted behind the phone's list (a class, not `hidden`: the
             attribute loses to `flex`). */
          <div
            ref={mapColumn}
            className={cn(
              "mt-1 flex-col gap-2.5 lg:sticky lg:top-[calc(var(--explore-top,4.5rem)+0.5rem)] lg:col-span-7 lg:mt-2",
              showMap ? "flex" : "hidden",
            )}
          >
            {/* The map is many buttons long: a keyboard can step over it. */}
            <a
              href={`#${LEGEND_ID}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(LEGEND_ID)?.focus();
              }}
              className="sr-only focus:not-sr-only focus:inline-flex focus:min-h-11 focus:items-center focus:self-start focus:rounded-full focus:bg-card focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-pill focus:outline focus:outline-[3px] focus:outline-ring"
            >
              {t("map.skip")}
            </a>
            {deferMap ? (
              <div className="min-h-[10rem] flex-1 rounded-3xl bg-muted" aria-busy="true" />
            ) : (
              <ExploreMap
                zones={zones}
                selectedId={null}
                onSelect={(id) => {
                  /* Only a tap on the map itself reaches here: it clears. */
                  if (id === null) setPicked(null);
                }}
                frameKey={frameKey}
                userPoint={point}
                onLocate={position.locate}
                locating={position.state.status === "locating"}
                locateError={positionError(position.state)}
                onAreaSearch={(bbox) => {
                  setPicked(null);
                  write(criteria, { area: bbox });
                }}
                label={t("map.label.owner")}
                onShowList={wide ? undefined : () => write(criteria, { display: "list" })}
                cartouches={cartouches}
                sizing="parent"
                onFailureChange={setMapFailed}
                className="min-h-[10rem] flex-1"
              />
            )}
            <MapLegend id={LEGEND_ID} unplaced={mapFailed ? 0 : placed.unplaced.length} />
            {/* The phone's map names the selection under it — never over it. */}
            {!wide && selectedResult && !mapFailed && (
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1">
                <p className="min-w-0 leading-tight">
                  <span className="block text-caption text-muted-foreground">{t("map.selectionLabel")}</span>
                  <bdi className="block truncate text-ui font-semibold text-foreground">{selectedResult.sitter.publicName}</bdi>
                </p>
                <div className="flex flex-wrap items-center gap-x-4">
                  <Link
                    ref={stripLink}
                    to={{ pathname: `/sitters/${selectedResult.sitter.id}`, search }}
                    onClick={() => leave(selectedResult.sitter.id)}
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring"
                  >
                    {t("map.openProfile")}
                  </Link>
                  <button
                    type="button"
                    onClick={() => selectFromMap(selectedResult.sitter.id)}
                    className="inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring"
                  >
                    {t("map.showInList")}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <LocationSheet
        open={placeOpen}
        onOpenChange={setPlaceOpen}
        value={{ near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune, point: manualPoint }}
        onApply={(place) => {
          setSearchPoint(place.point ?? null);
          write({ ...criteria, near: place.near, wilaya: place.wilaya, commune: place.commune }, { area: null, preservePublicationPlace: Boolean(place.point) });
        }}
      />

      <ExploreSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title={t("explore.filters.title")}
        description={t("explore.filters.description")}
        onApply={() => {
          write(draft);
          setFiltersOpen(false);
        }}
        onReset={() => setDraft({ ...EMPTY_CRITERIA, near: draft.near, wilaya: draft.wilaya, commune: draft.commune, sort: draft.sort })}
        resetDisabled={filterCount(draft) === 0}
        applyLabel={t("explore.filters.apply")}
      >
        <fieldset>
          <legend id="f-species" className="mb-3 text-ui font-semibold text-foreground">
            {t("explore.animal")}
          </legend>
          <ChipGroup
            labelledBy="f-species"
            value={draft.species ?? ANY}
            onChange={(v) => setDraft(normalizeCriteria({ ...draft, species: v === ANY ? null : (v as PetCategory), kind: null }))}
            options={[
              { value: ANY, label: t("explore.anyAnimal") },
              ...SPECIES.map((sp) => ({ value: sp, label: t(`species.${sp}`) })),
              ...(criteria.species === "other" ? [{ value: "other", label: t("catalogue.other"), icon: SPECIES_ICON.other }] : []),
            ]}
          />
        </fieldset>

        {draft.species && draft.species !== "other" && classificationOf(draft.species) && (
          <div>
            <label htmlFor="f-kind" className="mb-3 block text-ui font-semibold text-foreground">
              {t(`catalogue.label.${classificationOf(draft.species)}`)}
            </label>
            <NativeSelect id="f-kind" value={draft.kind ?? ""} onChange={(e) => setDraft({ ...draft, kind: e.target.value || null })}>
              <option value="">{t(`search.filters.anyKind.${classificationOf(draft.species)}`)}</option>
              {kindsOf(draft.species).map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name[lng]}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}

        <fieldset>
          <legend id="f-care" className="mb-3 text-ui font-semibold text-foreground">
            {t("explore.care")}
          </legend>
          <ChipGroup
            labelledBy="f-care"
            value={draft.care ?? ANY}
            onChange={(v) => setDraft(normalizeCriteria({ ...draft, care: v === ANY ? null : (v as CareType) }))}
            options={[
              { value: ANY, label: t("explore.anyCare") },
              ...CARE_TYPES.filter((c) => servicesFor(draft.species).includes(c)).map((c) => ({ value: c, label: t(`care.${c}`) })),
            ]}
          />
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-ui font-semibold text-foreground">{t("explore.price.title")}</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["minPrice", "maxPrice"] as const).map((key) => (
              <div key={key}>
                <label htmlFor={`f-${key}`} className="mb-1.5 block text-sm text-muted-foreground">
                  {t(`explore.price.${key}`)}
                </label>
                <NativeSelect
                  id={`f-${key}`}
                  value={draft[key] === null ? "" : String(draft[key])}
                  onChange={(e) => setDraft(normalizeCriteria({ ...draft, [key]: e.target.value ? Number(e.target.value) : null }))}
                >
                  <option value="">{t("search.filters.anyPrice")}</option>
                  {PRICE_STEPS.map((p) => (
                    <option key={p} value={p}>
                      {formatDZD(p, lng)}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {draft.care ? t("explore.price.unit", { unit: t(CARE_UNIT_KEY[draft.care]) }) : t("explore.price.noService")}
          </p>
          {draft.maxPrice !== null && <span className="sr-only">{budgetLabel(draft.maxPrice, draft.care)}</span>}
        </fieldset>

        <div>
          <DateRangeField
            singleDay={draft.care === "walk"}
            value={draft.dates}
            onChange={(dates) => setDraft({ ...draft, dates })}
            singleLabel={t("need.care.dateLabel")}
            startLabel={t("need.care.startLabel")}
            endLabel={t("need.care.endLabel")}
            help={t("search.filters.datesHelp")}
          />
          {draft.dates && (
            <Button type="button" variant="ghost" size="sm" className="-ms-3 mt-2 h-11 text-muted-foreground" onClick={() => setDraft({ ...draft, dates: null })}>
              {t("search.filters.clearDates")}
            </Button>
          )}
        </div>

        {draft.care && (
          <fieldset>
            <legend id="f-sort" className="mb-3 text-ui font-semibold text-foreground">
              {t("search.sort.label")}
            </legend>
            <ChipGroup
              labelledBy="f-sort"
              value={draft.sort}
              onChange={(v) => setDraft({ ...draft, sort: v === "price" ? "price" : "default" })}
              options={[
                { value: "default", label: t("search.sort.default") },
                { value: "price", label: t("search.sort.price") },
              ]}
            />
          </fieldset>
        )}
      </ExploreSheet>
    </div>
  );
}
