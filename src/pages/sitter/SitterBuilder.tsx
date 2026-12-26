import { Xmark } from "@/components/icons/symbols";
import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import { AnimalGridMulti } from "@/components/shared/AnimalCategories";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { servicesForAccepted } from "@/data/animal-catalogue";
import { getKind } from "@/data/animal-kinds";
import { acceptanceComplete, normalizeAcceptance, restrictionsFor } from "@/data/compatibility";
import { asksAntiparasitic, vaccinationConcerns } from "@/data/health";
import { restoreResidents } from "@/state/demo/reducer";
import { Chip, ChipGroup } from "@/components/shared/Chip";
import ResidentAnimalsField from "@/components/sitter/ResidentAnimalsField";
import DeclaredField from "@/components/shared/DeclaredField";
import { Checkbox } from "@/components/ui/checkbox";
import { DECLARED_OPTIONS, type Declared } from "@/data/pets";
import FlowScreen from "@/components/shared/FlowScreen";
import { useGuidedProgress, useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import OptionGroup from "@/components/shared/OptionGroup";
import DateRangeField from "@/components/shared/DateRangeField";
import { FieldShell } from "@/components/shared/fields";
import PhotoField from "@/components/shared/PhotoField";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CARE_TYPES,
  CARE_UNIT_KEY,
  RESTRICTIONS,
  SANITARY_RULES,
  SITUATIONS,
  SPECIES,
  asLocalized,
  localized,
  type CareType,
  type DateRange,
  type HousingType,
  type KindAcceptance,
  type OutdoorSpace,
  type ResidentAnimals,
  type Restriction,
  type SanitaryRequirements,
  type SitterProfile,
  type Species,
} from "@/data/types";
import { answersKeyedBy, dateRangeOrNull, dateRanges, listOf, oneOf, stringsKeyedBy } from "@/hooks/draft-validators";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useSave, type SaveController } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { patchProfile, watchProfile } from "@/state/demo/profile-commit";
import { formatDateRange } from "@/utils/dates";
import { formatDZD, formatList } from "@/utils/format";
import { BIO_MAX, HEADLINE_MAX } from "@/data/admission";
import { DURATION_LIMITS, RATE_LIMITS, needsDuration, parseRate, type DurationService } from "@/data/rates";
import { CARE_ICON, HOUSING_ICON, OUTDOOR_ICON } from "@/components/icons/domain-icons";

/* ---------------------------------------------------------------------------
   Profile SECTIONS.

   Audit 1.1 made these six steps of a wizard, each one blocking the next.
   §51 replaced that with a dashboard: every section is reachable in any order,
   saves on its own, and returns to the list. There is no progress bar and no
   step number, because there is no fixed sequence left to number — the
   dashboard shows what has been answered.

   Grouping is unchanged and still deliberate: photo and self-description are
   one question about the person, services and prices depend on each other,
   housing and how the animals are kept describe one environment. §4.5 warns
   against splitting a task into ten artificial screens as loudly as it warns
   against one endless form.

   Everything collected here is a declaration. Nothing in these sections can
   produce a verification, a rating, a review or a real availability calendar,
   and none of them pretends otherwise.
   ------------------------------------------------------------------------ */

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Where every section returns to. §51 replaced the wizard with a dashboard,
    so there is no "next step" to chain to any more. */
const DASHBOARD = "/sitter/profile";

function BuilderStep({
  ready = true,
  title,
  intro,
  onSubmit,
  save,
  error,
  children,
  footNote,
}: {
  ready?: boolean;
  title: string;
  intro?: string;
  /** Returns false to stay on the step. Each step focuses its own offending
      control before returning — the action bar is pinned to the bottom, so an
      error rendered above the fold is invisible on a phone. Returns false too
      when the save itself did not happen (Audit 1.3.1 A-02): the step stays,
      with what was typed, and `SaveFeedback` says why. `force` is the
      visitor's explicit choice to overwrite another tab's change. */
  onSubmit: (options: { force: boolean }) => unknown;
  save: SaveController;
  error?: string;
  children: ReactNode;
  footNote?: ReactNode;
}) {
  const { t } = useTranslation();
  const returnToDashboard = useReturnToDashboard();
  const progress = useGuidedProgress();
  const { state } = useDemo();
  const formId = "builder-section";

  /* Entering mid-way, by deep link or a stale tab, means there is no profile
     to write into. */
  if (!state.sitter) return <Navigate to="/sitter/start" replace />;

  const run = (force = false) => {
    const saved = onSubmit({ force });
    if (saved) returnToDashboard(saved);
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {title}
        </title>
      </Helmet>
      <FlowScreen
        backTo={DASHBOARD}
        title={title}
        intro={intro}
        progress={progress}
        headerExtra={<DraftNotice save={save} />}
        action={
          <Button type="submit" form={formId} size="lg" data-ready={progress ? ready : undefined}>
            {progress ? t("admission.saveContinue") : t("sitterSections.save")}
          </Button>
        }
        footNote={footNote}
      >
        <form
          id={formId}
          noValidate
          className="space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          {children}
          <FeedbackReveal>
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
          </FeedbackReveal>
          <SaveFeedback save={save} onRetry={() => run()} onKeepMine={() => run(true)} />
        </form>
      </FlowScreen>
    </>
  );
}

function useProfile(): SitterProfile | null {
  return useDemo().state.sitter?.profile ?? null;
}

/* ------------------------------------------------------------------ 1. you */

export function StepAbout() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const profile = useProfile();
  const scope = "sitter-about";
  const save = useSave({
    scope,
    watch: (s) => {
      const p = s.sitter?.profile;
      return p && { headline: p.headline, about: p.about };
    },
  });

  /* The public photo: required to ACTIVATE the profile (ETHALA 1.3 — it no
     longer blocks the application). A small data URL made on the device
     (`utils/photo.ts`), which survives a reload once saved — an object URL
     was dropped by the store and silently reopened the requirement. An
     unsaved choice stays out of the draft. */
  const [photoUrl, setPhotoUrl] = useDraftField<string | undefined>(scope, "photoUrl", () => profile?.photoUrl, {
    transient: true,
  });
  const [headline, setHeadline] = useDraftField(scope, "headline", () => (profile ? localized(profile.headline, lng) : ""));
  const [about, setAbout] = useDraftField(scope, "about", () => (profile ? localized(profile.about, lng) : ""));
  const [error, setError] = useState<string>();
  const headlineRef = useRef<HTMLInputElement>(null);

  return (
    <BuilderStep
      ready={!!headline.trim() && headline.trim().length <= HEADLINE_MAX && about.trim().length <= BIO_MAX}
      title={t("sitterFlow.about.title")}
      intro={t("sitterFlow.about.intro")}
      error={error}
      save={save}
      onSubmit={({ force }) => {
        if (!headline.trim()) {
          setError(t("sitterFlow.about.headlineRequired"));
          headlineRef.current?.focus();
          return false;
        }
        /* ETHALA 1.2: the limits are checked here AND at submission, so a
           longer text saved before 1.2 is asked to be shortened — never cut. */
        if (headline.trim().length > HEADLINE_MAX) {
          setError(t("admission.errors.headlineTooLong", { max: HEADLINE_MAX }));
          headlineRef.current?.focus();
          return false;
        }
        if (about.trim().length > BIO_MAX) {
          setError(t("admission.errors.bioTooLong", { max: BIO_MAX }));
          return false;
        }
        return save.save(
          patchProfile(() => ({
            photoUrl,
            /* One typed string in every locale slot: this is the sitter's own
               words, and ETHALA does not translate what people write. */
            headline: asLocalized(headline.trim()),
            about: asLocalized(about.trim()),
          })),
          { force },
        );
      }}
    >
      <div className="space-y-2">
        <PhotoField
          label={t("sitterFlow.about.photoLabel")}
          value={photoUrl ?? null}
          onChange={(url) => setPhotoUrl(url ?? undefined)}
          shape="circle"
          required
          placeholder={
            <span className="flex size-full items-center justify-center bg-primary-soft text-h1 font-semibold text-foreground">
              {(profile?.publicName.trim().charAt(0) || "·").toUpperCase()}
            </span>
          }
        />
        {/* Required to activate the profile, and distinct from the identity
            materials — this one is public once the profile is active. */}
        <p className="text-sm text-muted-foreground">{t("admission.presentation.photoHelp")}</p>
      </div>

      <FieldShell
        label={t("sitterFlow.about.headlineLabel")}
        /* Too long is said at the character that makes it so. */
        error={headline.trim().length > HEADLINE_MAX ? t("admission.errors.headlineTooLong", { max: HEADLINE_MAX }) : error}
      >
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            ref={headlineRef}
            value={headline}
            maxLength={HEADLINE_MAX + 40}
            placeholder={t("sitterFlow.about.headlinePlaceholder")}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onChange={(e) => {
              setHeadline(e.target.value);
              setError(undefined);
            }}
          />
        )}
      </FieldShell>

      <p className="-mt-6 text-sm tabular-nums text-muted-foreground" aria-live="polite">
        {t("admission.presentation.counter", { n: headline.trim().length, max: HEADLINE_MAX })}
      </p>

      <FieldShell
        label={t("sitterFlow.about.aboutLabel")}
        info={t("sitterFlow.about.aboutHelp")}
        error={about.trim().length > BIO_MAX ? t("admission.errors.bioTooLong", { max: BIO_MAX }) : undefined}
      >
        {({ id, describedBy, invalid }) => (
          <Textarea
            id={id}
            aria-invalid={invalid || undefined}
            rows={5}
            value={about}
            aria-describedby={describedBy}
            onChange={(e) => {
              setAbout(e.target.value);
              setError(undefined);
            }}
          />
        )}
      </FieldShell>
      <p className="-mt-6 text-sm tabular-nums text-muted-foreground">
        {t("admission.presentation.counterOptional", { n: about.trim().length, max: BIO_MAX })}
      </p>

      {/* The professional declaration moved to its own section at Audit 1.2.
          It was a free-text box here, which made "veterinarian" one of forty
          spellings and put a qualification claim in the middle of a paragraph
          about oneself. §40 wants it structured, and §68 wants it visibly
          separate from any verification. */}
    </BuilderStep>
  );
}

/* -------------------------------------------------------- 2. services */

export function StepServices() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const profile = useProfile();
  const scope = "sitter-services";
  const save = useSave({ scope, watch: watchProfile(["services", "rates", "serviceDurations", "foodProvided"]) });
  const [food, setFood] = useDraftField<"yes" | "no" | null>(scope, "foodProvided", () =>
    typeof profile?.foodProvided === "boolean" ? (profile.foodProvided ? "yes" : "no") : null,
  { validate: oneOf(["yes", "no"] as const) });

  const [services, setServices] = useDraftField<CareType[]>(scope, "services", () => profile?.services ?? [], {
    validate: listOf(CARE_TYPES),
  });
  const [rates, setRates] = useDraftField<Partial<Record<CareType, string>>>(
    scope,
    "rates",
    () =>
      Object.fromEntries(
        (Object.entries(profile?.rates ?? {}) as [CareType, number][]).map(([k, v]) => [k, String(v)]),
      ),
    { validate: stringsKeyedBy(CARE_TYPES) },
  );
  /* A reference duration, in minutes, for the services sold per walk or per
     visit (ETHALA 1.2) — one number the sitter states, never a package. */
  const [durations, setDurations] = useDraftField<Partial<Record<CareType, string>>>(
    scope,
    "durations",
    () =>
      Object.fromEntries(
        (Object.entries(profile?.serviceDurations ?? {}) as [CareType, number][]).map(([k, v]) => [k, String(v)]),
      ),
    { validate: stringsKeyedBy(CARE_TYPES) },
  );
  const [error, setError] = useState<string>();
  const servicesRef = useRef<HTMLFieldSetElement>(null);
  const foodRef = useRef<HTMLDivElement>(null);
  const rateRefs = useRef<Partial<Record<CareType, HTMLInputElement | null>>>({});
  const durationRefs = useRef<Partial<Record<CareType, HTMLInputElement | null>>>({});
  const money = (n: number) => formatDZD(n, lng);

  return (
    <BuilderStep
      ready={services.length > 0 && food !== null && services.every(s => !("issue" in parseRate(s, rates[s] ?? ""))) &&
        services.filter(needsDuration).every(s => {
          const n = Number(durations[s]);
          return Number.isInteger(n) && n >= DURATION_LIMITS.min && n <= DURATION_LIMITS.max;
        })}
      title={t("sitterFlow.services.title")}
      intro={t("sitterFlow.services.intro")}
      error={error}
      save={save}
      onSubmit={({ force }) => {
        if (services.length === 0) {
          setError(t("sitterFlow.services.required"));
          servicesRef.current?.focus();
          return false;
        }
        if (food === null) {
          setError(t("ethala14.food.required"));
          foodRef.current?.focus();
          return false;
        }
        /* ETHALA 1.2: one rule for every rate, `rates.ts` — whole dinars,
           inside the approved per-unit range. Out of range is a question
           back to the sitter, never a value quietly clamped. */
        const parsed = services.map((s) => [s, parseRate(s, rates[s] ?? "")] as const);
        for (const [service, result] of parsed) {
          if (!("issue" in result)) continue;
          setError(
            t(`admission.rates.${result.issue}`, {
              service: t(`care.${service}`),
              min: money(RATE_LIMITS[service].min),
              max: money(RATE_LIMITS[service].max),
            }),
          );
          rateRefs.current[service]?.focus();
          return false;
        }
        const minutes = (s: DurationService) => Number(durations[s]);
        const badDuration = services.filter(needsDuration).find((s) => {
          const n = minutes(s);
          return !Number.isInteger(n) || n < DURATION_LIMITS.min || n > DURATION_LIMITS.max;
        });
        if (badDuration) {
          setError(
            t("admission.duration.invalid", {
              service: t(`care.${badDuration}`),
              min: DURATION_LIMITS.min,
              max: DURATION_LIMITS.max,
            }),
          );
          durationRefs.current[badDuration]?.focus();
          return false;
        }
        return save.save(
          patchProfile(() => ({
            services,
            foodProvided: food === "yes",
            rates: Object.fromEntries(parsed.map(([s, r]): [CareType, number] => [s, "value" in r ? r.value : 0])),
            serviceDurations: Object.fromEntries(services.filter(needsDuration).map((s) => [s, minutes(s)])),
          })),
          { force },
        );
      }}
    >
      <fieldset ref={servicesRef} tabIndex={-1} className="focus:outline-none">
        <legend className="mb-3 text-ui font-medium text-foreground">{t("sitterFlow.services.label")}</legend>
        <div className="flex flex-wrap gap-2">
          {/* Only the services the accepted animals can have (Nidz 1.7): a
              walk is a dog's, an aquarium is looked after at home. A service
              already declared stays visible so it can be removed. */}
          {CARE_TYPES.filter((c) => servicesForAccepted(profile?.acceptedSpecies ?? []).includes(c) || services.includes(c)).map((c) => (
            <Chip
              key={c}
              icon={CARE_ICON[c]}
              selected={services.includes(c)}
              onClick={() => {
                setServices(toggle(services, c));
                setError(undefined);
              }}
            >
              {t(`care.${c}`)}
            </Chip>
          ))}
        </div>
      </fieldset>

      {/* Prices appear only for services actually offered — the unit belongs
          to the service, so there is no such thing as a rate without one. */}
      {services.length > 0 && (
        <div className="space-y-5">
          <div>
            <p id="food-offer" className="mb-3 text-ui font-medium text-foreground">{t("ethala14.food.question")}</p>
            <OptionGroup
              labelledBy="food-offer"
              groupRef={foodRef}
              className="grid-cols-2"
              value={food}
              onChange={(value) => { setFood(value); setError(undefined); }}
              options={[
                { value: "yes", label: t("ethala14.food.yes") },
                { value: "no", label: t("ethala14.food.no") },
              ]}
            />
          </div>
          {CARE_TYPES.filter((c) => services.includes(c)).map((service) => (
            <div key={service} className="space-y-4">
            <FieldShell
              label={t(`care.${service}`)}
              help={t("admission.rates.range", {
                unit: t(CARE_UNIT_KEY[service]),
                min: money(RATE_LIMITS[service].min),
                max: money(RATE_LIMITS[service].max),
              })}
            >
              {({ id, describedBy }) => (
                <div className="flex items-center gap-2">
                  <Input
                    id={id}
                    ref={(node) => {
                      rateRefs.current[service] = node;
                    }}
                    type="number"
                    min={RATE_LIMITS[service].min}
                    max={RATE_LIMITS[service].max}
                    step={1}
                    inputMode="numeric"
                    className="max-w-[10rem] tabular-nums"
                    value={rates[service] ?? ""}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      setRates((r) => ({ ...r, [service]: e.target.value }));
                      setError(undefined);
                    }}
                  />
                  {/* The same currency the profile and the cards render, so a
                      sitter does not type one unit and read another. */}
                  <span className="text-base text-muted-foreground">
                    {formatDZD(0, lng).replace(/[\d\s\u00a0\u202f.,]/g, "")}
                  </span>
                </div>
              )}
            </FieldShell>
            {needsDuration(service) && (
              <FieldShell
                label={t("admission.duration.label", { service: t(`care.${service}`) })}
                help={t("admission.duration.help", { min: DURATION_LIMITS.min, max: DURATION_LIMITS.max })}
              >
                {({ id, describedBy }) => (
                  <div className="flex items-center gap-2">
                    <Input
                      id={id}
                      ref={(node) => {
                        durationRefs.current[service] = node;
                      }}
                      type="number"
                      min={DURATION_LIMITS.min}
                      max={DURATION_LIMITS.max}
                      step={5}
                      inputMode="numeric"
                      className="max-w-[8rem] tabular-nums"
                      value={durations[service] ?? ""}
                      aria-describedby={describedBy}
                      onChange={(e) => {
                        setDurations((d) => ({ ...d, [service]: e.target.value }));
                        setError(undefined);
                      }}
                    />
                    <span className="text-base text-muted-foreground">{t("admission.duration.minutes")}</span>
                  </div>
                )}
              </FieldShell>
            )}
            </div>
          ))}
        </div>
      )}
    </BuilderStep>
  );
}

/* --------------------------------------------------------- 3. animals */

/**
 * ETHALA 1.0: a sitter says which CATEGORIES of animal they take — never
 * breeds, varieties or species within one. Precision that matters (a dog's
 * weight, a reactive animal, medical care) is a stated limit, written in
 * « Ce que je ne peux pas accepter », where the owner reads it in full.
 *
 * Profiles saved before 1.0 may carry « certaines races uniquement ». That
 * restriction is NOT dropped and NOT widened behind the sitter's back: it
 * stays in force for matching, is shown here as a recorded restriction, and
 * is lifted only by the sitter's own « Retirer » followed by a save.
 */
export function StepAnimals() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const profile = useProfile();
  const scope = "sitter-animals";
  const save = useSave({ scope, watch: watchProfile(["acceptedSpecies", "acceptedKinds", "maxAnimals"]) });

  const [accepted, setAccepted] = useDraftField<Species[]>(scope, "accepted", () => profile?.acceptedSpecies ?? [], {
    validate: listOf(SPECIES),
  });
  /* The categories whose recorded restriction the sitter chose to lift. */
  const [lifted, setLifted] = useDraftField<Species[]>(scope, "lifted", () => [], { validate: listOf(SPECIES) });
  const [max, setMax] = useDraftField(scope, "max", () => String(profile?.maxAnimals ?? 1));
  const [error, setError] = useState<string>();
  const speciesRef = useRef<HTMLDivElement>(null);

  /* What the stored profile restricts, read through the same normaliser as
     storage restore — so this list and matching cannot disagree. */
  const recorded = SPECIES.flatMap((species) => {
    const entry = normalizeAcceptance(species, profile?.acceptedKinds?.[species]);
    return entry?.mode === "some" && accepted.includes(species) ? [{ species, entry }] : [];
  });
  const kept = recorded.filter((r) => !lifted.includes(r.species));

  return (
    <BuilderStep
      ready={accepted.length > 0 && kept.every(r => acceptanceComplete(r.entry))}
      title={t("sitterFlow.animals.title")}
      error={error}
      save={save}
      onSubmit={({ force }) => {
        if (accepted.length === 0) {
          setError(t("sitterFlow.animals.required"));
          speciesRef.current?.focus();
          return false;
        }
        const empty = kept.find((r) => !acceptanceComplete(r.entry));
        if (empty) {
          setError(t("sitterFlow.animals.legacyEmptyError"));
          document.getElementById(`recorded-${empty.species}`)?.focus();
          return false;
        }
        /* Only the restrictions still in force are written; a category with
           no entry is taken whole (`acceptanceOf`). */
        const acceptedKinds: Partial<Record<Species, KindAcceptance>> = {};
        for (const r of kept) acceptedKinds[r.species] = r.entry;
        return save.save(
          patchProfile(() => ({
            acceptedSpecies: accepted,
            acceptedKinds,
            maxAnimals: Math.max(1, Number(max) || 1),
          })),
          { force },
        );
      }}
    >
      {/* The same illustrated cards the owner picks from: one catalogue for
          both sides, so « lapins » means the same thing to the person asking
          and the person accepting. Several can be on. */}
      <div ref={speciesRef} tabIndex={-1} className="focus:outline-none">
        <p id="sitter-animals-label" className="mb-1 text-ui font-medium text-foreground">
          {t("sitterFlow.animals.label")}
        </p>
        <p className="mb-3 text-sm text-muted-foreground">{t("sitterFlow.animals.categoriesOnly")}</p>
        <AnimalGridMulti
          labelledBy="sitter-animals-label"
          values={accepted}
          onToggle={(s) => {
            setAccepted(toggle(accepted, s));
            setError(undefined);
          }}
        />
        <p className="mt-3 px-1 text-sm text-muted-foreground">{t("sitterFlow.animals.birdParrot")}</p>
      </div>

      {recorded.length > 0 && (
        <section aria-labelledby="recorded-title" className="rounded-2xl bg-warning-soft p-4">
          <h3 id="recorded-title" className="text-ui font-semibold text-foreground">
            {t("sitterFlow.animals.legacyTitle")}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{t("sitterFlow.animals.legacyBody")}</p>
          <ul role="list" className="mt-3 space-y-2">
            {recorded.map(({ species, entry }) => {
              const names = [
                ...(entry.mode === "some" ? entry.ids : []).map((id) => getKind(id, species)?.name[lng]).filter((n): n is string => Boolean(n)),
                ...(entry.mode === "some" ? entry.others : []),
              ];
              const isLifted = lifted.includes(species);
              return (
                <li key={species} id={`recorded-${species}`} tabIndex={-1} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-card p-3 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
                  <AnimalPortrait species={species} className="size-11 shrink-0 rounded-[16%]" sizes="44px" />
                  <p className="min-w-36 flex-1 break-words text-sm text-foreground">
                    {isLifted
                      ? t("sitterFlow.animals.legacyLifted", { animals: t(`speciesPlural.${species}`) })
                      : names.length > 0
                        ? t("sitterFlow.animals.legacyLine", { animals: t(`speciesPlural.${species}`), kinds: formatList(names, lng) })
                        : t("sitterFlow.animals.legacyEmpty", { animals: t(`speciesPlural.${species}`) })}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ms-auto shrink-0 text-warning"
                    onClick={() => {
                      setLifted(isLifted ? lifted.filter((x) => x !== species) : [...lifted, species]);
                      setError(undefined);
                    }}
                  >
                    {isLifted ? t("sitterFlow.animals.legacyKeep") : t("sitterFlow.animals.legacyRemove")}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <FieldShell label={t("sitterFlow.animals.maxLabel")} info={t("sitterFlow.animals.maxHelp")}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            type="number"
            min={1}
            max={10}
            inputMode="numeric"
            className="max-w-[8rem]"
            value={max}
            onBlur={() => setMax(String(Math.min(10, Math.max(1, Number(max) || 1))))}
            aria-describedby={describedBy}
            onChange={(e) => setMax(e.target.value)}
          />
        )}
      </FieldShell>
      <p className="text-sm text-muted-foreground">{t("sitterFlow.animals.limitsHint")}</p>
    </BuilderStep>
  );
}

/* --------------------------------------------------------- 4. housing */

export function StepHousing() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const profile = useProfile();
  const scope = "sitter-housing";
  const save = useSave({
    scope,
    watch: (s) => {
      const h = s.sitter?.profile.housing;
      return (
        h && {
          type: h.type,
          outdoor: h.outdoor,
          residentPets: h.residentPets,
          conditions: h.conditions,
          hostsOthers: h.hostsOthers,
          canSeparateAnimals: h.canSeparateAnimals,
          secureAccess: h.secureAccess,
        }
      );
    },
  });
  /* ETHALA 1.2: two declarations the admission review reads for boarding —
     whether animals can be kept apart, and whether doors, windows and
     balconies can be secured. Left blank, they stay « non renseigné ». */
  const [separate, setSeparate] = useDraftField<Declared>(
    scope,
    "separate",
    () => profile?.housing.canSeparateAnimals ?? "unknown",
    { validate: oneOf(DECLARED_OPTIONS) },
  );
  const [secure, setSecure] = useDraftField<Declared>(scope, "secure", () => profile?.housing.secureAccess ?? "unknown", {
    validate: oneOf(DECLARED_OPTIONS),
  });

  /* Null until answered. Seeding "appartement / aucun espace extérieur" and
     letting Continue through would publish two declarations the sitter never
     made, under a line reading "informations fournies par le pet-sitter". */
  const [type, setType] = useDraftField<HousingType | null>(scope, "type", () => profile?.housing.type ?? null, {
    validate: oneOf<HousingType>(["apartment", "house"]),
  });
  const [outdoor, setOutdoor] = useDraftField<OutdoorSpace | null>(
    scope,
    "outdoor",
    () => profile?.housing.outdoor ?? null,
    { validate: oneOf<OutdoorSpace>(["none", "balcony", "yard", "garden"]) },
  );
  /* « None » is an answer: an unanswered question would be published as
     « no animal », which the sitter never said. */
  const [hasResidents, setHasResidents] = useDraftField<"yes" | "no" | null>(
    scope,
    "hasResidents",
    () => (profile?.housing.residentPets.length ? "yes" : profile?.confirmedSections.includes("housing") ? "no" : null),
    { validate: oneOf(["yes", "no"] as const) },
  );
  const [residents, setResidents] = useDraftField<ResidentAnimals[]>(scope, "residents", () => profile?.housing.residentPets ?? [], {
    validate: (raw) => (Array.isArray(raw) ? restoreResidents(raw) : null),
  });
  const [hostsOthers, setHostsOthers] = useDraftField<Declared>(scope, "hostsOthers", () => profile?.housing.hostsOthers ?? "unknown", {
    validate: oneOf(DECLARED_OPTIONS),
  });
  const residentsRef = useRef<HTMLDivElement>(null);
  const residentListRef = useRef<HTMLDivElement>(null);
  const [conditions, setConditions] = useDraftField(scope, "conditions", () =>
    profile?.housing.conditions ? localized(profile.housing.conditions, lng) : "",
  );
  const [error, setError] = useState<string>();
  const typeRef = useRef<HTMLDivElement>(null);
  const outdoorRef = useRef<HTMLDivElement>(null);

  return (
    <BuilderStep
      error={error}
      ready={!!type && !!outdoor && (hasResidents === "no" || (hasResidents === "yes" && residents.length > 0))}
      title={t("sitterFlow.housing.title")}
      intro={t("sitterFlow.housing.intro")}
      save={save}
      onSubmit={({ force }) => {
        if (!type) {
          setError(t("sitterFlow.housing.typeRequired"));
          typeRef.current?.focus();
          return false;
        }
        if (!outdoor) {
          setError(t("sitterFlow.housing.outdoorRequired"));
          outdoorRef.current?.focus();
          return false;
        }
        if (!hasResidents) {
          setError(t("sitterFlow.housing.residentsRequired"));
          residentsRef.current?.focus();
          return false;
        }
        const residentPets = hasResidents === "yes" ? residents.map((r) => ({ ...r, count: Math.max(1, r.count) })) : [];
        if (hasResidents === "yes" && residentPets.length === 0) {
          setError(t("sitterFlow.housing.residentsWhich"));
          residentListRef.current?.focus();
          return false;
        }
        return save.save(
          patchProfile((current) => ({
            housing: {
              ...current.housing,
              type,
              outdoor,
              residentPets,
              hostsOthers,
              conditions: conditions.trim() ? asLocalized(conditions.trim()) : null,
              canSeparateAnimals: separate,
              secureAccess: secure,
            },
            confirmedSections: current.confirmedSections.includes("housing")
              ? current.confirmedSections
              : [...current.confirmedSections, "housing"],
          })),
          { force },
        );
      }}
    >
      <div className="symbols-hierarchical">
        <p id="housing-type-label" className="mb-3 text-sm font-medium text-foreground">
          {t("sitterFlow.housing.typeLabel")}
        </p>
        <OptionGroup
          labelledBy="housing-type-label"
          groupRef={typeRef}
          value={type}
          onChange={(v) => {
            setType(v as HousingType);
            setError(undefined);
          }}
          options={(["apartment", "house"] as HousingType[]).map((v) => ({
            value: v,
            label: t(`housing.type.${v}`),
            icon: HOUSING_ICON[v],
          }))}
        />
      </div>

      <div className="symbols-hierarchical">
        <p id="housing-outdoor-label" className="mb-3 text-sm font-medium text-foreground">
          {t("sitterFlow.housing.outdoorLabel")}
        </p>
        <OptionGroup
          labelledBy="housing-outdoor-label"
          groupRef={outdoorRef}
          value={outdoor}
          onChange={(v) => {
            setOutdoor(v as OutdoorSpace);
            setError(undefined);
          }}
          options={(["none", "balcony", "yard", "garden"] as OutdoorSpace[]).map((v) => ({
            value: v,
            label: t(`housing.outdoor.${v}`),
            icon: OUTDOOR_ICON[v],
          }))}
        />
      </div>

      {/* Resident animals are a hard constraint for many owners, which is why
          "aucun chat déclaré" is a useful compatibility fact on the profile. */}
      <ResidentAnimalsField
        has={hasResidents}
        onHas={(next) => {
          setHasResidents(next);
          setError(undefined);
        }}
        value={residents}
        onChange={(next) => {
          setResidents(next);
          setError(undefined);
        }}
        groupRef={residentsRef}
        listRef={residentListRef}
      />

      {/* One animal at a time leaves no other family to host with it. */}
      {(profile?.maxAnimals ?? 1) > 1 && (
        <DeclaredField
          label={t("sitterFlow.housing.hostsOthersLabel")}
          help={t("sitterFlow.housing.hostsOthersHelp", { count: profile?.maxAnimals ?? 1 })}
          value={hostsOthers}
          onChange={setHostsOthers}
        />
      )}
      <DeclaredField label={t("admission.housing.separate")} value={separate} onChange={setSeparate} />
      <DeclaredField
        label={t("admission.housing.secure")}
        help={t("admission.housing.secureHelp")}
        value={secure}
        onChange={setSecure}
      />

      <FieldShell label={t("sitterFlow.housing.conditionsLabel")}>
        {({ id, describedBy }) => (
          <Textarea
            id={id}
            rows={3}
            value={conditions}
            placeholder={t("sitterFlow.housing.conditionsPlaceholder")}
            aria-describedby={describedBy}
            onChange={(e) => setConditions(e.target.value)}
          />
        )}
      </FieldShell>
    </BuilderStep>
  );
}

/* ---------------------------------------------------------- 5. limits */

export function StepLimits() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const profile = useProfile();
  const scope = "sitter-limits";
  const save = useSave({ scope, watch: watchProfile(["limits", "restrictions", "sanitary"]) });

  const [items, setItems] = useDraftField<string[]>(scope, "items", () => profile?.limits.map((l) => localized(l, lng)) ?? [], {
    validate: (raw) => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : null),
  });
  const [draft, setDraft] = useDraftField(scope, "draft", () => "");
  /* ETHALA 1.2: « aucune restriction » is an answer the sitter gives, not
     the absence of one — the application needs either a limit or this. */
  const [none, setNone] = useDraftField<boolean>(
    scope,
    "none",
    () => (profile ? profile.limits.length === 0 && profile.restrictions.length === 0 && profile.confirmedSections.includes("limits") : false),
    { validate: (raw) => (typeof raw === "boolean" ? raw : null) },
  );
  const species = profile?.acceptedSpecies ?? [];
  const offeredRestrictions = restrictionsFor(species);
  const [restrictions, setRestrictions] = useDraftField<Restriction[]>(scope, "restrictions", () => profile?.restrictions ?? [], {
    validate: listOf(RESTRICTIONS),
  });
  /* Only the health requirements that mean something for the animals
     accepted: nobody asks a fish for a deworming. */
  const rules = SANITARY_RULES.filter((rule) => species.some(rule === "antiparasitic" ? asksAntiparasitic : vaccinationConcerns));
  const [sanitary, setSanitary] = useDraftField<SanitaryRequirements>(
    scope,
    "sanitary",
    () => profile?.sanitary ?? { complementaryVaccines: "unknown", vaccineProof: "unknown", antiparasitic: "unknown" },
    { validate: answersKeyedBy(SANITARY_RULES, DECLARED_OPTIONS) },
  );
  const sanitaryRef = useRef<HTMLDivElement>(null);
  /* Said once, in the experience section; shown here, never asked again. */
  const declined = SITUATIONS.filter((s) => profile?.accepts[s] === "no");
  const active = restrictions.filter((r) => offeredRestrictions.includes(r));
  const hasAny = items.length > 0 || Boolean(draft.trim()) || active.length > 0 || declined.length > 0;
  const [error, setError] = useState<string>();

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    setItems((list) => [...list, value]);
    setDraft("");
  };

  return (
    <BuilderStep
      ready={(none || hasAny) && rules.every((rule) => sanitary[rule] !== "unknown")}
      title={t("sitterFlow.limits.title")}
      intro={t("sitterFlow.limits.intro")}
      save={save}
      error={error}
      onSubmit={({ force }) => {
        /* Anything typed but not yet added would otherwise be silently lost. */
        const all = draft.trim() ? [...items, draft.trim()] : items;
        if (!hasAny && !none) {
          setError(t("admission.limits.required"));
          return false;
        }
        if (rules.some((rule) => sanitary[rule] === "unknown")) {
          setError(t("sitterFlow.sanitary.required"));
          sanitaryRef.current?.focus();
          return false;
        }
        return save.save(
          patchProfile((current) => ({
            limits: all.map(asLocalized),
            restrictions: active,
            sanitary,
            confirmedSections: current.confirmedSections.includes("limits")
              ? current.confirmedSections
              : [...current.confirmedSections, "limits"],
          })),
          { force },
        );
      }}
    >
      {offeredRestrictions.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-ui font-medium text-foreground">{t("sitterFlow.limits.commonLabel")}</legend>
          <div className="flex flex-wrap gap-2">
            {offeredRestrictions.map((r) => (
              <Chip
                key={r}
                selected={restrictions.includes(r)}
                onClick={() => {
                  setRestrictions((list) => (list.includes(r) ? list.filter((x) => x !== r) : [...list, r]));
                  setError(undefined);
                }}
              >
                {t(`restriction.${r}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      {declined.length > 0 && (
        <p className="text-base leading-relaxed text-foreground">
          {t("sitterFlow.limits.already", { list: formatList(declined.map((s) => t(`sitterExperience.${s}.fact`)), lng) })}
        </p>
      )}

      {items.length > 0 && (
        <ul role="list" className="space-y-2">
          {items.map((item, i) => (
            <li key={`${i}-${item}`} className="flex items-start justify-between gap-3 border-b border-border pb-2">
              <span className="text-base leading-relaxed text-foreground">{item}</span>
              <Button
                type="button"
                variant="destructiveGhost"
                size="sm"
                className="shrink-0"
                onClick={() => setItems((list) => list.filter((_, index) => index !== i))}
              >
                <Xmark className="size-4" aria-hidden="true" />
                <span className="sr-only">{t("common.remove")}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      <FieldShell label={t("sitterFlow.limits.addLabel")}>
        {({ id, describedBy }) => (
          <div className="flex items-start gap-2">
            <Textarea
              id={id}
              rows={2}
              value={draft}
              placeholder={t("sitterFlow.limits.addPlaceholder")}
              aria-describedby={describedBy}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button type="button" variant="outline" size="icon" onClick={add} aria-label={t("sitterFlow.limits.add")}>
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </FieldShell>

      {!hasAny && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-foreground">
          <Checkbox
            checked={none}
            onCheckedChange={(v) => {
              setNone(v === true);
              setError(undefined);
            }}
          />
          {t("admission.limits.none")}
        </label>
      )}

      {rules.length > 0 && (
        <section ref={sanitaryRef} tabIndex={-1} aria-labelledby="sanitary-title" className="space-y-6 border-t border-border pt-8 focus:outline-none">
          <div>
            <h2 id="sanitary-title" className="text-name font-semibold text-foreground">
              {t("sitterFlow.sanitary.title")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("sitterFlow.sanitary.note")}</p>
          </div>
          {rules.map((rule) => (
            <div key={rule}>
              <p id={`sanitary-${rule}`} className="text-ui font-medium text-foreground">
                {t(`sanitary.${rule}.label`)}
              </p>
              <ChipGroup
                className="mt-2"
                labelledBy={`sanitary-${rule}`}
                value={sanitary[rule] === "unknown" ? null : sanitary[rule]}
                onChange={(answer) => {
                  setSanitary((all) => ({ ...all, [rule]: answer }));
                  setError(undefined);
                }}
                options={(["yes", "no"] as const).map((v) => ({ value: v, label: t(`sanitary.answer.${v}`) }))}
              />
            </div>
          ))}
        </section>
      )}
    </BuilderStep>
  );
}

/* ---------------------------------------------------- 6. availability */

export function StepAvailability() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const profile = useProfile();
  const scope = "sitter-availability";
  const save = useSave({
    scope,
    watch: (s) => s.sitter?.profile.declaredUnavailable,
  });

  const [ranges, setRanges] = useDraftField<DateRange[]>(scope, "ranges", () => profile?.declaredUnavailable ?? [], {
    validate: dateRanges,
  });
  const [draft, setDraft] = useDraftField<DateRange | null>(scope, "draft", () => null, {
    validate: dateRangeOrNull,
  });

  return (
    <BuilderStep
      title={t("sitterFlow.availability.title")}
      intro={t("sitterFlow.availability.intro")}
      save={save}
      onSubmit={({ force }) => {
        const all = draft ? [...ranges, draft] : ranges;
        /* Declaring nothing is a complete answer here, and an empty array is
           indistinguishable from an unopened section — so saving records that
           the question was actually answered. */
        return save.save(
          patchProfile((current) => ({
            declaredUnavailable: all,
            confirmedSections: current.confirmedSections.includes("availability")
              ? current.confirmedSections
              : [...current.confirmedSections, "availability"],
          })),
          { force },
        );
      }}
    >
      {ranges.length > 0 && (
        <ul role="list" className="space-y-2">
          {ranges.map((range, i) => (
            <li
              key={`${range.start}-${range.end}-${i}`}
              className="flex items-center justify-between gap-3 border-b border-border pb-2"
            >
              <span className="text-base text-foreground">
                <bdi>{formatDateRange(range, lng)}</bdi>
              </span>
              <Button
                type="button"
                variant="destructiveGhost"
                size="sm"
                className="shrink-0"
                onClick={() => setRanges((list) => list.filter((_, index) => index !== i))}
              >
                <Xmark className="size-4" aria-hidden="true" />
                <span className="sr-only">{t("common.remove")}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div>
        <p className="mb-3 text-sm font-medium text-foreground">{t("sitterFlow.availability.addLabel")}</p>
        <DateRangeField
          inline
          unavailable={ranges}
          singleDay={false}
          value={draft}
          onChange={setDraft}
          singleLabel={t("need.care.dateLabel")}
          startLabel={t("need.care.startLabel")}
          endLabel={t("need.care.endLabel")}
        />
        <Button
          type="button"
          variant="outline"
          className="mt-4 w-full sm:w-auto"
          disabled={!draft}
          onClick={() => {
            if (!draft) return;
            /* Deduped: an identical range added twice produces duplicate React
               keys on the public profile, which renders it. */
            setRanges((list) =>
              list.some((r) => r.start === draft.start && r.end === draft.end) ? list : [...list, draft],
            );
            setDraft(null);
          }}
        >
          {t("sitterFlow.availability.add")}
        </Button>
      </div>
    </BuilderStep>
  );
}
