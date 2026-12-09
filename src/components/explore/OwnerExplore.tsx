import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { MapPin, SearchX, X } from "lucide-react";

import { ChipGroup } from "@/components/shared/Chip";
import EmptyState from "@/components/shared/EmptyState";
import NativeSelect from "@/components/shared/NativeSelect";
import { DateRangeField } from "@/components/shared/fields";
import { DemoNotice } from "@/components/shared/trust";
import SitterCard from "@/components/sitter/SitterCard";
import FoodOffering from "@/components/sitter/FoodOffering";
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
  splitByDistance,
  type SearchCriteria,
  type SearchResult,
} from "@/data/criteria";
import { publicSitters } from "@/data/repository";
import { CARE_TYPES, CARE_UNIT_KEY, SPECIES, type CareType, type PetCategory } from "@/data/types";
import { positionError, useDevicePoint, useDevicePosition } from "@/hooks/use-device-position";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDZD } from "@/utils/format";

import ExploreBar, { type ExploreDisplay } from "./ExploreBar";
import ExploreMap from "./ExploreMap";
import ExploreSheet from "./ExploreSheet";
import LocationSheet from "./LocationSheet";
import { bboxFromParam, bboxToParam, type Bbox } from "./map-support";
import { groupByZone, inArea, type MapZone } from "./zones";

const ANY = "any";

/**
 * THE OWNER'S EXPLORER (ETHALA 1.0 §5.1) — one engine for « Explorer les
 * pet-sitters » on Accueil and for the results of a need (`/search`).
 *
 * The address holds everything: the criteria (`criteria.ts`, the same
 * contract as before), `display=map` and a searched map `area`. So list and
 * map are two views of ONE result set, and Back, reload and a shared link
 * all land on the same thing.
 */
export default function OwnerExplore({
  baseParams = {},
  syncNeed = false,
  heading,
  startWithFilters = false,
}: {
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
  const area = useMemo(() => bboxFromParam(params.get("area")), [params]);
  const [searchPoint, setSearchPoint] = useState<LocationPoint | null>(null);
  const manualPoint = criteria.near || criteria.wilaya || criteria.commune ? null : searchPoint;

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
  const home = state.account?.wilayaId || state.account?.communeId ? { wilayaCode: state.account.wilayaId, communeCode: state.account.communeId } : null;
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
  const groups = useMemo(() => splitByDistance(results), [results]);
  const search = new URLSearchParams(criteriaToParams(criteria)).toString();

  const orderFrom = criteria.near && point ? "me" : manualPoint || criteria.commune || criteria.wilaya ? "zone" : home ? "home" : null;
  const priceOrder = criteria.sort === "price" && criteria.care !== null;
  const orderText =
    results.length < 2
      ? null
      : t(
          priceOrder
            ? orderFrom
              ? "explore.sortedBy.priceNear"
              : "explore.sortedBy.price"
            : orderFrom === "me"
              ? "explore.sortedBy.me"
              : orderFrom
                ? `explore.sortedBy.${orderFrom}`
                : "explore.sortedBy.alpha",
        );
  const countText = t("explore.count", { count: results.length });

  const placeLabel = manualPoint ? t("locationPicker.searchPoint") : criteria.near
    ? t("needFlow.location.nearby")
    : (placeName({ wilayaCode: criteria.wilaya, communeCode: criteria.commune }, lng) ?? t("explore.anyWilaya"));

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

  /* Some results are « à confirmer » because the breed or species was not
     given and the sitter takes only some (Nidz 1.7): said once, with the way
     to say it. */
  const someUnknown = criteria.species !== null && !criteria.kind && results.some((r) => r.compat.level === "unknown" && r.compat.reason === "kindNotGiven");

  /* ------------------------------------------------------------------ map */
  const [mapOpened, setMapOpened] = useState(display === "map");
  if (display === "map" && !mapOpened) setMapOpened(true);
  const [selected, setSelected] = useState<string | null>(null);
  const placed = useMemo(() => groupByZone(results, (r) => r.sitter), [results]);
  const zones: MapZone[] = useMemo(
    () =>
      [...placed.zones].map(([id, { items, location }]) => ({
        id,
        position: location.point,
        approximate: location.precision !== "precise",
        count: items.length,
        /* A price only where prices compare: one service chosen. */
        label: items.length === 1 && criteria.care ? formatDZD(items[0].rate.amount, lng) : null,
        art: null,
        name:
          items.length === 1
            ? t(location.precision === "precise" ? "map.preciseMarker" : "map.zoneOne", { name: items[0].sitter.publicName, zone: placeName(items[0].sitter, lng) })
            : t("map.zoneMany", { count: items.length, zone: wilayaName(wilayaOfPlace(items[0].sitter), lng) }),
      })),
    [placed, criteria.care, lng, t],
  );
  const selection = selected ? placed.zones.get(selected) : null;
  const selectedItems = selection?.items ?? [];
  const frameKey = new URLSearchParams(criteriaToParams({ ...criteria, sort: "default" })).toString();

  const card = (r: SearchResult) => (
    <SitterCard
      key={r.sitter.id}
      sitter={r.sitter}
      rate={r.rate}
      reasons={perResult.get(r.sitter.id) ?? []}
      askedSpecies={criteria.species}
      compat={r.compat}
      askedCare={criteria.care}
      search={search}
      layout="stack"
      showSpeciesEyebrow={!criteria.species}
    />
  );

  return (
    <div>
      {heading}
      <div className="sticky top-14 z-20 -mx-4 bg-background/95 px-4 pb-3 pt-2 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:top-[4.5rem] md:mx-0 md:px-0">
        <ExploreBar
          placeLabel={placeLabel}
          nearMe={criteria.near}
          onPlace={() => setPlaceOpen(true)}
          filterCount={filterCount(criteria)}
          onFilters={openFilters}
          display={display}
          onDisplay={(next) => {
            setSelected(null);
            write(criteria, { display: next });
            /* The map is a whole view: it starts at the top, under the bar. */
            if (next === "map") window.scrollTo({ top: 0 });
          }}
          countText={countText}
          /* On the map the order means nothing; what the markers are does. */
          orderText={display === "map" ? (placed.unplaced.length > 0 ? `${t("map.approxLine")} · ${t("map.unplacedShort", { count: placed.unplaced.length })}` : t("map.approxLine")) : orderText}
          areaActive={Boolean(area)}
          onClearArea={() => write(criteria, { area: null })}
        />
      </div>

      {display === "list" && (
        <div className="mt-2">
          {/* What every result has in common, said once — repeated on each
              card it would discriminate nothing (§5.2). */}
          {universal.length > 0 && results.length > 0 && (
            <p className="mb-3 flex max-w-[70ch] flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
              <span>{t("search.results.allOfThem")}</span>
              {universal.map((reason, i) => (
                <bdi key={i} className="rounded-full bg-card px-2.5 py-1 text-[0.8125rem] font-medium text-foreground shadow-pill">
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
                className="-my-3 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t(`search.results.kindHintAction.${classificationOf(criteria.species) ?? "breed"}`)}
              </button>
            </p>
          )}
          {/* Scoped to the fixtures: once the visitor's own profile is listed,
              a blanket « fictional » would call it invented. */}
          {results.some((r) => r.sitter.isDemoFixture) && <DemoNotice compact className="mb-4" title={t("search.demo.title")} body={t("search.demo.body")} />}
          {results.length === 0 ? (
            <EmptyState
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
          ) : (
            <>
              <ul role="list" className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {groups.near.map(card)}
              </ul>
              {groups.near.length === 0 && <p className="text-sm text-muted-foreground">{t("search.results.noneNear")}</p>}
              {groups.farther.length > 0 && (
                <section aria-labelledby="explore-farther" className="mt-8">
                  <h2 id="explore-farther" className="text-title font-semibold text-foreground">
                    {t("explore.fartherTitle")}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">{t("explore.fartherNote")}</p>
                  <ul role="list" className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {groups.farther.map(card)}
                  </ul>
                </section>
              )}
            </>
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
            label={t("map.label.owner")}
            onShowList={() => write(criteria, { display: "list" })}
            preview={
              selectedItems.length > 0 ? (
                <ZonePreview name={selectedItems.length === 1 ? placeName(selectedItems[0].sitter, lng) : wilayaName(wilayaOfPlace(selectedItems[0].sitter), lng)} precision={selection?.location.precision ?? "wilaya"} onClose={() => setSelected(null)}>
                  {selectedItems.map((r) => (
                    <SitterMini key={r.sitter.id} result={r} search={search} care={criteria.care} />
                  ))}
                </ZonePreview>
              ) : null
            }
          />
        </div>
      )}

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
          <legend id="f-species" className="mb-3 text-[0.9375rem] font-semibold text-foreground">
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
            <label htmlFor="f-kind" className="mb-3 block text-[0.9375rem] font-semibold text-foreground">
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
          <legend id="f-care" className="mb-3 text-[0.9375rem] font-semibold text-foreground">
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
          <legend className="mb-3 text-[0.9375rem] font-semibold text-foreground">{t("explore.price.title")}</legend>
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
            <legend id="f-sort" className="mb-3 text-[0.9375rem] font-semibold text-foreground">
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

/** The card laid over the map's foot for the selected zone: one result, or a
    row to swipe through when the zone holds several. */
export function ZonePreview({ name, precision, onClose, children }: { name: string | null; precision: "precise" | "area" | "commune" | "wilaya"; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    /* One panel holding the zone, its close button and its results — at a
       readable width on a wide map, so « Fermer » never drifts away from
       what it closes. */
    <div className="absolute inset-x-0 bottom-14 z-10 px-3 animate-fade-in">
      <div className="mx-auto w-full max-w-2xl rounded-3xl bg-card p-2 shadow-raised">
        <div className="flex items-center justify-between gap-2 ps-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] font-semibold text-foreground">
            <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0">
              <bdi className="block truncate">{name}</bdi>
              <span className="block font-normal text-muted-foreground">{t(`locationPicker.precision.${precision}`)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("map.closePreview")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-secondary active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <ul role="list" className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
          {children}
        </ul>
      </div>
    </div>
  );
}

function SitterMini({ result, search, care }: { result: SearchResult; search: string; care: CareType | null }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { sitter, rate, compat } = result;
  return (
    <li className="w-[min(20rem,86%)] shrink-0 snap-start">
      <Link
        to={{ pathname: `/sitters/${sitter.id}`, search }}
        className="surface-press flex h-full items-center gap-3 rounded-2xl bg-background p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {sitter.photoUrl ? (
          <img src={sitter.photoUrl} alt="" className="size-14 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xl font-semibold text-brand">
            {sitter.publicName.charAt(0)}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-semibold text-foreground">
            <bdi>{sitter.publicName}</bdi>
          </span>
          <FoodOffering sitter={sitter} className="my-1 px-2 text-xs" />
          <span className="mt-0.5 block text-sm text-foreground">
            {rate.isFrom && <span className="text-muted-foreground">{t("search.card.from")} </span>}
            <span className="font-semibold tabular-nums">{formatDZD(rate.amount, lng)}</span>{" "}
            <span className="text-muted-foreground">{t(CARE_UNIT_KEY[care ?? rate.careType])}</span>
          </span>
          <span className={cn("mt-0.5 block truncate text-xs", compat.level === "unknown" ? "font-semibold text-foreground" : "text-muted-foreground")}>
            {compat.level === "unknown" ? t("map.toConfirm") : sitter.isDemoFixture ? t("search.card.demoTag") : t("map.openProfile")}
          </span>
        </span>
      </Link>
    </li>
  );
}
