import { serviceLabel } from "@/data/rates";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { PageHead } from "@/components/layout/deck/pane";

import { ChevronForward, Megaphone, Pawprint } from "@/components/icons/symbols";
import type { ExploreDisplay } from "@/components/explore/ExploreBar";
import { usePlaceLabel, useWhere } from "@/components/explore/explore-format";
import Explorer from "@/components/explore/Explorer";
import ExploreSheet from "@/components/explore/ExploreSheet";
import { FilterSection, PlaceSection } from "@/components/explore/FilterPanel";
import { givenPlace, samePlace, useSections, type Place } from "@/components/explore/place-draft";
import { bboxFromParam, bboxToParam, type Bbox } from "@/components/explore/map-support";
import { inArea } from "@/components/explore/zones";
import { pointWilaya, publicPoint, type LocationPoint } from "@/data/location";
import { categoryText } from "@/components/request/pet-facts";
import PostSnapCard from "@/components/posts/PostSnapCard";
import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import { SPECIES_ICON } from "@/components/shared/species";
import DateRangeField from "@/components/shared/DateRangeField";
import { Button } from "@/components/ui/button";
import { placeName } from "@/data/algeria";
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
import { useDevicePoint } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { useOwnPlace } from "@/hooks/use-own-place";
import { useViewState } from "@/lib/view-memory";
import { sameItems, useDemo, useDemoSelector } from "@/state/demo/context";
import { formatDateRange, toISODate, today } from "@/utils/dates";

const ANY = "any";

type Item = FeedEntry & { id: string };
const placed = (item: Item) => item.post;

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
 * Everything on screen is `Explorer`, shared with the owner's side; this page
 * decides which requests, in which order.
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
  const profile = state.sitter?.profile ?? null;
  const profileCommune = profile?.communeCode || null;
  const criteria = useMemo(
    () => usableDistance(parseFeed(new URLSearchParams(paramKey)), profileCommune),
    [paramKey, profileCommune],
  );
  const display: ExploreDisplay = params.get("display") === "map" ? "map" : "list";
  const area = useMemo(() => bboxFromParam(new URLSearchParams(paramKey).get("area")), [paramKey]);

  const visibility = sitterVisibility(state);
  const own = useOwnPlace();
  const device = useDevicePoint();
  const ownPoint = own.me?.point;
  /* A point chosen on the map orders this visit's results and goes nowhere
     else: what the settings keep is the area around it (`useOwnPlace`). */
  const [searchPoint, setSearchPoint] = useViewState<LocationPoint | null>("feed:point", null);
  const manualPoint = criteria.near || criteria.wilaya || criteria.commune ? null : searchPoint;
  /* After a reload the device point is gone; the area kept from it is not. */
  const point = useMemo(() => (device ? ([device.lat, device.lng] as const) : ownPoint ?? null), [device, ownPoint]);

  const write = (next: FeedCriteria, view: { display?: ExploreDisplay; area?: Bbox | null } = {}) => {
    const d = view.display ?? display;
    const a = view.area === undefined ? area : view.area;
    setParams(
      { ...feedToParams(usableDistance(next, profileCommune)), ...(d === "map" ? { display: "map" } : {}), ...(a ? { area: bboxToParam(a) } : {}) },
      { replace: true, preventScrollReset: true },
    );
  };

  /* One search, for what the page shows and for what the panel's draft would
     show (« Afficher n résultats »). */
  const posts = useDemoSelector(feedPosts, sameItems);
  const day = toISODate(today());
  const run = (c: FeedCriteria, chosen: LocationPoint | null) => {
    if (!profile) return { entries: [], counts: { forYou: 0, all: 0 } };
    const mp = c.near || c.wilaya || c.commune ? null : chosen;
    const from = mp ? { wilayaCode: pointWilaya(mp), communeCode: null, point: mp }
      : c.near && point ? { wilayaCode: pointWilaya(point), communeCode: null, point }
      : c.wilaya || c.commune ? { wilayaCode: c.wilaya, communeCode: c.commune, publicLocation: { mode: "administrative" as const } }
      : { wilayaCode: profile.wilayaCode || null, communeCode: profile.communeCode || null, publicLocation: profile.publicLocation };
    return feedEntries(posts, profile, mp ? usableDistance({ ...c, near: true }, null) : c, from, day);
  };
  const { entries, counts } = useMemo(
    () => run(criteria, manualPoint),
    [posts, day, profile, criteria, point, manualPoint], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const shown = useMemo<Item[]>(
    () => entries.filter((e) => inArea(area, e.post)).map((e) => ({ ...e, id: e.post.id })),
    [entries, area],
  );
  /* The predefined illustration, even when the owner added a photograph:
     that one belongs to the card. */
  const placeOf = usePlaceLabel();
  const where = useWhere("feed");
  /* The place the order starts from, when one was chosen. */
  const asked = {
    wilaya: area || criteria.near ? null : criteria.wilaya,
    commune: area || criteria.near ? null : criteria.commune,
    point: area ? null : criteria.near ? point : manualPoint,
  };
  const describe = useCallback(({ post }: Item) => {
    const place = placeOf(post);
    const who = `${post.pet.name} (${categoryText(post.pet, t)}), ${t(serviceLabel(post.careType))}, ${formatDateRange(post.dates, lng)}`;
    return {
      name: post.pet.name,
      place,
      label: t(publicPoint(post)?.precision === "precise" ? "map.pinPrecise" : "map.pin", { name: who, place }),
      species: post.pet.species,
      to: postPath("sitter", post.id),
    };
  }, [placeOf, lng, t]);

  /* ---------------------------------------------------------------- panel */
  /* ONE draft for the place and every criterion: the page changes only when
     it is validated; dismissing the panel drops it. */
  type Draft = { criteria: FeedCriteria; point: LocationPoint | null; area: Bbox | null };
  const current = (): Draft => ({ criteria, point: manualPoint, area });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(current);
  const sections = useSections(filtersOpen);
  const dc = draft.criteria;
  const draftPlace: Place = { near: dc.near, wilaya: dc.wilaya, commune: dc.commune, point: dc.near || dc.wilaya || dc.commune ? null : draft.point };
  const draftCount = useMemo(
    () => (filtersOpen ? run(dc, draftPlace.point ?? null).entries.filter((e) => inArea(draft.area, e.post)).length : 0),
    [filtersOpen, draft, posts, day, profile, point], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const edit = (patch: Partial<FeedCriteria>) => setDraft((d) => ({ ...d, criteria: { ...d.criteria, ...patch } }));

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!state.sitter || !profile) return <Navigate to="/sitter/start" replace />;

  const listed = visibility === "listed";
  const undeclared = profile.acceptedSpecies.length === 0;

  const profilePlace = placeName({ wilayaCode: profile.wilayaCode, communeCode: profile.communeCode }, lng);
  /* The place, said only when one is chosen: the default is the profile's own zone. */
  const placeText = (c: FeedCriteria, chosen: LocationPoint | null, a: Bbox | null) => a ? t("explore.area.chip")
    : chosen && !c.near && !c.wilaya && !c.commune ? t("locationPicker.searchPoint")
    : c.near ? t("needFlow.location.nearby")
    : placeName({ wilayaCode: c.wilaya, communeCode: c.commune }, lng);
  const placed_ = (c: FeedCriteria, chosen: LocationPoint | null, a: Bbox | null) =>
    Boolean(a || c.near || c.wilaya || c.commune || (chosen && !c.near && !c.wilaya && !c.commune));
  /* What the Filters badge counts: the criteria, « Toutes les demandes » when
     it replaces the default « Pour vous », and a place other than the profile's. */
  const activeCount = (c: FeedCriteria, chosen: LocationPoint | null, a: Bbox | null) =>
    feedFilterCount(c) + (c.tab === "all" ? 1 : 0) + (placed_(c, chosen, a) ? 1 : 0);
  const orderFrom = criteria.near && point ? "me" : manualPoint || criteria.wilaya || criteria.commune ? "zone" : profilePlace ? "home" : null;
  const order = shown.length < 2 ? null : orderFrom;
  const widened = criteria.distance !== null || Boolean(area);

  const openFilters = () => {
    setDraft(current());
    setFiltersOpen(true);
  };
  const canApply = !dc.near || Boolean(device);
  const apply = () => {
    if (!canApply) return;
    const before: Place = { near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune, point: manualPoint };
    const moved = !samePlace(before, draftPlace);
    if (moved) {
      setSearchPoint(draftPlace.point ?? null);
      const given = givenPlace(draftPlace, device);
      if (given) own.keep(given);
    }
    write({ ...dc, distance: draftPlace.point && dc.distance === "commune" ? null : dc.distance }, { area: moved ? null : draft.area });
    setFiltersOpen(false);
  };

  /* §6.5: compact, useful, and never « accept more animals ». */
  const empty =
    criteria.tab === "forYou" && undeclared ? (
      <EmptyState
        page
        icon={Pawprint}
        title={t("feed.empty.undeclaredTitle")}
        body={t("feed.empty.undeclaredBody")}
        action={
          <Button asChild>
            <Link to="/sitter/profile/animals">{t("feed.empty.declare")}</Link>
          </Button>
        }
      />
    ) : (
      <EmptyState
        page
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
          /* One way out: what narrows the list first, then the tab itself. */
          widened || feedFilterCount(criteria) > 0 ? (
            <Button type="button" onClick={() => write({ ...EMPTY_FEED, tab: criteria.tab, near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune }, { area: null })}>
              {t(widened ? "feed.empty.widen" : "search.filters.clear")}
            </Button>
          ) : criteria.tab === "forYou" && counts.all > 0 ? (
            <Button type="button" onClick={() => write({ ...criteria, tab: "all" })}>
              {t("feed.empty.seeAll")}
            </Button>
          ) : null
        }
      />
    );

  const notice = !listed && (
    /* Reading is open to every sitter; proposing waits for the
       application. Said once, compactly, above the cards. */
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-card px-4 py-3 shadow-card">
      <p className="min-w-[min(100%,15rem)] flex-1 text-caption leading-snug text-muted-foreground">
        <span className="block text-sm font-semibold text-foreground">{t(`feed.notListed.${visibility === "hidden" ? "hidden" : "draft"}.title`)}</span>
        {t(`feed.notListed.${visibility === "hidden" ? "hidden" : "draft"}.body`)}
      </p>
      <Button asChild className="shrink-0 px-4 text-sm">
        <Link to={visibility === "hidden" ? "/sitter/profile" : sitterResumePath(state)}>
          {t("feed.notListed.action")}
          <ChevronForward className="rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );

  return (
    <div className="container md:pb-2 [--explore-top:var(--header-height)]">
      <PageHead>
        <title>
          {t("common.appName")} — {t("feed.title")}
        </title>
        <meta name="robots" content="noindex" />
      </PageHead>
      <h1 className="sr-only">{t("feed.title")}</h1>
      {/* From 1024px the cards and the map share the container's width. */}
      <div className="mx-auto max-w-[1080px] lg:max-w-none">
        <Explorer
          context="feed"
          viewKey={new URLSearchParams({ ...feedToParams(criteria), ...(area ? { area: bboxToParam(area) } : {}) }).toString()}
          items={shown}
          placed={placed}
          describe={describe}
          /* The lines said about it, then the owner's words. */
          weigh={({ post, compat, outside }) => (compat.level === "confirmed" ? 0 : 200) + (outside && outside !== "animal" ? 200 : 0) + post.pet.notes.length}
          icon={Pawprint}
          bar={{
            ...where(shown, asked, { label: placeText(criteria, manualPoint, area) }),
            total: t("feed.count", { count: shown.length }),
            order,
            filterCount: activeCount(criteria, manualPoint, area),
            onFilters: () => (filtersOpen ? setFiltersOpen(false) : openFilters()),
          }}
          display={display}
          area={area}
          onView={(view) => write(criteria, view)}
          frameKey={new URLSearchParams(feedToParams(criteria)).toString()}
          own={own}
          mapLabel={t("map.label.sitter")}
          openLabel={t("map.openRequest")}
          groupLabel={(count, places) => t("map.group", { who: t("feed.count", { count }), places })}
          renderCard={(entry, card) => (
            <PostSnapCard
              key={entry.id}
              entry={entry}
              to={postPath("sitter", entry.id)}
              undeclared={undeclared}
              proposal={standingProposal(state.proposals, entry.id, profile.id)}
              {...card}
            />
          )}
          before={notice}
          empty={empty}
        />
      </div>

      <ExploreSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title={t("explore.filters.panelTitle")}
        description={t("feed.filters.description")}
        onApply={apply}
        onReset={() => setDraft({ criteria: EMPTY_FEED, point: null, area: null })}
        resetDisabled={activeCount(dc, draftPlace.point ?? null, draft.area) === 0}
        applyDisabled={!canApply}
        applyLabel={t("explore.filters.show", { count: draftCount })}
      >
        <PlaceSection
          open={filtersOpen}
          value={draftPlace}
          onChange={(place) => setDraft((d) => ({
            criteria: { ...d.criteria, near: place.near, wilaya: place.wilaya, commune: place.commune },
            point: place.point ?? null,
            area: null,
          }))}
          summary={placeText(dc, draftPlace.point ?? null, draft.area) ?? (profilePlace ? t("feed.place.profile", { place: profilePlace }) : t("explore.anyWilaya"))}
          area={Boolean(draft.area)}
          onClearArea={() => setDraft((d) => ({ ...d, area: null }))}
          screenMap={{
            leave: () => {
              setFiltersOpen(false);
              if (display !== "map") write(criteria, { display: "map" });
            },
            back: () => setFiltersOpen(true),
          }}
          anyWilayaLabel={profilePlace ? t("feed.place.profile", { place: profilePlace }) : t("search.brief.anyZone")}
        />

        <div>
          {/* « Pour vous » / « Toutes les demandes », formerly two tabs. */}
          <FilterSection
            title={t("feed.filters.scope")}
            summary={t(`feed.tabs.${dc.tab}`)}
            active={dc.tab === "all"}
            onClear={() => edit({ tab: "forYou" })}
            open={sections.isOpen("scope")}
            onToggle={() => sections.toggle("scope")}
          >
            {(labelId) => (
              <>
                <ChipGroup
                  labelledBy={labelId}
                  value={dc.tab}
                  onChange={(v) => edit({ tab: v === "all" ? "all" : "forYou" })}
                  options={FEED_TABS.map((key) => ({ value: key, label: t(`feed.tabs.${key}`) }))}
                />
                <p className="mt-2 text-sm text-muted-foreground">{t(`feed.filters.scopeNote.${dc.tab}`)}</p>
              </>
            )}
          </FilterSection>

          <FilterSection
            title={t("explore.animal")}
            summary={dc.species ? t(`species.${dc.species}`) : t("explore.anyAnimal")}
            active={dc.species !== null}
            onClear={() => edit({ species: null })}
            open={sections.isOpen("animal")}
            onToggle={() => sections.toggle("animal")}
          >
            {(labelId) => (
              <ChipGroup
                labelledBy={labelId}
                value={dc.species ?? ANY}
                onChange={(v) => edit({ species: v === ANY ? null : (v as PetCategory) })}
                options={[
                  { value: ANY, label: t("explore.anyAnimal") },
                  ...PET_CATEGORIES.map((sp) => ({ value: sp, label: t(`species.${sp}`), icon: sp === "other" ? SPECIES_ICON.other : undefined })),
                ]}
              />
            )}
          </FilterSection>

          <FilterSection
            title={t("explore.care")}
            summary={dc.care ? t(serviceLabel(dc.care)) : t("explore.anyCare")}
            active={dc.care !== null}
            onClear={() => edit({ care: null })}
            open={sections.isOpen("care")}
            onToggle={() => sections.toggle("care")}
          >
            {(labelId) => (
              <ChipGroup
                labelledBy={labelId}
                value={dc.care ?? ANY}
                onChange={(v) => edit({ care: v === ANY ? null : (v as CareType) })}
                options={[{ value: ANY, label: t("explore.anyCare") }, ...CARE_TYPES.map((c) => ({ value: c, label: t(serviceLabel(c)) }))]}
              />
            )}
          </FilterSection>

          <FilterSection
            title={t("explore.filters.dates")}
            summary={dc.dates ? formatDateRange(dc.dates, lng) : t("explore.filters.anyDates")}
            active={dc.dates !== null}
            onClear={() => edit({ dates: null })}
            open={sections.isOpen("dates")}
            onToggle={() => sections.toggle("dates")}
          >
            {() => (
              <DateRangeField
                inline
                singleDay={false}
                value={dc.dates}
                onChange={(dates) => edit({ dates })}
                singleLabel={t("need.care.dateLabel")}
                startLabel={t("need.care.startLabel")}
                endLabel={t("need.care.endLabel")}
                help={t("feed.filters.datesHelp")}
              />
            )}
          </FilterSection>

          <FilterSection
            title={t("feed.filters.distance")}
            summary={t(`feed.distance.${dc.distance ?? "any"}`)}
            active={dc.distance !== null}
            onClear={() => edit({ distance: null })}
            open={sections.isOpen("distance")}
            onToggle={() => sections.toggle("distance")}
          >
            {(labelId) => (
              <>
                <ChipGroup
                  labelledBy={labelId}
                  value={dc.distance ?? ANY}
                  onChange={(v) => edit({ distance: v === ANY ? null : (v as FeedCriteria["distance"]) })}
                  options={[
                    { value: ANY, label: t("feed.distance.any") },
                    /* « Ma commune » only where a commune is known to order from. */
                    ...FEED_DISTANCES.filter((d) => d !== "commune" || communeKnown(dc, profileCommune)).map((d) => ({
                      value: d,
                      label: t(`feed.distance.${d}`),
                    })),
                  ]}
                />
                <p className="mt-2 text-sm text-muted-foreground">{t("feed.filters.distanceNote")}</p>
              </>
            )}
          </FilterSection>
        </div>
      </ExploreSheet>
    </div>
  );
}
