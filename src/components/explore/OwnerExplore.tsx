import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Heart, SearchX } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-mobile";

import sitterPin from "@/assets/illustrations/sitter-pin.webp";
import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import NativeSelect from "@/components/shared/NativeSelect";
import DateRangeField from "@/components/shared/DateRangeField";
import { SPECIES_ICON } from "@/components/shared/species";
import { useReasonLabel } from "@/components/sitter/use-reason-label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { placeName } from "@/data/algeria";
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
  type MatchReason,
  type SearchCriteria,
  type SearchResult,
} from "@/data/criteria";
import { hasSession } from "@/data/navigation";
import { offeredServices } from "@/data/offer";
import { publicSitters } from "@/data/repository";
import { CARE_TYPES, CARE_UNIT_KEY, SPECIES, localized, type CareType, type PetCategory } from "@/data/types";
import { useDevicePoint } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { useOwnPlace } from "@/hooks/use-own-place";
import { arriving } from "@/lib/seen-images";
import { useViewState } from "@/lib/view-memory";
import { sameItems, useDemo, useDemoSelector } from "@/state/demo/context";
import type { DemoState } from "@/state/demo/reducer";
import { formatDateRange } from "@/utils/dates";
import { formatDZD } from "@/utils/format";

import Explorer from "./Explorer";
import ExploreRow from "./ExploreRow";
import ExploreSheet from "./ExploreSheet";
import { FilterSection, PlaceSection } from "./FilterPanel";
import { givenPlace, samePlace, useSections, type Place } from "./place-draft";
import { usePlaceLabel, useWhere } from "./explore-format";
import { bboxFromParam, bboxToParam, type Bbox } from "./map-support";
import type { ExploreDisplay } from "./ExploreBar";
import { inArea } from "./zones";

function SitterPin() {
  return <img {...arriving(sitterPin)} className="sitter-pin" src={sitterPin} alt="" draggable={false} />;
}

const ANY = "any";
const NO_IDS: string[] = [];
type Item = SearchResult & { id: string };
const placed = (item: Item) => item.sitter;
const NO_REASONS: MatchReason[] = [];

/**
 * THE OWNER'S EXPLORER — what « Explorer les pet-sitters » on Accueil, the
 * results of a need (`/search`) ask, in one place:
 * which sitters, in which order. Everything on screen is `Explorer`, shared
 * with the sitter's feed.
 *
 * The address holds the criteria (`criteria.ts`), `display=map` and a
 * searched map `area`, so list and map are two views of ONE result set and
 * Back, reload and a shared link land on the same thing.
 */
export default function OwnerExplore({
  context,
  baseParams = {},
  syncNeed = false,
  heading,
  startWithFilters = false,
}: {
  /** Whose map and memory this is (see `Explorer`). */
  context: string;
  /** Parameters kept beside the criteria (Accueil's `view=explore`). */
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

  const criteria = useMemo(() => parseCriteria(new URLSearchParams(paramKey)), [paramKey]);
  const display: ExploreDisplay = params.get("display") === "map" ? "map" : "list";
  const area = useMemo(() => bboxFromParam(new URLSearchParams(paramKey).get("area")), [paramKey]);
  /* A point chosen on the map orders this visit's results and goes nowhere
     else: what the settings keep is the area around it (`useOwnPlace`). */
  const [searchPoint, setSearchPoint] = useViewState<LocationPoint | null>(`${context}:point`, null);
  const manualPoint = criteria.near || criteria.wilaya || criteria.commune ? null : searchPoint;
  const own = useOwnPlace();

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
  const ownPoint = own.me?.point;
  /* After a reload the device point is gone; the area kept from it is not. */
  const point = useMemo(() => (device ? ([device.lat, device.lng] as const) : ownPoint ?? null), [device, ownPoint]);
  const home = state.account?.wilayaId || state.account?.communeId
    ? { wilayaCode: state.account.wilayaId, communeCode: state.account.communeId }
    : state.need.wilayaCode || state.need.communeCode
      ? { wilayaCode: state.need.wilayaCode, communeCode: state.need.communeCode }
      : null;
  /* The same list for as long as it holds the same pet-sitters: a heart, a
     message, anything saved leaves the cards, their stack and the pins alone. */
  const pool = useDemoSelector(useCallback((s: DemoState) => publicSitters(s, { excludeOwn: !syncNeed }), [syncNeed]), sameItems);
  /* « Mes favoris seulement »: a heart taken back leaves its card where it
     is, so a slip of the finger is one tap to undo; it is gone the next time
     the list is asked for. */
  const hearts = hasSession(state) ? state.favoriteSitters : NO_IDS;
  const asSaved = useRef(new Set<string>());
  if (!criteria.saved) asSaved.current = new Set();
  else hearts.forEach((id) => asSaved.current.add(id));
  const savedOnes = (c: SearchCriteria) => (c.saved ? hearts : NO_IDS);
  /* One search, for what the page shows and for what the panel's draft would
     show (« Afficher n résultats »). */
  const search = (c: SearchCriteria, chosen: LocationPoint | null, a: Bbox | null) => {
    const mp = c.near || c.wilaya || c.commune ? null : chosen;
    const nl = syncNeed && c.wilaya === state.need.wilayaCode && c.commune === state.need.communeCode ? state.need.publicLocation : null;
    const np = nl && nl.mode !== "administrative" ? publicPoint({ publicLocation: nl })?.point ?? null : null;
    const from = c.saved ? pool.filter((s) => hearts.includes(s.id) || asSaved.current.has(s.id)) : pool;
    const found = matchSitters(from, mp || (np && !c.near) ? {
      ...c, near: true, wilaya: mp ? pointWilaya(mp) : c.wilaya,
    } : c, home, lng, mp ?? (c.near ? point : np));
    return { results: found.filter((r) => inArea(a, r.sitter)), needPoint: np };
  };
  const { results: matched, needPoint } = useMemo(
    () => search(criteria, manualPoint, area),
    [pool, criteria, home?.wilayaCode, home?.communeCode, lng, point, manualPoint, area, state.need, savedOnes(criteria)], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const results = useMemo<Item[]>(() => matched.map((r) => ({ ...r, id: r.sitter.id })), [matched]);
  const { universal, perResult } = useMemo(() => partitionReasons(results), [results]);
  const reasonLabel = useReasonLabel();
  const query = new URLSearchParams(criteriaToParams(criteria)).toString();

  /* The place, said only when one is chosen: the default is all of Algeria. */
  const placeText = (c: SearchCriteria, chosen: LocationPoint | null, a: Bbox | null) => a ? t("explore.area.chip")
    : chosen && !c.near && !c.wilaya && !c.commune ? t("locationPicker.searchPoint")
    : c.near ? t("needFlow.location.nearby")
    : placeName({ wilayaCode: c.wilaya, communeCode: c.commune }, lng);
  const placed_ = (c: SearchCriteria, chosen: LocationPoint | null, a: Bbox | null) =>
    Boolean(a || c.near || c.wilaya || c.commune || (chosen && !c.near && !c.wilaya && !c.commune));
  const activeCount = (c: SearchCriteria, chosen: LocationPoint | null, a: Bbox | null) => filterCount(c) + (placed_(c, chosen, a) ? 1 : 0);

  /* The order the results are in, said as what it is (never « best »), as in
     the pet-sitter's space. */
  /* « Near me » first: it keeps its wilaya, which is not an area chosen. */
  const orderFrom = criteria.near && point ? "me" : manualPoint || criteria.commune || criteria.wilaya || (needPoint && !criteria.near) ? "zone" : home ? "home" : null;
  const byPrice = criteria.sort === "price" && criteria.care !== null;
  const order = results.length < 2 ? null : byPrice ? (orderFrom ? "priceNear" : "price") : orderFrom ?? "alpha";

  const placeOf = usePlaceLabel();
  const where = useWhere("explore");
  /* The place the order starts from, when one was chosen. */
  const asked = {
    wilaya: area || criteria.near ? null : criteria.wilaya,
    commune: area || criteria.near ? null : criteria.commune,
    point: area ? null : criteria.near ? point : manualPoint,
  };
  const describe = useCallback(({ sitter }: Item) => {
    const place = placeOf(sitter);
    const precise = publicPoint(sitter)?.precision === "precise";
    return {
      name: sitter.publicName,
      place,
      label: t(precise ? "map.pinPrecise" : "map.pin", { name: sitter.publicName, place }),
      to: { pathname: `/sitters/${sitter.id}`, search: query },
    };
  }, [placeOf, query, t]);

  /* Some results are « à confirmer » because the breed or species was not
     given and the sitter takes only some (Nidz 1.7): said once, with the way
     to say it. */
  const someUnknown = criteria.species !== null && !criteria.kind && results.some((r) => r.compat.level === "unknown" && r.compat.reason === "kindNotGiven");

  /* ---------------------------------------------------------------- panel */
  /* ONE draft for the place and every criterion: the page changes only when
     it is validated; dismissing the panel drops it. */
  type Draft = { criteria: SearchCriteria; point: LocationPoint | null; area: Bbox | null };
  const current = (): Draft => ({ criteria, point: manualPoint, area });
  const [filtersOpen, setFiltersOpen] = useState(startWithFilters);
  const [draft, setDraft] = useState<Draft>(current);
  const [focus, setFocus] = useState<string | null>(null);
  const sections = useSections(filtersOpen, focus);
  const openFilters = (section: string | null = null) => {
    setDraft(current());
    setFocus(section);
    setFiltersOpen(true);
  };
  const dc = draft.criteria;
  const edit = (patch: Partial<SearchCriteria>) => setDraft((d) => ({ ...d, criteria: normalizeCriteria({ ...d.criteria, ...patch }) }));
  const draftPlace: Place = { near: dc.near, wilaya: dc.wilaya, commune: dc.commune, point: dc.near || dc.wilaya || dc.commune ? null : draft.point };
  const draftCount = useMemo(
    () => (filtersOpen ? search(dc, draftPlace.point ?? null, draft.area).results.length : 0),
    [filtersOpen, draft, pool, point, lng, state.need, savedOnes(dc)], // eslint-disable-line react-hooks/exhaustive-deps
  );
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
    write(dc, { area: moved ? null : draft.area, preservePublicationPlace: Boolean(draftPlace.point) });
    setFiltersOpen(false);
  };
  const budgetLabel = (price: number, care: CareType | null) =>
    `${formatDZD(price, lng)} ${care ? t(CARE_UNIT_KEY[care]) : t("search.filters.perService")}`;
  const kindName = dc.species && dc.species !== "other" && dc.kind ? kindsOf(dc.species).find((k) => k.id === dc.kind)?.name[lng] : null;
  const priceSummary = dc.minPrice !== null && dc.maxPrice !== null
    ? t("explore.price.range", { min: formatDZD(dc.minPrice, lng), max: formatDZD(dc.maxPrice, lng) })
    : dc.minPrice !== null ? t("explore.price.from", { min: formatDZD(dc.minPrice, lng) })
    : dc.maxPrice !== null ? t("explore.price.upTo", { max: formatDZD(dc.maxPrice, lng) })
    : t("search.filters.anyPrice");

  const showShared = useMediaQuery("(min-width: 768px)") && universal.length > 0;
  const before = results.length > 0 && (showShared || someUnknown) && (
    <>
      {/* What every result has in common, said once — repeated on each
          row it would discriminate nothing (§5.2). */}
      {showShared && (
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
            onClick={() => openFilters("animal")}
            className="-my-3 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {t(`search.results.kindHintAction.${classificationOf(criteria.species) ?? "breed"}`)}
          </button>
        </p>
      )}
    </>
  );

  return (
    <div>
      {heading}
      <Explorer
        context={context}
        viewKey={new URLSearchParams({ ...criteriaToParams(criteria), ...(area ? { area: bboxToParam(area) } : {}) }).toString()}
        items={results}
        placed={placed}
        describe={describe}
        /* One pill per service, then the lines of the headline. */
        weigh={({ sitter }) => offeredServices(sitter).length * 1000 + localized(sitter.headline, lng).length}
        icon={SitterPin}
        bar={{
          ...where(results, asked, { label: placeText(criteria, manualPoint, area), byPrice }),
          total: t("explore.count", { count: results.length }),
          order,
          filterCount: activeCount(criteria, manualPoint, area),
          onFilters: () => (filtersOpen ? setFiltersOpen(false) : openFilters()),
        }}
        display={display}
        area={area}
        onView={(view) => write(criteria, view)}
        frameKey={new URLSearchParams(criteriaToParams({ ...criteria, sort: "default" })).toString()}
        own={own}
        mapLabel={t("map.label.owner")}
        openLabel={t("map.openProfile")}
        groupLabel={(count, places) => t("map.group", { who: t("explore.count", { count }), places })}
        renderCard={(r, card) => (
          <ExploreRow key={r.id} result={r} care={criteria.care} reasons={perResult.get(r.id) ?? NO_REASONS} search={query} {...card} />
        )}
        before={before}
        empty={
          <EmptyState
            page
            icon={SearchX}
            title={t("search.results.emptyTitle")}
            body={t(area ? "explore.emptyArea" : "explore.emptyBody")}
            action={
              /* The one way out of what empties the list; « Filtres » is above. */
              area ? (
                <Button type="button" onClick={() => write(criteria, { area: null })}>
                  {t("explore.area.clear")}
                </Button>
              ) : activeCount(criteria, manualPoint, area) > 0 ? (
                <Button type="button" onClick={() => { setSearchPoint(null); write(EMPTY_CRITERIA, { area: null }); }}>
                  {t("search.filters.clear")}
                </Button>
              ) : (
                <Button type="button" onClick={() => openFilters()}>
                  {t("explore.filters.edit")}
                </Button>
              )
            }
          />
        }
      />

      <ExploreSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title={t("explore.filters.panelTitle")}
        description={t("explore.filters.description")}
        onApply={apply}
        onReset={() => setDraft({ criteria: EMPTY_CRITERIA, point: null, area: null })}
        resetDisabled={activeCount(dc, draftPlace.point ?? null, draft.area) === 0 && dc.sort === "default"}
        applyDisabled={!canApply}
        applyLabel={t("explore.filters.show", { count: draftCount })}
      >
        <PlaceSection
          open={filtersOpen}
          value={draftPlace}
          onChange={(place) => setDraft((d) => ({
            criteria: normalizeCriteria({ ...d.criteria, near: place.near, wilaya: place.wilaya, commune: place.commune }),
            point: place.point ?? null,
            area: null,
          }))}
          summary={placeText(dc, draftPlace.point ?? null, draft.area) ?? t("explore.anyWilaya")}
          area={Boolean(draft.area)}
          onClearArea={() => setDraft((d) => ({ ...d, area: null }))}
          screenMap={{
            leave: () => {
              setFiltersOpen(false);
              if (display !== "map") write(criteria, { display: "map" });
            },
            back: () => setFiltersOpen(true),
          }}
          anyWilayaLabel={t("search.brief.anyZone")}
        />

        <div>
          {(hearts.length > 0 || dc.saved) && (
            <label className="flex min-h-14 cursor-pointer items-center gap-3 border-t border-border/70 py-2">
              <Heart className="size-5 shrink-0 fill-favorite text-favorite" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-ui font-semibold text-foreground">{t("favorites.only")}</span>
              <Switch checked={dc.saved} onCheckedChange={(saved) => edit({ saved })} />
            </label>
          )}
          <FilterSection
            title={t("explore.animal")}
            summary={dc.species ? [dc.species === "other" ? t("catalogue.other") : t(`species.${dc.species}`), kindName].filter(Boolean).join(" · ") : t("explore.anyAnimal")}
            active={dc.species !== null}
            onClear={() => edit({ species: null, kind: null })}
            open={sections.isOpen("animal")}
            onToggle={() => sections.toggle("animal")}
          >
            {(labelId) => (
              <div className="space-y-5">
                <ChipGroup
                  labelledBy={labelId}
                  value={dc.species ?? ANY}
                  onChange={(v) => edit({ species: v === ANY ? null : (v as PetCategory), kind: null })}
                  options={[
                    { value: ANY, label: t("explore.anyAnimal") },
                    ...SPECIES.map((sp) => ({ value: sp, label: t(`species.${sp}`) })),
                    ...(criteria.species === "other" ? [{ value: "other", label: t("catalogue.other"), icon: SPECIES_ICON.other }] : []),
                  ]}
                />
                {dc.species && dc.species !== "other" && classificationOf(dc.species) && (
                  <div>
                    <label htmlFor="f-kind" className="mb-2 block text-sm font-semibold text-foreground">
                      {t(`catalogue.label.${classificationOf(dc.species)}`)}
                    </label>
                    <NativeSelect id="f-kind" value={dc.kind ?? ""} onChange={(e) => edit({ kind: e.target.value || null })}>
                      <option value="">{t(`search.filters.anyKind.${classificationOf(dc.species)}`)}</option>
                      {kindsOf(dc.species).map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.name[lng]}
                        </option>
                      ))}
                    </NativeSelect>
                  </div>
                )}
              </div>
            )}
          </FilterSection>

          <FilterSection
            title={t("explore.care")}
            summary={dc.care ? t(`care.${dc.care}`) : t("explore.anyCare")}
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
                options={[
                  { value: ANY, label: t("explore.anyCare") },
                  ...CARE_TYPES.filter((c) => servicesFor(dc.species).includes(c)).map((c) => ({ value: c, label: t(`care.${c}`) })),
                ]}
              />
            )}
          </FilterSection>

          <FilterSection
            title={t("explore.price.title")}
            summary={priceSummary}
            active={dc.minPrice !== null || dc.maxPrice !== null}
            onClear={() => edit({ minPrice: null, maxPrice: null })}
            open={sections.isOpen("price")}
            onToggle={() => sections.toggle("price")}
          >
            {() => (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {(["minPrice", "maxPrice"] as const).map((key) => (
                    <div key={key}>
                      <label htmlFor={`f-${key}`} className="mb-1.5 block text-sm text-muted-foreground">
                        {t(`explore.price.${key}`)}
                      </label>
                      <NativeSelect
                        id={`f-${key}`}
                        value={dc[key] === null ? "" : String(dc[key])}
                        onChange={(e) => edit({ [key]: e.target.value ? Number(e.target.value) : null })}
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
                  {dc.care ? t("explore.price.unit", { unit: t(CARE_UNIT_KEY[dc.care]) }) : t("explore.price.noService")}
                </p>
                {dc.maxPrice !== null && <span className="sr-only">{budgetLabel(dc.maxPrice, dc.care)}</span>}
              </>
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
                singleDay={dc.care === "walk"}
                value={dc.dates}
                onChange={(dates) => edit({ dates })}
                singleLabel={t("need.care.dateLabel")}
                startLabel={t("need.care.startLabel")}
                endLabel={t("need.care.endLabel")}
                help={t("search.filters.datesHelp")}
              />
            )}
          </FilterSection>

          {dc.care && (
            <FilterSection
              title={t("search.sort.label")}
              summary={t(dc.sort === "price" ? "search.sort.price" : "search.sort.default")}
              active={dc.sort === "price"}
              onClear={() => edit({ sort: "default" })}
              open={sections.isOpen("sort")}
              onToggle={() => sections.toggle("sort")}
            >
              {(labelId) => (
                <ChipGroup
                  labelledBy={labelId}
                  value={dc.sort}
                  onChange={(v) => edit({ sort: v === "price" ? "price" : "default" })}
                  options={[
                    { value: "default", label: t("search.sort.default") },
                    { value: "price", label: t("search.sort.price") },
                  ]}
                />
              )}
            </FilterSection>
          )}
        </div>
      </ExploreSheet>
    </div>
  );
}
