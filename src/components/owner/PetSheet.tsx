import { PetEditor } from "@/components/owner/pet-editor-context";
import { needsText, petFacts } from "@/components/request/pet-facts";
import { useAppLocale } from "@/hooks/use-locale";
import Disclosure from "@/components/shared/Disclosure";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";

import HealthRecordEditor from "@/components/health/HealthRecordEditor";
import { vaccinationSummary } from "@/components/health/vaccination-text";
import PetForm from "@/components/owner/PetForm";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { emptyPet, missingAnswers, needsAnswered, restorePet, type Pet } from "@/data/pets";
import { hasDraft, useFormDraft } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { useDemo } from "@/state/demo/context";

const FORM_ID = "pet-edit";

/**
 * A saved animal, read and edited in place: each line opens under itself, one
 * at a time. The one editor of the app.
 *
 * Draft state is local and only committed on submit, so abandoning half an
 * edit leaves the saved animal exactly as it was.
 */
export default function PetSheet({ id, onProfileRemoved, back, filling = false, onFilled }: {
  id: string;
  onProfileRemoved: () => void;
  /** Opened from a request: the way back to it. */
  back?: () => void;
  /** One missing answer after the other, from « 7 sur 13 détails ». */
  filling?: boolean;
  /** They are all seen, or the owner stopped. */
  onFilled?: () => void;
}) {
  const locale = useAppLocale();
  const [editing, setEditing] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();
  const { state } = useDemo();

  const current = state.pets.find((p) => p.id === id) ?? null;
  /* The animal as it was when this screen opened. Another tab can delete or
     change it while this one is being edited (Audit 1.3.1 A-19); the form
     stays on what the visitor was editing, and saving then asks instead of
     silently resurrecting or overwriting it. */
  const [openedWith] = useState(current);
  const existing = current ?? openedWith;

  // Never mint a new id in the editor.
  type Draft = Pet & Record<string, unknown>;
  const draftKey = `pet-${id}`;
  const [pet, setPetDraft, clearDraft] = useFormDraft<Draft>(
    draftKey,
    () => (existing ?? emptyPet(id, "dog")) as Draft,
    {
      restore: (raw, fallback) => {
        const restored = restorePet(raw);
        if (!restored || (existing && (restored.id !== existing.id || restored.species !== existing.species))) return null;
        return { ...restored, photoUrl: fallback.photoUrl, health: fallback.health } as Draft;
      },
      /* The record is saved on its own and may hold files: never in a draft. */
      transient: ["photoUrl", "health"],
    },
  );
  const setPet = (next: Pet) => setPetDraft(next as Draft);
  /* What another tab could have changed under this form: this animal, as
     stored. Never the photo, nor « Carnet de santé » and the vaccination it
     completes: those are followed live, below. */
  const save = useSave({
    scope: draftKey,
    watch: (s) => {
      const stored = s.pets.find((p) => p.id === pet.id);
      if (!stored) return null;
      const { photoUrl: _photo, health: _health, vaccination: _vaccination, ...rest } = stored;
      return rest;
    },
  });
  /* A vaccine added to the record answers its question: the sheet beside it
     says so at once, with any other unsaved answer kept. */
  const vaccination = JSON.stringify(current?.vaccination ?? null);
  const seenVaccination = useRef(vaccination);
  useEffect(() => {
    if (seenVaccination.current === vaccination || !current) return;
    seenVaccination.current = vaccination;
    if (hasDraft(draftKey)) setPetDraft((prev) => ({ ...prev, vaccination: current.vaccination }) as Draft);
    else save.discard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaccination]);
  const lastAttempt = useRef<"save" | "remove">("save");
  const [nameError, setNameError] = useState<string>();
  const nameRef = useRef<HTMLInputElement>(null);
  /* Asked for from the count: the first missing answer opens. */
  const asked = useRef<string[]>([]);
  useEffect(() => {
    if (!filling || !existing) return;
    asked.current = missingAnswers(pet as Pet);
    setEditing(asked.current[0] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filling]);

  if (!openedWith) return null;

  /* The questions left after this one: an answer « je ne sais pas » is not
     asked twice, so the walk only goes forward. */
  const after = (field: string | null, of: Pet) => {
    const missing = missingAnswers(of);
    if (!field) return missing;
    const at = asked.current.indexOf(field);
    return asked.current.slice(at + 1).filter((next) => missing.includes(next));
  };
  const next = () => {
    const [following] = after(editing, pet as Pet);
    setNameError(undefined);
    setDirty(false);
    if (!following) {
      finishEdit();
      onFilled?.();
      return;
    }
    setEditing(following);
    requestAnimationFrame(() => profileRef.current
      ?.querySelector<HTMLElement>(`[data-edit-pet="${following}"]`)?.focus({ preventScroll: true }));
  };

  const finishEdit = () => {
    const trigger = profileRef.current?.querySelector<HTMLButtonElement>('[data-edit-pet][aria-expanded="true"]');
    setNameError(undefined);
    setEditing(null);
    setDirty(false);
    trigger?.focus({ preventScroll: true });
  };
  const cancel = () => {
    save.discard();
    finishEdit();
    if (filling) onFilled?.();
  };
  const submit = (force = false) => {
    lastAttempt.current = "save";
    if (!pet.name.trim()) {
      /* Within the tap: a phone opens its keyboard only then. */
      flushSync(() => {
        setNameError(t("need.pet.nameRequired"));
        setEditing("name");
      });
      nameRef.current?.focus();
      return;
    }
    /* Closes ONLY once the animal is on disk (A-02); otherwise the form
       stays filled in, with the reason and a retry. */
    if (!save.save({ type: "savePet", pet: { ...pet, name: pet.name.trim() } }, { force })) return;
    clearDraft();
    if (filling) next();
    else finishEdit();
  };

  const remove = () => {
    lastAttempt.current = "remove";
    if (!existing) return;
    /* Confirmed by the dialog, so not checked against another tab's edit —
       but still only reported done once storage agrees. */
    if (!save.save({ type: "removePet", id: existing.id }, { force: true })) return;
    clearDraft();
    onProfileRemoved();
  };
  const retry = () => (lastAttempt.current === "remove" ? remove() : submit());
  /* "Use the saved version" of an animal another tab deleted: there is no
     saved version left to show, so it goes back to the list. */
  const takeSaved = () => {
    if (id && !current) {
      clearDraft();
      onProfileRemoved();
    } else cancel();
  };

  const deleteAction = existing ? (
    /* The last thing on the page, away from « Enregistrer », and confirmed:
       it removes the animal and cannot be undone. */
    <section className="mt-8 border-t border-border py-6">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline" className="text-destructive">
            {t("pets.delete")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            {/* The SAVED name, not the draft. Renaming and then deleting
                asked "Delete Mimi?" about a record stored as "Rex". */}
            <AlertDialogTitle>
              {t("pets.deleteConfirmTitle", { name: existing.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("pets.deleteConfirmBody")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("pets.deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction destructive onClick={remove}>{t("pets.deleteConfirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  ) : undefined;

  const form = (
    <form
      id={FORM_ID}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <PetForm
        pet={pet}
        onChange={(next) => {
          setDirty(true);
          setPet(next);
          setNameError(undefined);
        }}
        nameError={nameError}
        nameRef={nameRef}
        /* Locked on an existing animal: changing species discards every
           species-specific answer, which is right while creating and
           destructive afterwards. */
        speciesLocked={Boolean(existing)}
      />
      <SaveFeedback
        className="mt-8"
        save={{ failure: save.failure, attempt: save.attempt, discard: takeSaved }}
        onRetry={retry}
        onKeepMine={() => submit(true)}
        /* A refused delete is not a refused save: it says what did not
           happen, about the animal as stored. */
        failedTitle={
          lastAttempt.current === "remove" && existing
            ? t("pets.deleteFailedTitle", { name: existing.name })
            : undefined
        }
        failedBody={lastAttempt.current === "remove" ? t("pets.deleteFailedBody") : undefined}
      />
    </form>
  );

  const values: Record<string, string | undefined> = {
    ...Object.fromEntries(petFacts(pet as Pet, t, locale).map(fact => [fact.key, fact.value])),
    name: pet.name,
    other: pet.otherCategory,
    photo: pet.photoUrl ? t("photo.previewAlt") : t("photo.none"),
    notes: needsText(pet as Pet, t) || (pet.needsStatus === "nothing" ? t("needFlow.needs.nothing") : undefined),
    vaccination: vaccinationSummary(pet as Pet, t),
    feeding: pet.care.feeding,
    medication: pet.care.treatment === "no" ? t("careDetails.treatmentNone")
      : pet.care.medication || (pet.care.treatment === "yes" ? t("careDetails.treatmentYes") : undefined),
    vet: pet.care.hasVet === "no" ? t("careDetails.vetNone") : pet.care.vet,
    emergency: pet.care.emergencyContact,
  };
  const toggle = (field: string) => {
    setEditing(active => active === field ? null : field);
    /* Another line, or none: the owner leads again. */
    if (filling) onFilled?.();
  };
  const changing = !!editing || dirty || save.restored;
  return (
    <div ref={profileRef} onKeyDown={event => {
      if (event.key === "Escape" && editing && !event.defaultPrevented) {
        event.stopPropagation();
        setEditing(null);
      }
    }}>
      <DraftNotice save={{ restored: save.restored, discard: cancel }} />
      <PetEditor.Provider value={{ active: editing, values, toggle }}>
        {form}
      </PetEditor.Provider>
      {current && <HealthRecordEditor pet={current} />}
      {deleteAction}
      <div className="action-bar" data-ground="card">
        <Disclosure open={changing} className="step-actions border-t border-border px-1 py-3">
          {/* Needs, like at creation: written needs or « Rien à signaler ». */}
          {filling && editing ? <>
            {dirty ? (
              <Button type="submit" form={FORM_ID}>{t(after(editing, pet as Pet).length ? "pets.fill.saveNext" : "pets.save")}</Button>
            ) : (
              <Button type="button" onClick={next}>{t("pets.fill.skip")}</Button>
            )}
            <Button type="button" variant="ghost" onClick={cancel}>{t("pets.fill.stop")}</Button>
          </> : <>
            <Button type="submit" form={FORM_ID}
              disabled={editing === "notes" && !needsAnswered(pet as Pet)}>{t("pets.save")}</Button>
            <Button type="button" variant="ghost" onClick={cancel}>{t("common.cancel")}</Button>
          </>}
        </Disclosure>
        {back && (
          <Disclosure open={!changing} className="step-actions border-t border-border px-1 py-3">
            <Button type="button" size="lg" onClick={back}>{t("home.animals.backToRequest")}</Button>
          </Disclosure>
        )}
      </div>
    </div>
  );
}
