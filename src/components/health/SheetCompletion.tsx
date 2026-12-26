import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { Lock, Nosign } from "@/components/icons/symbols";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { publishGaps, requestGaps, restorePet, type Pet, type PetCare, type SheetGap } from "@/data/pets";
import { rabiesForbidsCare, type Vaccination } from "@/data/health";
import { useFormDraft } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { cn } from "@/lib/utils";
import { isolate } from "@/utils/format";

import { CareDetailField } from "./CareFields";
import VaccinationFields from "./VaccinationFields";

type Answers = { vaccination: Vaccination; care: PetCare };

/** What the owner answered here, and nothing else, laid over the animal. */
function applied(pet: Pet, answers: Answers, asked: readonly SheetGap[]): Pet {
  const { care, vaccination } = answers;
  return {
    ...pet,
    vaccination: asked.includes("vaccination") ? vaccination : pet.vaccination,
    care: {
      ...pet.care,
      ...(asked.includes("feeding") && { feeding: care.feeding.trim() }),
      ...(asked.includes("treatment") && { treatment: care.treatment, medication: care.treatment === "yes" ? care.medication.trim() : "" }),
      ...(asked.includes("vet") && { hasVet: care.hasVet, vet: care.hasVet === "yes" ? care.vet.trim() : "" }),
      ...(asked.includes("emergency") && { emergencyContact: care.emergencyContact.trim() }),
    },
  };
}

/**
 * The questions still open on an animal's sheet, asked where they are needed:
 * before publishing, before sending a direct request, before accepting a
 * proposal. Only the missing ones, and never again once answered — the owner
 * stays on the request they were preparing. Key it by the animal.
 */
export default function SheetCompletion({ pet, stage, className, onSaved }: {
  pet: Pet;
  /** `publish`: what every sitter reads. `confirm`: the care details too. */
  stage: "publish" | "confirm";
  /** Its ground: a `surface` on the page, a tint inside a panel. */
  className: string;
  onSaved?: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const { pathname, search } = useLocation();
  const gaps = stage === "publish" ? publishGaps : requestGaps;
  /* Kept from the first render: a question must not vanish while answered. */
  const [asked] = useState(() => gaps(pet));
  const scope = `sheet-${pet.id}`;
  const save = useSave({ scope });
  const [answers, setAnswers] = useFormDraft<Answers>(scope, () => ({ vaccination: pet.vaccination, care: pet.care }), {
    restore: (raw) => {
      const { vaccination, care } = (raw ?? {}) as Record<string, unknown>;
      const read = restorePet({ ...pet, vaccination, care });
      return read && { vaccination: read.vaccination, care: read.care };
    },
  });
  /* Every question answered, and still no care: the rabies rule. */
  if (gaps(pet).length === 0 && rabiesForbidsCare(pet))
    return (
      <section data-rabies-required="" className={cn("rounded-2xl p-4 md:p-5", className)}>
        <p role="status" className="flex items-start gap-1.5 text-ui font-medium text-foreground">
          <Nosign className="mt-1 size-4 shrink-0 text-warning" aria-hidden="true" />
          <span>{t("compat.owner.incompatible.rabies")}</span>
        </p>
        <Button asChild variant="surface" className="mt-3">
          <Link to={`/owner/pets/${pet.id}?next=${encodeURIComponent(pathname + search)}`}>{t("sheet.open", { name: isolate(pet.name) })}</Link>
        </Button>
      </section>
    );
  if (asked.length === 0) return null;
  const complete = gaps(applied(pet, answers, asked)).length === 0;
  const submit = () => {
    if (!complete) return;
    const saved = save.save((base) => {
      const stored = base.pets.find((p) => p.id === pet.id);
      return stored ? { type: "savePet", pet: applied(stored, answers, asked) } : null;
    });
    if (saved) onSaved?.();
  };
  const isPrivate = asked.some((gap) => gap !== "vaccination");

  return (
    <section aria-labelledby={`${id}-title`} data-sheet-completion={stage} className={cn("rounded-2xl p-4 md:p-5", className)}>
      <h3 id={`${id}-title`} className="text-ui font-semibold text-foreground">
        {t("sheet.title", { name: isolate(pet.name) })}
      </h3>
      <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">{t(`sheet.${stage}`)}</p>
      <DraftNotice className="mt-3" save={save} />
      <form
        noValidate
        className="mt-5 space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          submit();
        }}
      >
        {asked.map((gap) =>
          gap === "vaccination" ? (
            <VaccinationFields key={gap} species={pet.species} value={answers.vaccination}
              onChange={(vaccination) => setAnswers((prev) => ({ ...prev, vaccination }))} />
          ) : (
            <CareDetailField key={gap} detail={gap} care={answers.care}
              onChange={(patch) => setAnswers((prev) => ({ ...prev, care: { ...prev.care, ...patch } }))} />
          ),
        )}
        {isPrivate && (
          <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t("pets.sections.carePrivate")}</span>
          </p>
        )}
        <SaveFeedback save={save} onRetry={submit} />
        <Button type="submit" disabled={!complete}>{t("sheet.save")}</Button>
      </form>
    </section>
  );
}
