import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CircleSlash, Megaphone, PawPrint } from "lucide-react";

import ExploreBar, { type ExploreDisplay } from "@/components/explore/ExploreBar";
import ExploreMap from "@/components/explore/ExploreMap";
import ExploreSheet from "@/components/explore/ExploreSheet";
import LocationSheet from "@/components/explore/LocationSheet";
import ZonePreview from "@/components/explore/ZonePreview";
import { bboxFromParam, bboxToParam, type Bbox } from "@/components/explore/map-support";
import { groupByZone, inArea, type MapZone } from "@/components/explore/zones";
import { pointWilaya, type LocationPoint } from "@/data/location";
import { ANIMAL_ART } from "@/components/illustrations/animal-art";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { PostCard } from "@/components/posts/post-ui";
import { categoryText } from "@/components/request/pet-facts";
import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { SPECIES_ICON } from "@/components/shared/species";
import { DateRangeField } from "@/components/shared/fields";
import { DemoNotice } from "@/components/shared/trust";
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
import { positionError, useDevicePoint, useDevicePosition } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { formatDateRange, toISODate, today } from "@/utils/dates";

const ANY = "any";

/**
 * THE SITTER'S ACCUEIL (ETHALA 1.0 §6): the requests owners published, on
 * the same explore kit as the owner's — the place, « Filtres », the count,
 * List / Map — under two tabs (`data/feed.ts` holds the rules):
 *
 *   Pour vous   what fits the sitter's own declarations;
 *   Toutes      everything open, each card saying what does not fit.
 *
 * A fit is never « disponible ». An empty « Pour vous » offers to widen the
 * zone or to look at every request — never to accept more animals.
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
  const area = useMemo(() => bboxFromParam(params.get("area")), [params]);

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

  /* --------------------------------------------------------------- sheets */
  const [placeOpen, setPlaceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<FeedCriteria>(criteria);

  /* ------------------------------------------------------------------ map */
  const [mapOpened, setMapOpened] = useState(display === "map");
  if (display === "map" && !mapOpened) setMapOpened(true);
  const [selected, setSelected] = useState<string | null>(null);
  const placed = useMemo(() => groupByZone(shown, (e) => e.post), [shown]);
  const zones: MapZone[] = useMemo(
    () =>
      [...placed.zones].map(([id, { items, location }]) => ({
        id,
        position: location.point,
        radiusM: location.radiusM,
        approximate: true,
        count: items.length,
        label: null,
        /* The zone's animal: its illustration — the first request's when a
           zone holds several, with their number on the badge. */
        art: ANIMAL_ART[items[0].post.pet.species].small,
        name:
          items.length === 1
            ? t("map.zoneOne", { name: `${items[0].post.pet.name} (${categoryText(items[0].post.pet, t)})`, zone: placeName(items[0].post, lng) })
            : t("map.zoneMany", { count: items.length, zone: placeName({ wilayaCode: items[0].post.wilayaCode }, lng) }),
      })),
    [placed, lng, t],
  );

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!state.sitter || !profile) return <Navigate to="/sitter/start" replace />;

  const listed = visibility === "listed";
  const undeclared = profile.acceptedSpecies.length === 0;
  const selection = selected ? placed.zones.get(selected) : null;
  const selectedItems = selection?.items ?? [];
  const frameKey = new URLSearchParams(feedToParams(criteria)).toString();

  const profilePlace = placeName({ wilayaCode: profile.wilayaCode, communeCode: profile.communeCode }, lng);
  const placeLabel = manualPoint ? t("locationPicker.searchPoint") : criteria.near
    ? t("needFlow.location.nearby")
    : (placeName({ wilayaCode: criteria.wilaya, communeCode: criteria.commune }, lng) ?? profilePlace ?? t("explore.anyWilaya"));
  const orderFrom = criteria.near && point ? "me" : manualPoint || criteria.wilaya || criteria.commune ? "zone" : profilePlace ? "home" : null;
  const orderText = shown.length < 2 || !orderFrom ? null : t(`explore.sortedBy.${orderFrom}`);
  const widened = criteria.distance !== null || Boolean(area);

  const openFilters = () => {
    setDraft(criteria);
    setFiltersOpen(true);
  };

  const card = (entry: FeedEntry) => {
    const mine = standingProposal(state.proposals, entry.post.id, profile.id);
    return (
      <PostCard
        key={entry.post.id}
        post={entry.post}
        to={postPath("sitter", entry.post.id)}
        compat={undeclared ? null : entry.compat}
        footer={
          <>
            {/* The animal fits; what does not is said with the same mark
                as an animal that does not. */}
            {!undeclared && entry.outside && entry.outside !== "animal" && (
              <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
                <CircleSlash className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{t(`feed.outside.${entry.outside}`)}</span>
              </p>
            )}
            {mine && <p className="mt-1.5 text-sm font-semibold text-primary">{t(`feed.proposal.${mine.status}`)}</p>}
            {!entry.post.isDemoFixture && <p className="mt-1.5 text-caption font-medium text-muted-foreground">{t("feed.yours")}</p>}
          </>
        }
      />
    );
  };

  /* §6.5: compact, useful, and never « accept more animals ». */
  const empty =
    criteria.tab === "forYou" && undeclared ? (
      <EmptyState
        icon={PawPrint}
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
    <div className="container pb-10 pt-4 md:pb-16 md:pt-8">
      <Helmet>
        <title>
          {t("common.appName")} — {t("feed.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="mx-auto max-w-[1080px]">
        {/* §6.1: no big title — the two tabs are the header. */}
        <h1 className="sr-only">{t("feed.title")}</h1>
        <Segmented
          className="w-full sm:inline-grid sm:w-auto"
          stretch
          equal={false}
          idPrefix="feed"
          label={t("feed.title")}
          value={criteria.tab}
          onChange={(tab) => {
            setSelected(null);
            write({ ...criteria, tab });
          }}
          items={FEED_TABS.map((key) => ({ key, label: t(`feed.tabs.${key}`) }))}
        />
        <SegmentPanel idPrefix="feed" activeKey={criteria.tab} className="mt-2">
          <div className="sticky top-[var(--header-height)] z-20 -mx-4 bg-background/95 px-4 pb-3 pt-2 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:top-[4.5rem] md:mx-0 md:px-0">
            <ExploreBar
              placeLabel={placeLabel}
              nearMe={criteria.near}
              onPlace={() => setPlaceOpen(true)}
              filterCount={feedFilterCount(criteria)}
              onFilters={openFilters}
              display={display}
              onDisplay={(next) => {
                setSelected(null);
                write(criteria, { display: next });
                if (next === "map") window.scrollTo({ top: 0 });
              }}
              countText={t("feed.count", { count: shown.length })}
              orderText={display === "map" ? t("map.approxLine") : orderText}
              areaActive={Boolean(area)}
              onClearArea={() => write(criteria, { area: null })}
            />
          </div>

          {!listed && (
            <div className="mb-4 flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-foreground">{t(`feed.notListed.${visibility === "hidden" ? "hidden" : "draft"}.title`)}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{t(`feed.notListed.${visibility === "hidden" ? "hidden" : "draft"}.body`)}</p>
              </div>
              <Button asChild className="shrink-0">
                <Link to={visibility === "hidden" ? "/sitter/profile" : sitterResumePath(state)}>
                  {t("feed.notListed.action")}
                  <ArrowRight className="rtl:-scale-x-100" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}

          {display === "list" && (
            <div className="mt-2">
              <DemoNotice compact className="mb-4" title={t("feed.demoTitle")} body={t("feed.demoBody")} />
              {shown.length === 0 ? (
                empty
              ) : (
                <ul role="list" className="grid gap-3 md:grid-cols-2">
                  {shown.map(card)}
                </ul>
              )}
            </div>
          )}

          {mapOpened && (
            <div hidden={display !== "map"} className="mt-1">
              <ExploreMap
                zones={zones}
                selectedId={selected}
                onSelect={setSelected}
                frameKey={frameKey}
                userPoint={point}
                onLocate={position.locate}
                locating={position.state.status === "locating"}
                locateError={positionError(position.state)}
                onAreaSearch={(bbox) => {
                  setSelected(null);
                  write(criteria, { area: bbox });
                }}
                label={t("map.label.sitter")}
                onShowList={() => write(criteria, { display: "list" })}
                preview={
                  selectedItems.length > 0 ? (
                    <ZonePreview name={placeName(selectedItems.length === 1 ? selectedItems[0].post : { wilayaCode: selectedItems[0].post.wilayaCode }, lng)} precision={selection?.location.precision ?? "wilaya"} onClose={() => setSelected(null)}>
                      {selectedItems.map((e) => (
                        <PostMini key={e.post.id} entry={e} undeclared={undeclared} />
                      ))}
                    </ZonePreview>
                  ) : null
                }
              />
            </div>
          )}
        </SegmentPanel>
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
          write(draft);
          setFiltersOpen(false);
        }}
        onReset={() => setDraft({ ...EMPTY_FEED, tab: draft.tab, near: draft.near, wilaya: draft.wilaya, commune: draft.commune })}
        resetDisabled={feedFilterCount(draft) === 0}
        applyLabel={t("feed.filters.apply")}
      >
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

/** A request in the map's preview: the animal, the service and the dates;
    the whole card opens it. */
function PostMini({ entry, undeclared }: { entry: FeedEntry; undeclared: boolean }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { post, compat } = entry;
  return (
    <li className="w-[min(20rem,86%)] shrink-0 snap-start">
      <Link
        to={postPath("sitter", post.id)}
        className="surface-press flex h-full items-center gap-3 rounded-2xl bg-background p-3 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <AnimalPortrait species={post.pet.species} className="size-14 shrink-0 rounded-[16%]" sizes="56px" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-ui font-semibold text-foreground">
            <bdi>{post.pet.name}</bdi>
            <span className="font-normal text-muted-foreground"> · {categoryText(post.pet, t)}</span>
          </span>
          {/* Service and dates on their own lines: a date range never ends in « … ». */}
          <span className="mt-0.5 block text-sm leading-snug text-foreground">{t(`care.${post.careType}`)}</span>
          <span className="block text-sm leading-snug text-foreground">{formatDateRange(post.dates, lng)}</span>
          {!undeclared && (
            <span className={compat.level === "incompatible" ? "mt-0.5 block text-caption text-muted-foreground" : "mt-0.5 block text-caption font-semibold text-foreground"}>
              {t(entry.outside ? `feed.mini.outside.${entry.outside}` : compat.level === "unknown" ? "map.toConfirm" : "feed.mini.fits")}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
