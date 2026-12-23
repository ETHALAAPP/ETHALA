import { PetEditor } from "@/components/owner/pet-editor-context";
import { needsText, petFacts } from "@/components/request/pet-facts";
import { useAppLocale } from "@/hooks/use-locale";
import Disclosure from "@/components/shared/Disclosure";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import HealthRecordEditor from "@/components/health/HealthRecordEditor";
import { vaccinationSummary } from "@/components/health/vaccination-text";
import PetForm from "@/components/owner/PetForm";
import FlowScreen from "@/components/shared/FlowScreen";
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
import { emptyPet, needsAnswered, restorePet, type Pet } from "@/data/pets";
import { hasDraft, useFormDraft } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { cameFromRequest, requestSearchOf, sitterIdFromRequestPath, withPet } from "@/data/request-draft";
import { useDemo } from "@/state/demo/context";
import { sameOriginPath } from "@/utils/safe-path";

const FORM_ID = "pet-edit";

/**
 * Edit a saved animal. Legacy creation links open the My animals panel.
 *
 * Draft state is local and only committed on submit, so abandoning half an edit
 * leaves the saved animal exactly as it was.
 *
 * FROM A REQUEST (Audit 1.3 LOT 01). Opened from "Votre demande à Amina", the
 * screen carries that request's URL as `next` and goes back to it — to the
 * same sitter, with the animal just saved selected — instead of to My pets.
 * When the entry behind this one IS that summary, saving pops history rather
 * than pushing a second copy, so Back from the summary still means "the
 * profile", not "the same request with nothing selected". The selection
 * travels as a one-shot hand-off in the demo state (`handoffPet`).
 *
 * Key the editor by id so two animals can never share a form instance.
 */
export default function PetEdit() {
  const { id } = useParams();
  const [params] = useSearchParams();
  if (!id) {
    const next = sameOriginPath(params.get("next"));
    const sitterId = sitterIdFromRequestPath(next);
    const state = sitterId && next ? {
      bookingOrigin: { sitterId, search: requestSearchOf(next) }, legacyRequest: true,
    } : null;
    return <Navigate replace to="/?panel=add" state={state} />;
  }
  return <PetEditScreen key={id} id={id} />;
}

type InlineEdit = {
  sitterId: string;
  onDone: (id: string | null) => void;
};

/** The same saved-pet editor, either a full route or inside a request. */
export function PetEditScreen({ id, inline, onProfileRemoved }: {
  id: string;
  inline?: InlineEdit;
  onProfileRemoved?: () => void;
}) {
  const locale = useAppLocale();
  const [editing, setEditing] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { state, dispatch } = useDemo();

  const current = state.pets.find((p) => p.id === id) ?? null;
  /* The animal as it was when this screen opened. Another tab can delete or
     change it while this one is being edited (Audit 1.3.1 A-19); the form
     stays on what the visitor was editing, and saving then asks instead of
     silently resurrecting or overwriting it. */
  const [openedWith] = useState(current);
  const existing = current ?? openedWith;

  /* Where to return — honoured ONLY when it is a request summary, the one
     screen that links here with it. Any other `next` (a hand-made
     `?next=/owner/pets/new`, say) is ignored: this screen can save an animal,
     and must not be steerable into a flow where saving lands somewhere it
     was not built for. Parsed with the browser's own URL parser (see
     `sameOriginPath`). */
  const candidateNext = sameOriginPath(searchParams.get("next"));
  const requestSitter = inline?.sitterId ?? sitterIdFromRequestPath(candidateNext);
  const next = requestSitter ? candidateNext : null;

  // A stale id redirects below. Never mint a new id in the editor.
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

  /* A pet id that names nothing — a stale bookmark, a deleted animal, a
     hand-edited URL — goes back to the list rather than rendering an empty
     form that would silently create a second animal on save. */
  if (!openedWith) return inline ? null : <Navigate to={next ?? "/owner/pets"} replace />;

  /* Back to where this screen was opened from. */
  const leave = (selectPetId: string | null) => {
    if (inline) return inline.onDone(selectPetId);
    if (next && requestSitter) {
      if (selectPetId) {
        dispatch({
          type: "handoffPet",
          sitterId: requestSitter,
          search: requestSearchOf(next),
          petId: selectPetId,
        });
      }
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (cameFromRequest(location.state) && idx > 0) navigate(-1);
      else navigate(withPet(next, selectPetId), { replace: true });
      return;
    }
    navigate(next ?? "/owner/pets", { replace: true });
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
  };
  const submit = (force = false) => {
    lastAttempt.current = "save";
    if (!pet.name.trim()) {
      setNameError(t("need.pet.nameRequired"));
      if (onProfileRemoved) {
        setEditing("name");
        requestAnimationFrame(() => nameRef.current?.focus());
      } else nameRef.current?.focus();
      return;
    }
    /* Leaves ONLY once the animal is on disk (A-02); otherwise the form
       stays filled in, with the reason and a retry. */
    if (!save.save({ type: "savePet", pet: { ...pet, name: pet.name.trim() } }, { force })) return;
    clearDraft();
    if (onProfileRemoved) return finishEdit();
    leave(pet.id);
  };

  const remove = () => {
    lastAttempt.current = "remove";
    if (!existing) return;
    /* Confirmed by the dialog, so not checked against another tab's edit —
       but still only reported done once storage agrees. */
    if (!save.save({ type: "removePet", id: existing.id }, { force: true })) return;
    clearDraft();
    if (onProfileRemoved) return onProfileRemoved();
    leave(null);
  };
  const retry = () => (lastAttempt.current === "remove" ? remove() : submit());
  /* "Use the saved version" of an animal another tab deleted: there is no
     saved version left to show, so it goes back to the list. */
  const takeSaved = () => {
    if (id && !current) {
      clearDraft();
      if (inline) inline.onDone(null);
      else navigate(next ?? "/owner/pets", { replace: true });
    } else if (onProfileRemoved) cancel();
    else save.discard();
  };

  const deleteAction = existing ? (
    /* Confirmed, because it removes the animal and cannot be undone —
       and because the row that opens it sits beside the save button. */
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
          if (onProfileRemoved) setDirty(true);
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

  if (onProfileRemoved) {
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
    const toggle = (field: string) => setEditing(active => active === field ? null : field);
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
        <div className="py-6">{deleteAction}</div>
        <div className="sticky bottom-0 z-10 bg-card">
          <Disclosure open={!!editing || dirty || save.restored} className="flex flex-wrap gap-2 border-t border-border px-1 py-3">
            {/* Needs, like at creation: written needs or « Rien à signaler ». */}
            <Button type="submit" form={FORM_ID}
              disabled={editing === "notes" && !needsAnswered(pet as Pet)}>{t("pets.save")}</Button>
            <Button type="button" variant="ghost" onClick={cancel}>{t("common.cancel")}</Button>
          </Disclosure>
        </div>
      </div>
    );
  }

  if (inline) return (
    <div>
      <DraftNotice save={save} />
      {form}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 bg-card py-3">
        <Button type="submit" form={FORM_ID} disabled={!pet.name.trim()} className="flex-1">{t("pets.save")}</Button>
        <Button variant="ghost" onClick={() => inline.onDone(null)}>{t("common.cancel")}</Button>
      </div>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {pet.name || t("pets.editTitle")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <FlowScreen
        backTo={next ?? "/owner/pets"}
        wide
        title={pet.name || t("pets.editTitle")}
        headerExtra={<DraftNotice save={save} />}
        action={
          <Button type="submit" form={FORM_ID} size="lg">
            {t("pets.save")}
          </Button>
        }
        secondaryAction={deleteAction}
      >
        {form}
        {current && (
          <div className="surface mt-4 px-5 pb-6 md:px-6">
            <HealthRecordEditor pet={current} />
          </div>
        )}
      </FlowScreen>
    </>
  );
}
