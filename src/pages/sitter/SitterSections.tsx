import { Xmark } from "@/components/icons/symbols";
import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";

import { Chip, ChipGroup } from "@/components/shared/Chip";
import DeclaredField from "@/components/shared/DeclaredField";
import FlowScreen from "@/components/shared/FlowScreen";
import { useGuidedProgress, useReturnToDashboard } from "@/hooks/use-return-to-dashboard";
import { FieldShell } from "@/components/shared/fields";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CONTAINMENT_USES,
  DAYTIME_PRESENCE,
  FEEDING_ROUTINES,
  MOVEMENT_SCOPES,
  SLEEPING_PLACES,
  TRANSPORT_MODES,
  emptyCareConditions,
  feedsAnimals,
  hostsAtHome,
  reachFrom,
  restoreCareConditions,
  speciesBlocksFor,
  type TransportMode,
} from "@/data/care-conditions";
import { DECLARED_OPTIONS, type Declared } from "@/data/pets";
import {
  MAX_TRAININGS,
  PROFESSION_KINDS,
  SITUATIONS,
  SITUATION_ANSWERS,
  SPECIES,
  asLocalized,
  localized,
  situationAnswer,
  type ProfessionalBackground,
  type Situation,
  type SituationAnswer,
  type Species,
} from "@/data/types";
import SituationField from "@/components/sitter/SituationField";
import { listOf, oneOf } from "@/hooks/draft-validators";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useSave, type SaveController } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";
import { patchProfile, watchProfile } from "@/state/demo/profile-commit";

const DASHBOARD = "/sitter/profile";

/**
 * The shell for a profile SECTION.
 *
 * Different from `BuilderStep` in one way that matters: it returns to the
 * dashboard rather than chaining to a next step, and it carries no progress
 * bar. There is no "next" any more — §51 replaced the wizard with sections
 * that can be answered in any order — so a control implying a fixed sequence
 * would be describing a flow that no longer exists.
 */
function Section({
  ready = true,
  title,
  intro,
  children,
  onSave,
  save,
  error,
  footNote,
}: {
  ready?: boolean;
  title: string;
  intro?: string;
  children: ReactNode;
  /** Returns false to stay on the section. A section that refuses to save
      focuses its own offending control first: the action bar is pinned to the
      bottom, so an error rendered above the fold is invisible on a phone. A
      save the browser refused, or one another tab overtook, returns false
      too (Audit 1.3.1 A-02 / A-19) and `SaveFeedback` says which. */
  onSave: (options: { force: boolean }) => unknown;
  save: SaveController;
  error?: string;
  footNote?: ReactNode;
}) {
  const { t } = useTranslation();
  const returnToDashboard = useReturnToDashboard();
  const progress = useGuidedProgress();
  const { state } = useDemo();
  const formId = "sitter-section";

  if (!state.sitter) return <Navigate to="/sitter/start" replace />;

  const run = (force = false) => {
    const saved = onSave({ force });
    if (saved) returnToDashboard(saved);
  };

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {title}
        </title>
        <meta name="robots" content="noindex" />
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

/* ------------------------------------------------------------- experience */

type Answers = Partial<Record<Situation, SituationAnswer>>;

const readAnswers = (raw: unknown): Answers | null => {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const given = raw as Record<string, unknown>;
  return Object.fromEntries(
    SITUATIONS.flatMap((s) => ((SITUATION_ANSWERS as readonly unknown[]).includes(given[s]) ? [[s, given[s]]] : [])),
  );
};

/**
 * Experience and what the sitter takes today, in one answer per situation.
 *
 * What someone has done and what they will do are two facts; both are stored
 * (`experience`, `accepts`), and the compatibility reads the second. Choosing
 * « je n'accepte pas » leaves the past as it was: it is not a statement that
 * it never happened. What is declined here is shown with the restrictions, so
 * it is never asked again there.
 *
 * Paid and volunteer experience are optional and stay facts, not levels.
 */
export function SectionExperience() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const profile = state.sitter?.profile;
  const scope = "sitter-experience";
  const saver = useSave({ scope, watch: watchProfile(["experience", "accepts"]) });

  const [answers, setAnswers] = useDraftField<Answers>(
    scope,
    "situations",
    () => (profile ? Object.fromEntries(SITUATIONS.flatMap((s) => (situationAnswer(profile, s) ? [[s, situationAnswer(profile, s)]] : []))) : {}),
    { validate: readAnswers },
  );
  const [paidBefore, setPaidBefore] = useDraftField<Declared>(scope, "paidBefore", () => profile?.experience.paidBefore ?? "unknown", {
    validate: oneOf(DECLARED_OPTIONS),
  });
  const [volunteered, setVolunteered] = useDraftField<Declared>(
    scope,
    "volunteered",
    () => profile?.experience.volunteered ?? "unknown",
    { validate: oneOf(DECLARED_OPTIONS) },
  );
  const [years, setYears] = useDraftField(scope, "years", () =>
    profile?.experience.years ? String(profile.experience.years) : "",
  );
  const [species, setSpecies] = useDraftField<Species[]>(scope, "species", () => profile?.experience.species ?? [], {
    validate: listOf(SPECIES),
  });
  const [error, setError] = useState<string>();
  const [showMissing, setShowMissing] = useState(false);
  const speciesRef = useRef<HTMLFieldSetElement>(null);
  const questionRefs = useRef(new Map<string, HTMLDivElement>());

  const save = ({ force }: { force: boolean }) => {
    if (!profile) return false;
    if (species.length === 0) {
      setError(t("admission.experienceSpecies.required"));
      speciesRef.current?.focus();
      return false;
    }
    const missing = SITUATIONS.find((s) => !answers[s]);
    if (missing) {
      setError(t("admission.capability.required"));
      setShowMissing(true);
      questionRefs.current.get(missing)?.querySelector<HTMLElement>('[role="radio"]')?.focus();
      return false;
    }
    const parsedYears = Number(years);
    return saver.save(
      patchProfile((current) => {
        const experience = { ...current.experience };
        const accepts = { ...current.accepts };
        for (const s of SITUATIONS) {
          accepts[s] = answers[s] === "declined" ? "no" : "yes";
          if (answers[s] === "experienced") experience[s] = "yes";
          if (answers[s] === "willing") experience[s] = "notEncountered";
        }
        return {
          experience: {
            ...experience,
            paidBefore,
            volunteered,
            years: Number.isInteger(parsedYears) && parsedYears >= 0 && parsedYears <= 60 ? parsedYears : 0,
            species,
          },
          accepts,
          confirmedSections: current.confirmedSections.includes("experience")
            ? current.confirmedSections
            : [...current.confirmedSections, "experience"],
        };
      }),
      { force },
    );
  };

  return (
    <Section
      ready={!!profile && species.length > 0 && SITUATIONS.every((s) => answers[s])}
      title={t("sitterSections.experience.label")}
      intro={t("sitterExperience.intro")}
      onSave={save}
      save={saver}
      error={error}
    >
      <fieldset ref={speciesRef} tabIndex={-1} className="focus:outline-none">
        <legend className="mb-3 text-ui font-medium text-foreground">{t("sitterFlow.about.speciesLabel")}</legend>
        <div className="flex flex-wrap gap-2">
          {SPECIES.map((s) => (
            <Chip
              key={s}
              selected={species.includes(s)}
              onClick={() => {
                setSpecies(species.includes(s) ? species.filter((x) => x !== s) : [...species, s]);
                setError(undefined);
              }}
            >
              {t(`speciesPlural.${s}`)}
            </Chip>
          ))}
        </div>
      </fieldset>

      <FieldShell label={t("sitterFlow.about.yearsLabel")}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            type="number"
            min={0}
            max={60}
            inputMode="numeric"
            className="max-w-[8rem]"
            value={years}
            aria-describedby={describedBy}
            onChange={(e) => setYears(e.target.value)}
          />
        )}
      </FieldShell>

      <Block id="experience-situations" title={t("sitterExperience.situationsTitle")}>
        <div className="!mt-3 divide-y divide-border/70">
        {SITUATIONS.map((s) => (
          <SituationField
            key={s}
            situation={s}
            value={answers[s] ?? null}
            missing={showMissing && !answers[s]}
            groupRef={(el) => {
              if (el) questionRefs.current.set(s, el);
              else questionRefs.current.delete(s);
            }}
            onChange={(next) => {
              setAnswers((prev) => ({ ...prev, [s]: next }));
              setError(undefined);
            }}
          />
        ))}
        </div>
      </Block>

      <Block id="experience-optional" title={t("sitterExperience.optionalTitle")}>
        <DeclaredField label={t("sitterExperience.paidBefore.label")} value={paidBefore} onChange={setPaidBefore} />
        <DeclaredField label={t("sitterExperience.volunteered.label")} value={volunteered} onChange={setVolunteered} />
      </Block>
    </Section>
  );
}

/* ----------------------------------------------------------- professional */

/**
 * Professional background (§40, §55), declared and nothing more.
 *
 * A closed list rather than a free-text box, so "veterinarian" means the same
 * thing on every profile instead of being one of forty spellings. "No
 * professional background" is one of the options, because it is a real answer
 * and a different fact from having skipped the question.
 *
 * NOTHING HERE VERIFIES ANYTHING, and the screen says so twice — once beside
 * the question about documents, once under the action. §68 requires declared
 * profession, submitted document, pending verification and verified credential
 * to stay four separate states; ETHALA has only the first, so choosing
 * "Veterinarian" produces no badge, no ranking change and no mark on the
 * public profile beyond the sentence the sitter typed.
 */
export function SectionProfessional() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const profile = state.sitter?.profile;
  const scope = "sitter-professional";
  const saver = useSave({ scope, watch: watchProfile(["professional"]) });

  const [kind, setKind] = useDraftField<ProfessionalBackground["kind"]>(
    scope,
    "kind",
    () => profile?.professional.kind ?? null,
    { validate: oneOf<NonNullable<ProfessionalBackground["kind"]>>([...PROFESSION_KINDS, "none"]) },
  );
  const [detail, setDetail] = useDraftField(scope, "detail", () =>
    profile ? localized(profile.professional.detail, lng) : "",
  );
  const [years, setYears] = useDraftField(scope, "years", () =>
    profile?.professional.years === null || profile?.professional.years === undefined
      ? ""
      : String(profile.professional.years),
  );
  const [canEvidence, setCanEvidence] = useDraftField<Declared>(
    scope,
    "canEvidence",
    () => profile?.professional.canEvidence ?? "unknown",
    { validate: oneOf(DECLARED_OPTIONS) },
  );

  const [firstAid, setFirstAid] = useDraftField<Declared>(scope, "firstAid", () => profile?.professional.firstAid ?? "unknown", {
    validate: oneOf(DECLARED_OPTIONS),
  });
  const [trainings, setTrainings] = useDraftField<string[]>(
    scope,
    "trainings",
    () => profile?.professional.trainings.map((line) => localized(line, lng)) ?? [],
    { validate: (raw) => (Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(0, MAX_TRAININGS) : null) },
  );
  const [training, setTraining] = useDraftField(scope, "training", () => "");
  const addTraining = () => {
    if (!training.trim() || trainings.length >= MAX_TRAININGS) return;
    setTrainings((list) => [...list, training.trim()]);
    setTraining("");
  };

  /* The follow-up questions only exist once there is something to follow up.
     Asking a sitter with no animal background how many years they have had it
     is the kind of dead field §50 warns about. */
  const hasBackground = kind !== null && kind !== "none";
  const hasQualification = hasBackground || firstAid === "yes" || trainings.length > 0 || Boolean(training.trim());

  const save = ({ force }: { force: boolean }) => {
    const parsed = Number(years);
    return saver.save(
      patchProfile(() => ({
        professional: {
          kind,
          detail: asLocalized(hasBackground ? detail.trim() : ""),
          years:
            hasBackground && years !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed <= 70
              ? parsed
              : null,
          canEvidence: hasQualification ? canEvidence : "unknown",
          firstAid,
          /* Anything typed but not yet added would otherwise be lost. */
          trainings: [...trainings, training.trim()].filter(Boolean).slice(0, MAX_TRAININGS).map(asLocalized),
        },
      })),
      { force },
    );
  };

  return (
    <Section
      title={t("sitterSections.professional.label")}
      intro={t("sitterProfessional.intro")}
      onSave={save}
      save={saver}
    >
      <div>
        <p id="prof-kind" className="mb-3 text-sm font-medium text-foreground">
          {t("sitterProfessional.kindLabel")}
        </p>
        <ChipGroup
          labelledBy="prof-kind"
          value={kind}
          onChange={(next) => setKind(next as ProfessionalBackground["kind"])}
          options={[
            ...PROFESSION_KINDS.map((value) => ({
              value: value as string,
              label: t(`profession.${value}`),
            })),
            /* Last, and phrased as an answer rather than an opt-out. */
            { value: "none", label: t("profession.none") },
          ]}
        />
      </div>

      {hasBackground && (
        <>
          <FieldShell label={t("sitterProfessional.detailLabel")} info={t("sitterProfessional.detailHelp")}>
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                rows={4}
                value={detail}
                aria-describedby={describedBy}
                onChange={(e) => setDetail(e.target.value)}
              />
            )}
          </FieldShell>

          <FieldShell label={t("sitterProfessional.yearsLabel")}>
            {({ id }) => (
              <Input
                id={id}
                type="number"
                min={0}
                max={70}
                inputMode="numeric"
                value={years}
                onChange={(e) => setYears(e.target.value)}
              />
            )}
          </FieldShell>

        </>
      )}

      <DeclaredField label={t("sitterProfessional.firstAidLabel")} value={firstAid} onChange={setFirstAid} />

      <div>
        {trainings.length > 0 && (
          <ul role="list" aria-label={t("sitterProfessional.trainingsLabel")} className="mb-4 divide-y divide-border border-y border-border">
            {trainings.map((line, i) => (
              <li key={`${i}-${line}`} className="flex items-center justify-between gap-3 py-1.5">
                <span dir="auto" className="min-w-0 break-words text-base text-foreground">
                  {line}
                </span>
                <Button
                  type="button"
                  variant="destructiveGhost"
                  size="icon"
                  className="shrink-0"
                  aria-label={t("sitterProfessional.trainingRemove", { name: line })}
                  onClick={() => setTrainings((list) => list.filter((_, index) => index !== i))}
                >
                  <Xmark className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {trainings.length < MAX_TRAININGS && (
          <FieldShell label={t("sitterProfessional.trainingsLabel")} help={t("sitterProfessional.trainingsHelp")}>
            {({ id, describedBy }) => (
              <div className="flex items-center gap-2">
                <Input
                  id={id}
                  dir="auto"
                  maxLength={120}
                  value={training}
                  aria-describedby={describedBy}
                  onChange={(e) => setTraining(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || !training.trim()) return;
                    e.preventDefault();
                    addTraining();
                  }}
                />
                <Button type="button" variant="outline" size="icon" className="shrink-0" onClick={addTraining} aria-label={t("sitterProfessional.trainingAdd")}>
                  <Plus className="size-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </FieldShell>
        )}
      </div>

      {hasQualification && (
        <DeclaredField label={t("sitterProfessional.evidenceLabel")} value={canEvidence} onChange={setCanEvidence} />
      )}
      <p className="text-sm text-muted-foreground">{t("sitterProfessional.declaredNote")}</p>
    </Section>
  );
}

/* -------------------------------------------------------------------- care */

/** A whole-number field. Eight of them on the care section alone, and every
    one means "not answered" when empty rather than zero. */
function CountField({
  label,
  info,
  max,
  value,
  onChange,
}: {
  label: string;
  info?: string;
  max: number;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <FieldShell label={label} info={info}>
      {({ id, describedBy }) => (
        <Input
          id={id}
          type="number"
          min={0}
          max={max}
          inputMode="numeric"
          className="max-w-[8rem]"
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FieldShell>
  );
}

/** One answer among a few short ones, under its own visible question. */
function ChoiceField<T extends string>({
  id,
  label,
  values,
  labelFor,
  value,
  onChange,
}: {
  id: string;
  label: string;
  values: readonly T[];
  labelFor: (value: T) => string;
  value: T | null;
  onChange: (next: T) => void;
}) {
  return (
    <div>
      <p id={id} className="mb-3 text-sm font-medium text-foreground">
        {label}
      </p>
      <ChipGroup
        labelledBy={id}
        value={value}
        onChange={onChange}
        options={values.map((v) => ({ value: v, label: labelFor(v) }))}
      />
    </div>
  );
}

/** Group heading inside the care section. */
function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-6 border-t border-border pt-8 first:border-0 first:pt-0">
      <h2 id={id} className="text-name font-semibold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Empty means unanswered; a real number means a real answer, zero included. */
const toCount = (raw: string, max: number): number | null => {
  if (raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
};
const fromCount = (value: number | null) => (value === null ? "" : String(value));

/**
 * How animals are actually cared for (§57).
 *
 * Asked by service: what only matters to an animal that stays at the sitter's
 * home (rooms, sleeping, cage, presence, the cat and bird blocks) is asked of
 * those who host; feeding, of those who feed; the lead, of those who walk.
 * A question that is not asked is not written either: what an earlier answer
 * said stays stored, and the public profile shows it only while it applies.
 *
 * WHO supplies the food is asked once, with the services. Here, only how far
 * the owner's instructions can be followed.
 *
 * Nothing is scored. The one answer that needs its reason is containment: a
 * cage for twenty minutes and a cage all night are different declarations.
 * What the sitter WOULD DO in a situation belongs to the admission
 * questionnaire, not here: emergencies ask only for the means of getting to
 * a vet.
 */
export function SectionCare() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const profile = state.sitter?.profile;
  const care = profile?.care ?? emptyCareConditions();
  const scope = "sitter-care";
  const saver = useSave({ scope, watch: watchProfile(["care"]) });
  /* Each species block is checked by the same reader that checks a stored
     profile, so a draft can never carry an answer the profile could not. */
  const dogCare = (raw: unknown) => restoreCareConditions({ dog: raw }, null).dog;
  const catCare = (raw: unknown) => restoreCareConditions({ cat: raw }, null).cat;
  const birdCare = (raw: unknown) => restoreCareConditions({ bird: raw }, null).bird;

  const [movement, setMovement] = useDraftField(scope, "movement", () => care.movement, {
    validate: oneOf(MOVEMENT_SCOPES),
  });
  const [restrictedRooms, setRestrictedRooms] = useDraftField(scope, "restrictedRooms", () =>
    localized(care.restrictedRooms, lng),
  );
  const [containmentUse, setContainmentUse] = useDraftField(scope, "containmentUse", () => care.containment.use, {
    validate: oneOf(CONTAINMENT_USES),
  });
  const [containmentReason, setContainmentReason] = useDraftField(scope, "containmentReason", () =>
    localized(care.containment.reason, lng),
  );
  const [maxHoursAlone, setMaxHoursAlone] = useDraftField(scope, "maxHoursAlone", () => fromCount(care.maxHoursAlone));
  const [presence, setPresence] = useDraftField(scope, "presence", () => care.presence, {
    validate: oneOf(DAYTIME_PRESENCE),
  });
  const [sleeping, setSleeping] = useDraftField(scope, "sleeping", () => care.sleeping, {
    validate: oneOf(SLEEPING_PLACES),
  });
  const [feeding, setFeeding] = useDraftField(scope, "feeding", () => care.feeding, {
    validate: oneOf(FEEDING_ROUTINES),
  });
  const [enrichment, setEnrichment] = useDraftField(scope, "enrichment", () => localized(care.enrichment, lng));
  const [transport, setTransport] = useDraftField<TransportMode[]>(scope, "transport", () => care.transport, {
    validate: listOf(TRANSPORT_MODES),
  });
  const [emergencyPlan, setEmergencyPlan] = useDraftField(scope, "emergencyPlan", () =>
    localized(care.emergency.plan, lng),
  );

  const [dog, setDog] = useDraftField(scope, "dog", () => care.dog, { validate: dogCare });
  const [cat, setCat] = useDraftField(scope, "cat", () => care.cat, { validate: catCare });
  const [bird, setBird] = useDraftField(scope, "bird", () => care.bird, { validate: birdCare });
  const [dogWalks, setDogWalks] = useDraftField(scope, "dogWalks", () => fromCount(care.dog.walksPerDay));
  const [dogMinutes, setDogMinutes] = useDraftField(scope, "dogMinutes", () => fromCount(care.dog.walkMinutes));
  const [litterBoxes, setLitterBoxes] = useDraftField(scope, "litterBoxes", () => fromCount(care.cat.litterBoxes));
  const [outOfCage, setOutOfCage] = useDraftField(scope, "outOfCage", () => fromCount(care.bird.outOfCageHours));

  const [error, setError] = useState<string>();
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  const services = profile?.services ?? [];
  const hosting = hostsAtHome(services);
  const feeds = feedsAnimals(services);
  const blocks = speciesBlocksFor(profile?.acceptedSpecies ?? [], services);
  /* The reason only exists once containment does. */
  const contains = hosting && containmentUse !== null && containmentUse !== "never";

  const save = ({ force }: { force: boolean }) => {
    if (contains && containmentReason.trim() === "") {
      setError(t("sitterCare.containmentReasonRequired"));
      reasonRef.current?.focus();
      return false;
    }
    return saver.save(
      patchProfile(({ care: current }) => ({
        care: {
          ...current,
          ...(hosting && {
            movement,
            restrictedRooms: asLocalized(movement === "wholeHome" ? "" : restrictedRooms.trim()),
            containment: {
              use: containmentUse,
              /* Dropped with the fact it explained, so a sitter who switches to
                 "never" does not leave a stale reason behind on their profile. */
              reason: asLocalized(contains ? containmentReason.trim() : ""),
            },
            maxHoursAlone: toCount(maxHoursAlone, 24),
            presence,
            sleeping,
            enrichment: asLocalized(enrichment.trim()),
          }),
          ...(feeds && { feeding }),
          transport,
          emergency: {
            /* A profile from before the means were asked keeps its answer
               until some are given. */
            canReachVet: transport.length > 0 ? reachFrom(transport) : current.emergency.canReachVet,
            plan: asLocalized(emergencyPlan.trim()),
          },
          ...(blocks.includes("dog") && {
            dog: {
              ...dog,
              walksPerDay: hosting ? toCount(dogWalks, 12) : current.dog.walksPerDay,
              walkMinutes: toCount(dogMinutes, 300),
            },
          }),
          ...(blocks.includes("cat") && { cat: { ...cat, litterBoxes: toCount(litterBoxes, 10) } }),
          ...(blocks.includes("bird") && { bird: { ...bird, outOfCageHours: toCount(outOfCage, 24) } }),
        },
      })),
      { force },
    );
  };

  return (
    <Section
      ready={!contains || !!containmentReason.trim()}
      title={t("sitterSections.care.label")}
      intro={t("sitterCare.intro")}
      onSave={save}
      save={saver}
      error={error}
    >
      {hosting && (
      <Block id="care-home" title={t("sitterCare.blocks.inTheHome")}>
        <ChoiceField
          id="care-movement"
          label={t("sitterCare.movementLabel")}
          values={MOVEMENT_SCOPES}
          labelFor={(v) => t(`sitterCare.movement.${v}`)}
          value={movement}
          /* An arrow rather than `onChange={setMovement}`: passing the setter
             directly hands TypeScript an inference candidate for `T` from a
             contravariant position, which widens it to `string` and breaks
             every other prop on the field. Same at the three below. */
          onChange={(next) => setMovement(next)}
        />
        {movement !== null && movement !== "wholeHome" && <FieldShell label={t("sitterCare.restrictedRoomsLabel")}>
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              rows={2}
              value={restrictedRooms}
              placeholder={t("sitterCare.restrictedRoomsPlaceholder")}
              aria-describedby={describedBy}
              onChange={(e) => setRestrictedRooms(e.target.value)}
            />
          )}
        </FieldShell>}
        <ChoiceField
          id="care-sleeping"
          label={t("sitterCare.sleepingLabel")}
          values={SLEEPING_PLACES}
          labelFor={(v) => t(`sitterCare.sleeping.${v}`)}
          value={sleeping}
          onChange={(next) => setSleeping(next)}
        />
      </Block>
      )}

      {hosting && (
      <Block id="care-containment" title={t("sitterCare.blocks.containment")}>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("sitterCare.containmentIntro")}
        </p>
        <ChoiceField
          id="care-containment-use"
          label={t("sitterCare.containmentLabel")}
          values={CONTAINMENT_USES}
          labelFor={(v) => t(`sitterCare.containment.${v}`)}
          value={containmentUse}
          onChange={(next) => {
            setContainmentUse(next);
            setError(undefined);
          }}
        />
        {contains && (
          <FieldShell
            label={t("sitterCare.containmentReasonLabel")}
            info={t("sitterCare.containmentReasonHelp")}
          >
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                ref={reasonRef}
                rows={3}
                value={containmentReason}
                aria-describedby={describedBy}
                aria-invalid={error ? true : undefined}
                onChange={(e) => {
                  setContainmentReason(e.target.value);
                  setError(undefined);
                }}
              />
            )}
          </FieldShell>
        )}
      </Block>
      )}

      {(hosting || feeds) && (
      <Block id="care-day" title={t(hosting ? "sitterCare.blocks.theDay" : "sitterCare.blocks.meals")}>
        {hosting && (
        <>
        <ChoiceField
          id="care-presence"
          label={t("sitterCare.presenceLabel")}
          values={DAYTIME_PRESENCE}
          labelFor={(v) => t(`sitterCare.presence.${v}`)}
          value={presence}
          onChange={(next) => setPresence(next)}
        />
        <CountField
          label={t("sitterCare.maxHoursAloneLabel")}
          info={t("sitterCare.maxHoursAloneHelp")}
          max={24}
          value={maxHoursAlone}
          onChange={setMaxHoursAlone}
        />
        </>
        )}
        {feeds && (
          <ChoiceField
            id="care-feeding"
            label={t("sitterCare.feedingLabel")}
            values={FEEDING_ROUTINES}
            labelFor={(v) => t(`sitterCare.feeding.${v}`)}
            value={feeding}
            onChange={(next) => setFeeding(next)}
          />
        )}
        {hosting && (
        <FieldShell label={t("sitterCare.enrichmentLabel")} info={t("sitterCare.enrichmentHelp")}>
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              rows={3}
              value={enrichment}
              aria-describedby={describedBy}
              onChange={(e) => setEnrichment(e.target.value)}
            />
          )}
        </FieldShell>
        )}
      </Block>
      )}

      {blocks.includes("dog") && (
        <Block id="care-dog" title={t("sitterCare.blocks.dogs")}>
          {hosting && (
            <CountField
              label={t("sitterCare.dog.walksLabel")}
              info={t("sitterCare.dog.walksHelp")}
              max={12}
              value={dogWalks}
              onChange={setDogWalks}
            />
          )}
          <CountField
            label={t("sitterCare.dog.minutesLabel")}
            max={300}
            value={dogMinutes}
            onChange={setDogMinutes}
          />
          <ChoiceField
            id="care-off-leash"
            label={t("sitterCare.dog.offLeashLabel")}
            values={["no", "yes"] as const}
            labelFor={(v) => t(`sitterCare.dog.offLeash.${v}`)}
            value={dog.offLeash === "unknown" ? null : dog.offLeash}
            onChange={(v) => setDog((d) => ({ ...d, offLeash: v }))}
          />
          {hosting && profile?.housing.outdoor !== "none" && (
            <DeclaredField
              label={t("sitterCare.dog.gardenLabel")}
              value={dog.gardenAccess}
              onChange={(v) => setDog((d) => ({ ...d, gardenAccess: v }))}
            />
          )}
        </Block>
      )}

      {blocks.includes("cat") && (
        <Block id="care-cat" title={t("sitterCare.blocks.cats")}>
          <CountField
            label={t("sitterCare.cat.litterLabel")}
            max={10}
            value={litterBoxes}
            onChange={setLitterBoxes}
          />
          <DeclaredField
            label={t("sitterCare.cat.indoorLabel")}
            value={cat.indoorOnly}
            onChange={(v) => setCat((c) => ({ ...c, indoorOnly: v }))}
          />
          <DeclaredField
            label={t("sitterCare.cat.hidingLabel")}
            info={t("sitterCare.cat.hidingHelp")}
            value={cat.hidingSpaces}
            onChange={(v) => setCat((c) => ({ ...c, hidingSpaces: v }))}
          />
        </Block>
      )}

      {blocks.includes("bird") && (
        <Block id="care-bird" title={t("sitterCare.blocks.birds")}>
          <CountField
            label={t("sitterCare.bird.outOfCageLabel")}
            max={24}
            value={outOfCage}
            onChange={setOutOfCage}
          />
          <DeclaredField
            label={t("sitterCare.bird.flightSafeLabel")}
            info={t("sitterCare.bird.flightSafeHelp")}
            value={bird.flightSafeRoom}
            onChange={(v) => setBird((b) => ({ ...b, flightSafeRoom: v }))}
          />
          <DeclaredField
            label={t("sitterCare.bird.coversLabel")}
            value={bird.coversAtNight}
            onChange={(v) => setBird((b) => ({ ...b, coversAtNight: v }))}
          />
        </Block>
      )}

      <Block id="care-outside" title={t("sitterCare.blocks.emergency")}>
        <fieldset>
          <legend className="mb-3 text-sm font-medium text-foreground">
            {t("sitterCare.transportLabel")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {TRANSPORT_MODES.map((mode) => (
              <Chip
                key={mode}
                selected={transport.includes(mode)}
                onClick={() =>
                  setTransport((list) =>
                    list.includes(mode)
                      ? list.filter((m) => m !== mode)
                      : /* « None » and a means of transport cannot both be true. */
                        mode === "noTransport"
                        ? [mode]
                        : [...list.filter((m) => m !== "noTransport"), mode],
                  )
                }
              >
                {t(`sitterCare.transport.${mode}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
        <FieldShell label={t("sitterCare.emergencyPlanLabel")} help={t("sitterCare.emergencyPlanHelp")}>
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              rows={2}
              value={emergencyPlan}
              aria-describedby={describedBy}
              onChange={(e) => setEmergencyPlan(e.target.value)}
            />
          )}
        </FieldShell>
      </Block>
    </Section>
  );
}
