import { PawOutline } from "@/components/icons/ethala-icons";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { ArrowRight, Megaphone } from "lucide-react";

import ExploreBar, { type ExploreDisplay } from "@/components/explore/ExploreBar";
import ExploreMap from "@/components/explore/ExploreMap";
import ExploreSheet from "@/components/explore/ExploreSheet";
import LocationSheet from "@/components/explore/LocationSheet";
import MapLegend from "@/components/explore/MapLegend";
import type { CartoucheSitter, MapCartouchesConfig } from "@/components/explore/MapCartouches";
import { readExploreView, writeExploreView } from "@/components/explore/explore-view";
import { bboxFromParam, bboxToParam, type Bbox } from "@/components/explore/map-support";
import { groupByZone, inArea, type MapZone } from "@/components/explore/zones";
import { useSitterLoop } from "@/components/explore/use-sitter-loop";
import { pointWilaya, publicPoint, type LocationPoint } from "@/data/location";
import { ANIMAL_ART } from "@/components/illustrations/animal-art";
import { categoryText } from "@/components/request/pet-facts";
import PostSnapCard from "@/components/posts/PostSnapCard";
import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import { SPECIES_ICON } from "@/components/shared/species";
import { DateRangeField } from "@/components/shared/fields";
import { Button } from "@/components/ui/button";
import { placeName, wilayaName } from "@/data/algeria";
import {
  EMPTY_FEED,
  FEED_DISTANCES,
  FEED_TABS,
  communeKnown,
  feedEntries,
  feedFilterCount,
  feedToParams,
  parseFeed,
  usableDistance,
  type FeedCriteria,
  type FeedEntry,
} from "@/data/feed";
import { WELCOME_PATH, hasSession, postPath, sitterResumePath, sitterVisibility } from "@/data/navigation";
import { standingProposal } from "@/data/publications";
import { feedPosts } from "@/data/repository";
import { CARE_TYPES, PET_CATEGORIES, type CareType, type PetCategory } from "@/data/types";
import { positionError, useDevicePoint, useDevicePosition } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDateRange, toISODate, today } from "@/utils/dates";
import { formatDZD } from "@/utils/format";

const ANY = "any";
/** Below 1024 the floating tab bar covers the screen's last 7rem. */
const TAB_BAR_PX = 112;
const LEGEND_ID = "feed-after-map";

/** What the Filters badge counts: the sheet's filters, and « Toutes les
    demandes » when it replaces the default « Pour vous ». */
const filtersSet = (c: FeedCriteria) => feedFilterCount(c) + (c.tab === "all" ? 1 : 0);

/**
 * THE SITTER'S ACCUEIL (ETHALA 1.0 §6; ETHALA 1.6) — the requests owners
 * published, laid out as the owner's « Explorer les pet-sitters »: the
 * place, « Filtres » and the count above the card loop on the left, the map
 * beside it on the right (`data/feed.ts` holds the rules).
 *
 * « Pour vous » (what fits the sitter's own declarations) or « Toutes les
 * demandes » (everything open, each card saying what does not fit) is now
 * chosen in the filters, with the other criteria. A fit is never
 * « disponible ». An empty « Pour vous » offers to widen the zone or to look
 * at every request — never to accept more animals.
 *
 * One selection — a request id — is read by the card, its cartouche and the
 * phone's strip. From 1024px the list and the map stand side by side; below,
 * Liste / Carte switch between them, as on the owner's side.
 *
 * Where requests come from, honestly: the examples, and what the visitor
 * published from their own owner space on this device. Nobody else.
 */
export default function SitterFeed() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const [params, setParams] = useSearchParams();
  const paramKey = params.toString();
  const wide = useIsWide();
  const profile = state.sitter?.profile ?? null;
  const profileCommune = profile?.communeCode || null;
  const criteria = useMemo(
    () => usableDistance(parseFeed(new URLSearchParams(paramKey)), profileCommune),
    [paramKey, profileCommune],
  );
  const display: ExploreDisplay = params.get("display") === "map" ? "map" : "list";
  const area = useMemo(() => bboxFromParam(params.get("area")), [params]);
  const showList = wide || display === "list";
  const showMap = wide || display === "map";

  const visibility = sitterVisibility(state);
  const device = useDevicePoint();
  const position = useDevicePosition();
  const [searchPoint, setSearchPoint] = useState<LocationPoint | null>(null);
  const manualPoint = criteria.near || criteria.wilaya || criteria.commune ? null : searchPoint;
  const point = useMemo(() => (device ? ([device.lat, device.lng] as const) : null), [device]);

  const write = (next: FeedCriteria, view: { display?: ExploreDisplay; area?: Bbox | null } = {}) => {
    const d = view.display ?? display;
    const a = view.area === undefined ? area : view.area;
    setParams(
      { ...feedToParams(usableDistance(next, profileCommune)), ...(d === "map" ? { display: "map" } : {}), ...(a ? { area: bboxToParam(a) } : {}) },
      { replace: true, preventScrollReset: true },
    );
  };

  /* Ordered from the device (asked this visit), a zone chosen, or the
     profile's own zone. */
  const origin = useMemo(() => {
    if (manualPoint) return { wilayaCode: pointWilaya(manualPoint), communeCode: null, point: manualPoint };
    if (criteria.near && device) return { wilayaCode: device.wilayaId, communeCode: null, point };
    if (criteria.wilaya || criteria.commune) return { wilayaCode: criteria.wilaya, communeCode: criteria.commune, publicLocation: { mode: "administrative" as const } };
    return profile ? { wilayaCode: profile.wilayaCode || null, communeCode: profile.communeCode || null, publicLocation: profile.publicLocation } : null;
  }, [criteria.near, criteria.wilaya, criteria.commune, device, point, profile, manualPoint]);

  const { entries, counts } = useMemo(
    () => (profile ? feedEntries(feedPosts(state), profile, manualPoint ? usableDistance({ ...criteria, near: true }, null) : criteria, origin, toISODate(today())) : { entries: [], counts: { forYou: 0, all: 0 } }),
    [state, profile, criteria, origin, manualPoint],
  );
  const shown = useMemo(() => entries.filter((e) => inArea(area, e.post)), [entries, area]);

  /* ------------------------------------------------------------ selection */
  /* View state, per criteria address: restored on Back and reload, never on
     a fresh arrival (as the owner's Explorer, D10). */
  const navigationType = useNavigationType();
  const { pathname } = useLocation();
  const viewKey = `${pathname}?${new URLSearchParams({ ...feedToParams(criteria), ...(area ? { area: bboxToParam(area) } : {}) }).toString()}`;
  const [restored] = useState(() => (navigationType === "POP" ? readExploreView(viewKey) : null));

  const shownIds = useMemo(() => new Set(shown.map((e) => e.post.id)), [shown]);
  const [picked, setPicked] = useState<string | null>(() => restored?.selected ?? null);
  const selected = picked && shownIds.has(picked) ? picked : null;
  if (picked && !selected) setPicked(null);
  const selectedEntry = selected ? shown.find((e) => e.post.id === selected) ?? null : null;
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [revealToken, setRevealToken] = useState(0);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const bar = useRef<HTMLDivElement>(null);
  const stripLink = useRef<HTMLAnchorElement>(null);
  const { list, align, active } = useSitterLoop(shownIds, bar, showList, state.preferences.reduceMotion, restored?.card);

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
    if (row) align(row, true);
  }, [showList, align]);

  const view = useRef({ key: viewKey, selected });
  useLayoutEffect(() => {
    view.current = { key: viewKey, selected };
  }, [viewKey, selected]);
  useLayoutEffect(() => {
    const save = () => writeExploreView({ ...view.current, card: active.current, scroll: 0 });
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [active]);
  /* Following « Voir la demande »: that request is the card to come back to. */
  const leave = (id: string) => {
    active.current = id;
    view.current = { key: viewKey, selected: id };
    writeExploreView({ key: viewKey, selected: id, card: id, scroll: 0 });
  };

  /* From « no result » back to a stack: the stack rises in. Never on arrival. */
  const wasEmpty = useRef(shown.length === 0);
  const [stackEntering, setStackEntering] = useState(false);
  const [emptyEntering, setEmptyEntering] = useState(false);
  useLayoutEffect(() => {
    const empty = shown.length === 0;
    if (wasEmpty.current && !empty) setStackEntering(true);
    if (!wasEmpty.current && empty) setEmptyEntering(true);
    wasEmpty.current = empty;
  }, [shown.length]);

  /* ------------------------------------------------------------------ map */
  const mapColumn = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const column = mapColumn.current;
    const grid = column?.parentElement;
    if (!showMap || !column || !grid) return;
    const measure = () => {
      // On desktop the column sticks while scrolling. Measure its original row.
      const top = wide ? grid.getBoundingClientRect().top + 8 : column.getBoundingClientRect().top;
      const bottom = window.matchMedia("(min-width: 768px)").matches ? 16 : TAB_BAR_PX;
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

  const [mapOpened, setMapOpened] = useState(showMap);
  if (showMap && !mapOpened) setMapOpened(true);
  const [mapFailed, setMapFailed] = useState(false);
  const placed = useMemo(() => groupByZone(shown, (e) => e.post), [shown]);
  /* The zones still frame the map and draw any privacy area; the requests
     themselves are cartouches. */
  const zones: MapZone[] = useMemo(
    () =>
      [...placed.zones].map(([id, { items, location }]) => ({
        id,
        position: location.point,
        radiusM: location.radiusM,
        approximate: true,
        count: items.length,
        label: null,
        art: null,
        name: t("map.zoneMany", { count: items.length, zone: wilayaName(items[0].post.wilayaCode, lng) }),
      })),
    [placed, lng, t],
  );
  const cartoucheItems: CartoucheSitter[] = useMemo(
    () =>
      shown.flatMap((e) => {
        const location = publicPoint(e.post);
        if (!location) return [];
        const name = e.post.pet.name;
        const place = placeName(e.post, lng) ?? "";
        return [{
          id: e.post.id,
          name,
          initials: name.slice(0, 1).toUpperCase(),
          place,
          rate: null,
          art: ANIMAL_ART[e.post.pet.species].small,
          label: t("map.zoneOne", { name: `${name} (${categoryText(e.post.pet, t)}), ${t(`care.${e.post.careType}`)}, ${formatDateRange(e.post.dates, lng)}`, zone: place }),
          position: location.point,
        }];
      }),
    [shown, lng, t],
  );
  const formatRate = useCallback((amount: number) => formatDZD(amount, lng), [lng]);
  const cartouches: MapCartouchesConfig = {
    sitters: cartoucheItems,
    selectedId: selected,
    hoverId,
    onSelect: selectFromMap,
    onHover: setHoverId,
    revealToken,
    wide,
    formatRate,
    priceRange: (min, max) => t("map.priceRange", { min, max }),
    groupLabel: (count, places) => t("map.group", { who: t("feed.count", { count }), places }),
    countLabel: (count) => t("feed.count", { count }),
  };

  /* --------------------------------------------------------------- sheets */
  const [placeOpen, setPlaceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<FeedCriteria>(criteria);

  /* Nothing to restore focus to on a fresh arrival; on Back, the card left. */
  useEffect(() => {
    if (!restored?.selected || !shownIds.has(restored.selected)) return;
    const target = !wide && display === "map" ? stripLink.current : rows.current.get(restored.selected)?.querySelector<HTMLElement>("h2 button");
    target?.focus({ preventScroll: true });
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!state.sitter || !profile) return <Navigate to="/sitter/start" replace />;

  const listed = visibility === "listed";
  const undeclared = profile.acceptedSpecies.length === 0;
  const frameKey = new URLSearchParams(feedToParams(criteria)).toString();

  const profilePlace = placeName({ wilayaCode: profile.wilayaCode, communeCode: profile.communeCode }, lng);
  const placeLabel = manualPoint ? t("locationPicker.searchPoint") : criteria.near
    ? t("needFlow.location.nearby")
    : (placeName({ wilayaCode: criteria.wilaya, communeCode: criteria.commune }, lng) ?? profilePlace ?? t("explore.anyWilaya"));
  const orderFrom = criteria.near && point ? "me" : manualPoint || criteria.wilaya || criteria.commune ? "zone" : profilePlace ? "home" : null;
  const orderText = shown.length < 2 || !orderFrom ? null : t(`explore.sortedBy.${orderFrom}`);
  const widened = criteria.distance !== null || Boolean(area);
  const countText = t("feed.count", { count: shown.length });

  const openFilters = () => {
    setDraft(criteria);
    setFiltersOpen(true);
  };

  /* §6.5: compact, useful, and never « accept more animals ». */
  const empty =
    criteria.tab === "forYou" && undeclared ? (
      <EmptyState
        className="bg-transparent shadow-none"
        icon={PawOutline}
        title={t("feed.empty.undeclaredTitle")}
        body={t("feed.empty.undeclaredBody")}
        action={
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Button type="button" onClick={() => write({ ...criteria, tab: "all" }, { area: null })}>
              {t("feed.empty.seeAll")}
            </Button>
            <Button asChild variant="ghost">
              <Link to="/sitter/profile/animals">{t("feed.empty.declare")}</Link>
            </Button>
          </div>
        }
      />
    ) : (
      <EmptyState
        className="bg-transparent shadow-none"
        icon={Megaphone}
        title={t(criteria.tab === "forYou" ? "feed.empty.forYouTitle" : "feed.empty.title")}
        body={t(
          widened
            ? "feed.empty.bodyWiden"
            : criteria.tab === "forYou" && counts.all > 0
              ? "feed.empty.bodyForYou"
              : feedFilterCount(criteria) > 0
                ? "feed.empty.bodyFilters"
                : "feed.empty.body",
        )}
        action={
          (widened || feedFilterCount(criteria) > 0 || (criteria.tab === "forYou" && counts.all > 0)) && (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              {(widened || feedFilterCount(criteria) > 0) && (
                <Button type="button" onClick={() => write({ ...EMPTY_FEED, tab: criteria.tab, near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune }, { area: null })}>
                  {t(widened ? "feed.empty.widen" : "search.filters.clear")}
                </Button>
              )}
              {criteria.tab === "forYou" && (
                <Button type="button" variant={widened || feedFilterCount(criteria) > 0 ? "ghost" : "default"} onClick={() => write({ ...criteria, tab: "all" })}>
                  {t("feed.empty.seeAll")}
                </Button>
              )}
            </div>
          )
        }
      />
    );

  return (
    <div className="container pb-10 md:pb-16 [--explore-top:var(--header-height)] md:[--explore-top:4.5rem]">
      <Helmet>
        <title>
          {t("common.appName")} — {t("feed.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      {/* From 1024px the cards and the map share the container's width. */}
      <div className="mx-auto max-w-[1080px] lg:max-w-none">
        <h1 className="sr-only">{t("feed.title")}</h1>
        <div className="lg:grid lg:grid-cols-12 lg:gap-x-8">
          <div className="lg:col-span-5">
            <div ref={bar} className="sticky top-[var(--explore-top)] z-20 -mx-4 bg-background/95 px-4 pb-3 pt-2 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:mx-0 md:px-0">
              <ExploreBar
                placeLabel={placeLabel}
                nearMe={criteria.near}
                onPlace={() => setPlaceOpen(true)}
                filterCount={filtersSet(criteria)}
                onFilters={openFilters}
                display={display}
                onDisplay={(next) => {
                  write(criteria, { display: next });
                  if (next === "map") window.scrollTo({ top: 0 });
                }}
                toggleClassName="lg:hidden"
                countText={countText}
                orderText={orderText}
                areaActive={Boolean(area)}
                onClearArea={() => write(criteria, { area: null })}
              />
            </div>

            {!listed && (
              /* Reading is open to every sitter; proposing waits for the
                 application. Said once, compactly, above the cards. */
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3 shadow-card">
                <p className="min-w-[min(100%,15rem)] flex-1 text-caption leading-snug text-muted-foreground">
                  <span className="block text-sm font-semibold text-foreground">{t(`feed.notListed.${visibility === "hidden" ? "hidden" : "draft"}.title`)}</span>
                  {t(`feed.notListed.${visibility === "hidden" ? "hidden" : "draft"}.body`)}
                </p>
                <Button asChild className="shrink-0 px-4 text-sm">
                  <Link to={visibility === "hidden" ? "/sitter/profile" : sitterResumePath(state)}>
                    {t("feed.notListed.action")}
                    <ArrowRight className="rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}

            {showList && (
              <div className="mt-2">
                {shown.length === 0 ? (
                  <div className="empty-results" data-entering={emptyEntering || undefined}
                    onAnimationEnd={(e) => { if (e.target === e.currentTarget) setEmptyEntering(false); }}>
                    {empty}
                  </div>
                ) : (
                  <>
                    <ul role="list" aria-label={countText} tabIndex={0} ref={list} className="sitter-list"
                      data-entering={stackEntering || undefined}
                      onAnimationEnd={(e) => { if (e.target === e.currentTarget) setStackEntering(false); }}>
                      {shown.map((entry: FeedEntry) => (
                        <PostSnapCard
                          key={entry.post.id}
                          ref={(node) => (node ? rows.current.set(entry.post.id, node) : rows.current.delete(entry.post.id))}
                          entry={entry}
                          to={postPath("sitter", entry.post.id)}
                          undeclared={undeclared}
                          proposal={standingProposal(state.proposals, entry.post.id, profile.id)}
                          selected={entry.post.id === selected}
                          hot={entry.post.id === hoverId}
                          onSelect={selectFromList}
                          onHover={setHoverId}
                          onLeave={leave}
                        />
                      ))}
                    </ul>
                    <span className="sr-only" aria-live="polite" aria-atomic="true" />
                  </>
                )}
              </div>
            )}
          </div>

          {mapOpened && (
            /* Kept mounted behind the phone's list (a class, not `hidden`:
               the attribute loses to `flex`). */
            <div
              ref={mapColumn}
              className={cn(
                "mt-1 flex-col gap-2.5 lg:sticky lg:top-[calc(var(--explore-top)+0.5rem)] lg:col-span-7 lg:mt-2",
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
                label={t("map.label.sitter")}
                /* Kept across Accueil ↔ Demandes: a return shows the map as left. */
                persistKey="sitter-feed"
                onShowList={wide ? undefined : () => write(criteria, { display: "list" })}
                cartouches={cartouches}
                sizing="parent"
                onFailureChange={setMapFailed}
                className="min-h-[10rem] flex-1"
              />
              <MapLegend id={LEGEND_ID} food={false} unplaced={mapFailed ? 0 : placed.unplaced.length} />
              {/* The phone's map names the selection under it — never over it. */}
              {!wide && selectedEntry && !mapFailed && (
                <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1">
                  <p className="min-w-0 leading-tight">
                    <span className="block text-caption text-muted-foreground">{t("map.selectionLabel")}</span>
                    <bdi className="block truncate text-ui font-semibold text-foreground">{selectedEntry.post.pet.name}</bdi>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4">
                    <Link
                      ref={stripLink}
                      to={postPath("sitter", selectedEntry.post.id)}
                      onClick={() => leave(selectedEntry.post.id)}
                      className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring"
                    >
                      {t("map.openRequest")}
                    </Link>
                    <button
                      type="button"
                      onClick={() => selectFromMap(selectedEntry.post.id)}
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
      </div>

      <LocationSheet
        open={placeOpen}
        onOpenChange={setPlaceOpen}
        value={{ near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune, point: manualPoint }}
        anyWilayaLabel={profilePlace ? t("feed.place.profile", { place: profilePlace }) : undefined}
        onApply={(place) => {
          setSearchPoint(place.point ?? null);
          write({ ...criteria, near: place.near, wilaya: place.wilaya, commune: place.commune, distance: place.point && criteria.distance === "commune" ? null : criteria.distance }, { area: null });
        }}
      />

      <ExploreSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title={t("explore.filters.title")}
        description={t("feed.filters.description")}
        onApply={() => {
          setPicked(null);
          write(draft);
          setFiltersOpen(false);
        }}
        onReset={() => setDraft({ ...EMPTY_FEED, near: draft.near, wilaya: draft.wilaya, commune: draft.commune })}
        resetDisabled={filtersSet(draft) === 0}
        applyLabel={t("feed.filters.apply")}
      >
        {/* « Pour vous » / « Toutes les demandes », formerly two tabs. */}
        <fieldset>
          <legend id="ff-scope" className="mb-3 text-ui font-semibold text-foreground">
            {t("feed.filters.scope")}
          </legend>
          <ChipGroup
            labelledBy="ff-scope"
            value={draft.tab}
            onChange={(v) => setDraft({ ...draft, tab: v === "all" ? "all" : "forYou" })}
            options={FEED_TABS.map((key) => ({ value: key, label: t(`feed.tabs.${key}`) }))}
          />
          <p className="mt-2 text-sm text-muted-foreground">{t(`feed.filters.scopeNote.${draft.tab}`)}</p>
        </fieldset>

        <fieldset>
          <legend id="ff-species" className="mb-3 text-ui font-semibold text-foreground">
            {t("explore.animal")}
          </legend>
          <ChipGroup
            labelledBy="ff-species"
            value={draft.species ?? ANY}
            onChange={(v) => setDraft({ ...draft, species: v === ANY ? null : (v as PetCategory) })}
            options={[
              { value: ANY, label: t("explore.anyAnimal") },
              ...PET_CATEGORIES.map((sp) => ({ value: sp, label: t(`species.${sp}`), icon: sp === "other" ? SPECIES_ICON.other : undefined })),
            ]}
          />
        </fieldset>

        <fieldset>
          <legend id="ff-care" className="mb-3 text-ui font-semibold text-foreground">
            {t("explore.care")}
          </legend>
          <ChipGroup
            labelledBy="ff-care"
            value={draft.care ?? ANY}
            onChange={(v) => setDraft({ ...draft, care: v === ANY ? null : (v as CareType) })}
            options={[{ value: ANY, label: t("explore.anyCare") }, ...CARE_TYPES.map((c) => ({ value: c, label: t(`care.${c}`) }))]}
          />
        </fieldset>

        <div>
          <DateRangeField
            singleDay={false}
            value={draft.dates}
            onChange={(dates) => setDraft({ ...draft, dates })}
            singleLabel={t("need.care.dateLabel")}
            startLabel={t("need.care.startLabel")}
            endLabel={t("need.care.endLabel")}
            help={t("feed.filters.datesHelp")}
          />
          {draft.dates && (
            <Button type="button" variant="ghost" size="sm" className="-ms-3 mt-2 h-11 text-muted-foreground" onClick={() => setDraft({ ...draft, dates: null })}>
              {t("search.filters.clearDates")}
            </Button>
          )}
        </div>

        <fieldset>
          <legend id="ff-distance" className="mb-3 text-ui font-semibold text-foreground">
            {t("feed.filters.distance")}
          </legend>
          <ChipGroup
            labelledBy="ff-distance"
            value={draft.distance ?? ANY}
            onChange={(v) => setDraft({ ...draft, distance: v === ANY ? null : (v as FeedCriteria["distance"]) })}
            options={[
              { value: ANY, label: t("feed.distance.any") },
              /* « Ma commune » only where a commune is known to order from. */
              ...FEED_DISTANCES.filter((d) => d !== "commune" || communeKnown(draft, profileCommune)).map((d) => ({
                value: d,
                label: t(`feed.distance.${d}`),
              })),
            ]}
          />
          <p className="mt-2 text-sm text-muted-foreground">{t("feed.filters.distanceNote")}</p>
        </fieldset>
      </ExploreSheet>
    </div>
  );
}
