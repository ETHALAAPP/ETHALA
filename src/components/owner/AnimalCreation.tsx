import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { saveWholeDraft } from "@/hooks/use-form-draft";
import { useTranslation } from "react-i18next";
import { AnimalPortrait } from "@/components/illustrations/animals";
import { AnimalGridSingle } from "@/components/shared/AnimalCategories";
import AgeField from "@/components/shared/AgeField";
import FlowScreen from "@/components/shared/FlowScreen";
import { ChipContent, ChipGroup } from "@/components/shared/Chip";
import { FieldShell } from "@/components/shared/fields";
import InfoTip from "@/components/shared/InfoTip";
import KindPicker from "@/components/shared/KindPicker";
import { PanelFlow } from "@/components/shared/panel-flow";
import PhotoField from "@/components/shared/PhotoField";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { classificationOf, OTHER_CATEGORY_MAX } from "@/data/animal-catalogue";
import { useSave } from "@/hooks/use-save";
import type { BookingOrigin } from "@/data/booking-animal";
import {
  ANIMAL_DRAFT_SCOPE, categoryAnswered, draftAge, draftCategory, petFromDraft, useAnimalDraft, type AnimalDraft,
} from "@/pages/owner/need/animal-draft";

const sexes = ["female", "male", "unknown"] as const;
const formId = "create-animal";

export default function AnimalCreation({ closing, close, created, exitRef, origin }: {
  closing: boolean;
  close: () => void;
  created: (id: string) => void;
  exitRef: Ref<() => void>;
  origin: BookingOrigin | null;
}) {
  const { t } = useTranslation();
  const [liveDraft, setDraft] = useAnimalDraft();
  // Discard immediately, but keep the outgoing step in place until the panel closes.
  const [exitDraft, setExitDraft] = useState<AnimalDraft | null>(null);
  const draft = (closing || origin) && exitDraft ? exitDraft : liveDraft;
  const save = useSave({ scope: ANIMAL_DRAFT_SCOPE });
  const [photoBusy, setPhotoBusy] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [draftFailed, setDraftFailed] = useState(false);
  function requestClose() {
    if (!draft.category && !draft.otherCategory && !draft.name.trim() && !draft.ageMode && !draft.sex && !draft.photo && !draft.notes && !draft.needs) return close();
    setDraftFailed(false);
    setConfirmExit(true);
  }
  useImperativeHandle(exitRef, () => requestClose);
  function leave(keep: boolean) {
    if (keep && !saveWholeDraft(ANIMAL_DRAFT_SCOPE, draft)) return setDraftFailed(true);
    if (!keep) {
      setExitDraft(draft);
      save.discard();
    }
    setConfirmExit(false);
    close();
  }
  const completed = useRef(false);
  const retryNothing = useRef(false);
  const category = draftCategory(draft);
  const titles = [t("needFlow.pet.addTitle"), t("needFlow.about.nameTitle"), t("needFlow.about.ageTitle"),
    t("pets.sexLabel"), t("needFlow.about.photoTitle"), t("needFlow.needs.title")];
  const total = titles.length;
  const limit = !categoryAnswered(draft) ? 1 : !draft.name.trim() ? 2 : total;
  const current = Math.max(1, Math.min(limit, Math.trunc(draft.panelStep)));
  const classification = classificationOf(category);
  const choosingKind = current === 1 && draft.panelKind && category && category !== "other" && classification;
  const validKind = !draft.kindOther || draft.kindOther.trim().length >= 2;
  // The breed is required: a listed breed, the owner's own words, or « Je ne sais pas ».
  const kindAnswered = draft.kindMode === "listed" ? !!draft.kindId
    : draft.kindMode === "other" ? draft.kindOther.trim().length >= 2
    : draft.kindMode === "unknown";
  const ready = choosingKind ? kindAnswered
    : current === 1 ? categoryAnswered(draft) && validKind
    : current === 2 ? !!draft.name.trim()
    // Age needs an answer: an age typed in, « Âge approximatif » or « Je ne connais pas son âge ».
    : current === 3 ? draftAge(draft) !== null
    : current === 4 ? sexes.some(sex => sex === draft.sex)
    : current === 5 ? !!draft.photo && !photoBusy
    // Last step: save with written needs; « Rien à signaler » is the other way out.
    : current === total ? (!!draft.notes.trim() || draft.needs === "nothing") && !photoBusy
    : !photoBusy;
  const update = (patch: Partial<AnimalDraft>) => setDraft(previous => ({ ...previous, ...patch }));
  const back = () => {
    if (choosingKind) return update({ panelKind: false });
    if (current === 1) return requestClose();
    setPhotoBusy(false);
    update({ panelStep: current - 1 });
  };

  function advance(nothing = draft.needs === "nothing" && !draft.notes.trim()) {
    if (!ready || completed.current) return;
    // The category leads straight to its breed (still optional) before the name.
    if (current === 1 && classification && category !== "other" && !choosingKind) return update({ panelKind: true });
    if (current < total) {
      return update({ panelStep: current + 1, panelKind: false });
    }
    retryNothing.current = nothing;
    const needs = nothing ? "nothing" : draft.notes.trim() ? "declared" : "";
    const pet = petFromDraft({ ...draft, needs }, `pet-${Date.now().toString(36)}`);
    if (!pet || !save.save(origin ? [
      { type: "savePet", pet },
      { type: "handoffPet", ...origin, petId: pet.id },
    ] : { type: "savePet", pet })) return;
    completed.current = true;
    created(pet.id);
  }

  return (
    <PanelFlow.Provider value={{ back }}>
      <FlowScreen
        stepKey={choosingKind ? "kind" : String(current)}
        progress={{ current, total, label: t("register.progress", { current, total }) }}
        title={titles[current - 1]}
        intro={choosingKind ? t(`needFlow.breed.question.${classification}`) : current === 1 ? t("needFlow.pet.addQuestion") : current === 6 ? t("needFlow.needs.question") : undefined}
        introId="creation-question"
        titleAdornment={current === 6 && <InfoTip topic={titles[5]}>{t("needFlow.needs.info")}</InfoTip>}
        action={<Button form={formId} size="lg" type="submit" disabled={!ready}>
          {current === total ? t(origin ? "needFlow.about.createAndResume" : "pets.save") : t("common.continue")}
        </Button>}
        secondaryAction={current === 5 && !draft.photo ? (
          <Button size="lg" type="button" variant="surface" disabled={photoBusy}
            onClick={() => update({ panelStep: current + 1 })}>
            {t("needFlow.about.skipPhoto")}
          </Button>
        ) : current === total && (
          /* A choice, not a shortcut: it selects « nothing to report » and
             « Enregistrer » saves it. Typing a need unselects it. */
          <Button size="lg" type="button" variant="surface" aria-pressed={draft.needs === "nothing"}
            className={draft.needs === "nothing" ? "bg-primary-soft text-primary shadow-[inset_0_0_0_1.5px_hsl(var(--primary))] hover:bg-primary-soft" : undefined}
            onClick={() => update(draft.needs === "nothing" ? { needs: "" } : { needs: "nothing", notes: "" })}>
            {/* The filter chips' motion: the check slides in, the label glides, the width holds. */}
            <ChipContent selected={draft.needs === "nothing"}>{t("needFlow.needs.nothing")}</ChipContent>
          </Button>
        )}
      >
        <form id={formId} onSubmit={event => { event.preventDefault(); advance(); }} className="space-y-5">
          {current === 1 && !choosingKind && <>
            <AnimalGridSingle labelledBy="creation-question" value={category}
              onChange={value => update({ category: value ?? "", kindId: "", kindOther: "", kindMode: "" })} />
            {category === "other" ? (
              <FieldShell label={t("needFlow.pet.otherLabel")} help={t("needFlow.pet.otherHelp")}>
                {({ id, describedBy }) => <Input autoFocus id={id} aria-describedby={describedBy} autoComplete="off"
                  placeholder={t("needFlow.pet.otherPlaceholder")} maxLength={OTHER_CATEGORY_MAX}
                  value={draft.otherCategory} onChange={e => update({ otherCategory: e.target.value })} />}
              </FieldShell>
            ) : null}
          </>}
          {choosingKind && <>
            <KindPicker required species={category} kindId={draft.kindId || null} kindOther={draft.kindOther}
              unknown={draft.kindMode === "unknown"}
              onChange={({ kindId, kindOther, mode }) => update({ kindId: kindId ?? "", kindOther, kindMode: mode ?? "" })} />
            {!validKind && <p role="alert" className="text-sm text-destructive">{t("needFlow.breed.otherRequired")}</p>}
          </>}
          {current === 2 && (
            <FieldShell label={t("needFlow.about.nameQuestion")}>
              {({ id }) => <Input id={id} autoComplete="off" maxLength={40} value={draft.name}
                onChange={e => update({ name: e.target.value })} />}
            </FieldShell>
          )}
          {current === 3 && <AgeField requireBoth label={t("needFlow.about.ageQuestion")}
            value={{ mode: draft.ageMode, years: draft.ageYears, months: draft.ageMonths }}
            onChange={age => update({ ageMode: age.mode, ageYears: age.years, ageMonths: age.months })} />}
          {current === 4 && <ChipGroup label={t("pets.sexLabel")} value={draft.sex || null}
            options={sexes.map(value => ({ value, label: t(`pets.sex.${value}`) }))}
            onChange={sex => update({ sex })} />}
          {current === 5 && category && <PhotoField label={t("needFlow.about.photoLabel")} value={draft.photo || null} onBusyChange={setPhotoBusy}
            onChange={photo => update({ photo: photo ?? "" })}
            placeholder={<AnimalPortrait species={category} className="size-full opacity-70 grayscale-[30%]" />} />}
          {current === 6 && <div>
            <Textarea aria-labelledby="creation-question" aria-describedby="creation-privacy" rows={6} maxLength={1000}
              value={draft.notes} placeholder={t("needFlow.needs.placeholder")} onChange={e => update({ notes: e.target.value, needs: "" })} />
            <p id="creation-privacy" className="mt-2 px-1 text-sm text-muted-foreground">{t("needFlow.needs.privacy")}</p>
          </div>}
          <SaveFeedback save={save} onRetry={() => advance(retryNothing.current)} />
        </form>
      </FlowScreen>
      <AlertDialog open={confirmExit} onOpenChange={setConfirmExit}>
        <AlertDialogContent className="max-w-md" onKeyDown={event => event.stopPropagation()}>
          <AlertDialogTitle>{t("save.animalExit")}</AlertDialogTitle>
          <AlertDialogDescription>{t("save.animalExitHint")}</AlertDialogDescription>
          {draftFailed && <p role="alert" className="text-sm text-destructive">{t("save.failedBody")}</p>}
          <div className="grid gap-2">
            <Button disabled={photoBusy} onClick={() => leave(true)}>{t("save.keepAnimal")}</Button>
            <Button variant="surface" onClick={() => leave(false)}>{t("save.leaveAnimal")}</Button>
            <AlertDialogCancel className="mt-0">{t("common.cancel")}</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </PanelFlow.Provider>
  );
}
