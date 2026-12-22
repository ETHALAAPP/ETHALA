import { PawOutline } from "@/components/icons/ethala-icons";
import { useCallback, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Megaphone } from "lucide-react";

import type { ExploreDisplay } from "@/components/explore/ExploreBar";
import { usePlaceLabel } from "@/components/explore/explore-format";
import Explorer from "@/components/explore/Explorer";
import ExploreSheet from "@/components/explore/ExploreSheet";
import LocationSheet from "@/components/explore/LocationSheet";
import { bboxFromParam, bboxToParam, type Bbox } from "@/components/explore/map-support";
import { inArea } from "@/components/explore/zones";
import { pointWilaya, publicPoint, type LocationPoint } from "@/data/location";
import { ANIMAL_ART } from "@/components/illustrations/animal-art";
import { categoryText } from "@/components/request/pet-facts";
import PostSnapCard from "@/components/posts/PostSnapCard";
import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import { SPECIES_ICON } from "@/components/shared/species";
import { DateRangeField } from "@/components/shared/fields";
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
import { useDemo } from "@/state/demo/context";
import { formatDateRange, toISODate, today } from "@/utils/dates";

const ANY = "any";

/** What the Filters badge counts: the sheet's filters, and « Toutes les
    demandes » when it replaces the default « Pour vous ». */
const filtersSet = (c: FeedCriteria) => feedFilterCount(c) + (c.tab === "all" ? 1 : 0);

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

  /* Ordered from the device (asked this visit), a zone chosen, or the
     profile's own zone. */
  const origin = useMemo(() => {
    if (manualPoint) return { wilayaCode: pointWilaya(manualPoint), communeCode: null, point: manualPoint };
    if (criteria.near && point) return { wilayaCode: pointWilaya(point), communeCode: null, point };
    if (criteria.wilaya || criteria.commune) return { wilayaCode: criteria.wilaya, communeCode: criteria.commune, publicLocation: { mode: "administrative" as const } };
    return profile ? { wilayaCode: profile.wilayaCode || null, communeCode: profile.communeCode || null, publicLocation: profile.publicLocation } : null;
  }, [criteria.near, criteria.wilaya, criteria.commune, point, profile, manualPoint]);

  const { entries, counts } = useMemo(
    () => (profile ? feedEntries(feedPosts(state), profile, manualPoint ? usableDistance({ ...criteria, near: true }, null) : criteria, origin, toISODate(today())) : { entries: [], counts: { forYou: 0, all: 0 } }),
    [state, profile, criteria, origin, manualPoint],
  );
  const shown = useMemo<Item[]>(
    () => entries.filter((e) => inArea(area, e.post)).map((e) => ({ ...e, id: e.post.id })),
    [entries, area],
  );
  /* The predefined illustration, even when the owner added a photograph:
     that one belongs to the card. */
  const placeOf = usePlaceLabel();
  const describe = useCallback(({ post }: Item) => {
    const place = placeOf(post);
    const who = `${post.pet.name} (${categoryText(post.pet, t)}), ${t(`care.${post.careType}`)}, ${formatDateRange(post.dates, lng)}`;
    return {
      name: post.pet.name,
      place,
      label: t(publicPoint(post)?.precision === "precise" ? "map.pinPrecise" : "map.pin", { name: who, place }),
      art: ANIMAL_ART[post.pet.species].small,
      to: postPath("sitter", post.id),
    };
  }, [placeOf, lng, t]);

  /* --------------------------------------------------------------- sheets */
  const [placeOpen, setPlaceOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draft, setDraft] = useState<FeedCriteria>(criteria);

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!state.sitter || !profile) return <Navigate to="/sitter/start" replace />;

  const listed = visibility === "listed";
  const undeclared = profile.acceptedSpecies.length === 0;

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
          <ArrowRight className="rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );

  return (
    <div className="container pb-10 md:pb-16 [--explore-top:var(--header-height)]">
      <Helmet>
        <title>
          {t("common.appName")} — {t("feed.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <h1 className="sr-only">{t("feed.title")}</h1>
      {/* From 1024px the cards and the map share the container's width. */}
      <div className="mx-auto max-w-[1080px] lg:max-w-none">
        <Explorer
          context="feed"
          viewKey={new URLSearchParams({ ...feedToParams(criteria), ...(area ? { area: bboxToParam(area) } : {}) }).toString()}
          items={shown}
          placed={placed}
          describe={describe}
          icon={PawOutline}
          bar={{
            placeLabel,
            nearMe: criteria.near,
            onPlace: () => setPlaceOpen(true),
            filterCount: filtersSet(criteria),
            onFilters: openFilters,
            countText: t("feed.count", { count: shown.length }),
            orderText,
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

      <LocationSheet
        open={placeOpen}
        onOpenChange={setPlaceOpen}
        value={{ near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune, point: manualPoint }}
        anyWilayaLabel={profilePlace ? t("feed.place.profile", { place: profilePlace }) : undefined}
        onApply={(place, given) => {
          setSearchPoint(place.point ?? null);
          if (given) own.keep(given);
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
