import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";

import { DogWalker } from "@/components/icons/ethala-icons";
import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import NativeSelect from "@/components/shared/NativeSelect";
import { DateRangeField } from "@/components/shared/fields";
import { SPECIES_ICON } from "@/components/shared/species";
import { useReasonLabel } from "@/components/sitter/use-reason-label";
import { Button } from "@/components/ui/button";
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
  type SearchCriteria,
  type SearchResult,
} from "@/data/criteria";
import { publicSitters } from "@/data/repository";
import { CARE_TYPES, CARE_UNIT_KEY, SPECIES, type CareType, type PetCategory } from "@/data/types";
import { useDevicePoint } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { useOwnPlace } from "@/hooks/use-own-place";
import { useViewState } from "@/lib/view-memory";
import { useDemo } from "@/state/demo/context";
import { formatDZD } from "@/utils/format";

import Explorer from "./Explorer";
import ExploreRow from "./ExploreRow";
import ExploreSheet from "./ExploreSheet";
import LocationSheet from "./LocationSheet";
import { usePlaceLabel } from "./explore-format";
import { bboxFromParam, bboxToParam, type Bbox } from "./map-support";
import type { ExploreDisplay } from "./ExploreBar";
import { inArea } from "./zones";

const ANY = "any";
type Item = SearchResult & { id: string };
const placed = (item: Item) => item.sitter;

/**
 * THE OWNER'S EXPLORER — what « Explorer les pet-sitters » on Accueil, the
 * results of a need (`/search`) and the animal's panel ask, in one place:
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
  embedded = false,
  startWithFilters = false,
}: {
  /** Whose map and memory this is (see `Explorer`). */
  context: string;
  embedded?: boolean;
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
  const results = useMemo<Item[]>(
    () => all.filter((r) => inArea(area, r.sitter)).map((r) => ({ ...r, id: r.sitter.id })),
    [all, area],
  );
  const { universal, perResult } = useMemo(() => partitionReasons(results), [results]);
  const reasonLabel = useReasonLabel();
  const search = new URLSearchParams(criteriaToParams(criteria)).toString();

  const placeLabel = manualPoint ? t("locationPicker.searchPoint") : criteria.near
    ? t("needFlow.location.nearby")
    : (placeName({ wilayaCode: criteria.wilaya, communeCode: criteria.commune }, lng) ?? t("explore.anyWilaya"));

  /* The order the results are in, said as what it is (never « best »), as in
     the pet-sitter's space. */
  const orderFrom = manualPoint || criteria.commune || criteria.wilaya || (needPoint && !criteria.near) ? "zone" : criteria.near && point ? "me" : home ? "home" : null;
  const byPrice = criteria.sort === "price" && criteria.care !== null;
  const orderText = results.length < 2 ? null
    : t(`explore.sortedBy.${byPrice ? (orderFrom ? "priceNear" : "price") : orderFrom ?? "alpha"}`);

  const placeOf = usePlaceLabel();
  const describe = useCallback(({ sitter }: Item) => {
    const place = placeOf(sitter);
    const precise = publicPoint(sitter)?.precision === "precise";
    return {
      name: sitter.publicName,
      place,
      label: t(precise ? "map.pinPrecise" : "map.pin", { name: sitter.publicName, place }),
      to: { pathname: `/sitters/${sitter.id}`, search },
    };
  }, [placeOf, search, t]);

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

  const before = results.length > 0 && (universal.length > 0 || someUnknown) && (
    <>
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
        icon={DogWalker}
        embedded={embedded}
        bar={{
          placeLabel,
          nearMe: criteria.near,
          onPlace: () => setPlaceOpen(true),
          filterCount: filterCount(criteria),
          onFilters: openFilters,
          countText: t("explore.count", { count: results.length }),
          orderText,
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
          <ExploreRow key={r.id} result={r} care={criteria.care} reasons={perResult.get(r.id) ?? []} search={search} {...card} />
        )}
        before={before}
        empty={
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
        }
      />

      <LocationSheet
        open={placeOpen}
        onOpenChange={setPlaceOpen}
        value={{ near: criteria.near, wilaya: criteria.wilaya, commune: criteria.commune, point: manualPoint }}
        onApply={(place, given) => {
          setSearchPoint(place.point ?? null);
          if (given) own.keep(given);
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
