import { useId, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useLiveErrors } from "@/hooks/use-live-errors";
import { HoldButton } from "@/components/shared/HoldButton";
import { DocumentBadgePlus, Pencil, ProgressIndicator } from "@/components/icons/symbols";
import { ChipGroup } from "@/components/shared/Chip";
import Disclosure, { FeedbackReveal } from "@/components/shared/Disclosure";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { FieldShell } from "@/components/shared/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_DOCUMENTS,
  MAX_ENTRIES,
  PDF_MAX_BYTES,
  asksAntiparasitic,
  datesAgree,
  recordableVaccines,
  type HealthRecord,
  type VaccineEntry,
  type VaccineId,
} from "@/data/health";
import type { Pet } from "@/data/pets";
import { discardDraft, useDraftField, useFormDraft } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { isISODate, toISODate, today } from "@/utils/dates";
import { fileToDocument } from "@/utils/health-document";

import { DocumentList, EntryList } from "./RecordLists";

/** `open`: "" closed · "new" · the id of the entry being changed. */
const CLOSED = { open: "", vaccine: "", otherName: "", givenOn: "", dueOn: "" };
type EntryDraft = typeof CLOSED;

/**
 * « Carnet de santé », on the animal's sheet (Mes animaux): the vaccines
 * received with their dates, the last antiparasitic treatment, and photos or
 * PDF of the paper record. Optional, whenever the owner wants.
 *
 * Saved on its own, item by item, from the freshest stored record — never
 * with the rest of the sheet — so a file is written once and an unfinished
 * edit elsewhere on the sheet neither blocks nor loses it.
 */
export default function HealthRecordEditor({ pet }: { pet: Pet }) {
  const { t } = useTranslation();
  const id = useId();
  const todayISO = toISODate(today());
  const record = pet.health;

  const scope = `vaccine-${pet.id}`;
  const entrySave = useSave({ scope });
  const [draft, setDraft] = useFormDraft<EntryDraft>(scope, () => ({ ...CLOSED }));
  const live = useLiveErrors<"vaccine" | "otherName">();
  const vaccine = recordableVaccines(pet.species).find((v) => v === draft.vaccine);
  const dates = { givenOn: isISODate(draft.givenOn) ? draft.givenOn : null, dueOn: isISODate(draft.dueOn) ? draft.dueOn : null };
  const missing = {
    vaccine: vaccine ? undefined : t("health.error.vaccine"),
    otherName: vaccine === "other" && !draft.otherName.trim() ? t("health.error.name") : undefined,
  };
  /* Two dates that cannot both be true are said as they are chosen; what is
     only missing waits for the entry to be saved. */
  const wrongDate = {
    givenOn: dates.givenOn && dates.givenOn > todayISO ? t("health.error.future") : undefined,
    dueOn: !(dates.givenOn && dates.givenOn > todayISO) && !datesAgree(dates) ? t("health.error.order") : undefined,
  };
  const entryErrors = { ...live.shown(missing), ...wrongDate };
  const addRef = useRef<HTMLButtonElement>(null);

  const dateScope = `parasite-${pet.id}`;
  const dateSave = useSave({ scope: dateScope });
  const [treatedOn, setTreatedOn] = useDraftField(dateScope, "date", () => record.antiparasiticOn ?? "");

  const documentSave = useSave();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const write = (save: ReturnType<typeof useSave>, change: (stored: HealthRecord) => HealthRecord) =>
    save.save((base) => {
      const stored = base.pets.find((p) => p.id === pet.id);
      return stored ? { type: "saveHealth", petId: pet.id, health: change(stored.health) } : null;
    });

  const closeForm = () => {
    live.forget();
    discardDraft(scope);
    addRef.current?.focus({ preventScroll: true });
  };
  const edit = (entry: VaccineEntry) => {
    live.forget();
    setDraft({ open: entry.id, vaccine: entry.vaccine, otherName: entry.otherName, givenOn: entry.givenOn ?? "", dueOn: entry.dueOn ?? "" });
  };
  const patch = (next: Partial<EntryDraft>) => {
    setDraft((prev) => ({ ...prev, ...next }));
  };

  const saveEntry = () => {
    live.ask(["vaccine", "otherName"]);
    if (!vaccine || missing.otherName || wrongDate.givenOn || wrongDate.dueOn) return;
    const entry: VaccineEntry = {
      id: draft.open === "new" ? `vac-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` : draft.open,
      vaccine,
      otherName: vaccine === "other" ? draft.otherName.trim() : "",
      ...dates,
    };
    const saved = write(entrySave, (stored) => ({
      ...stored,
      entries: stored.entries.some((e) => e.id === entry.id) ? stored.entries.map((e) => (e.id === entry.id ? entry : e)) : [...stored.entries, entry],
    }));
    if (saved) closeForm();
  };
  const removeEntry = () => {
    if (write(entrySave, (stored) => ({ ...stored, entries: stored.entries.filter((e) => e.id !== draft.open) }))) closeForm();
  };

  const saveDate = () => {
    if (treatedOn > todayISO) return;
    write(dateSave, (stored) => ({ ...stored, antiparasiticOn: isISODate(treatedOn) ? treatedOn : null }));
  };

  const addFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setFileError(null);
    const result = await fileToDocument(file);
    if (!input.current) return;
    setBusy(false);
    if ("reason" in result) return setFileError(t(`health.error.file.${result.reason}`, { size: Math.round(PDF_MAX_BYTES / 1000) }));
    write(documentSave, (stored) => ({ ...stored, documents: [...stored.documents, result.document].slice(0, MAX_DOCUMENTS) }));
  };

  const full = record.documents.length >= MAX_DOCUMENTS;
  const treatedLater = treatedOn > todayISO;

  return (
    <section aria-labelledby={`${id}-title`} data-health-record="" className="pt-6">
      <h2 id={`${id}-title`} className="text-title font-semibold text-foreground">{t("health.title")}</h2>
      <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">{t("health.intro")}</p>

      <h3 className="mt-5 text-ui font-semibold text-foreground">{t("health.vaccines")}</h3>
      {record.entries.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{t("health.noVaccine")}</p>
      ) : (
        <EntryList
          entries={record.entries}
          action={(entry, name) => (
            <Button type="button" size="icon" variant="ghost" className="shrink-0 text-primary" aria-label={t("health.edit", { name })}
              aria-expanded={draft.open === entry.id} aria-controls={`${id}-entry`} onClick={() => edit(entry)}>
              <Pencil aria-hidden="true" />
            </Button>
          )}
        />
      )}
      {record.entries.length < MAX_ENTRIES && (
        <Button ref={addRef} type="button" variant="surface" className="mt-3" aria-expanded={draft.open === "new"} aria-controls={`${id}-entry`}
          onClick={() => (draft.open === "new" ? closeForm() : (live.forget(), setDraft({ ...CLOSED, open: "new" })))}>
          <Plus aria-hidden="true" />
          {t("health.addVaccine")}
        </Button>
      )}
      <Disclosure id={`${id}-entry`} open={draft.open !== ""} className="-mx-1 px-1 pb-1 pt-5">
        <DraftNotice className="mb-4 mt-0" save={entrySave} />
        <form
          noValidate
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            saveEntry();
          }}
        >
          <FieldShell label={t("health.which")} error={entryErrors.vaccine}>
            {({ labelId, describedBy }) => (
              <ChipGroup<VaccineId>
                labelledBy={labelId}
                describedBy={describedBy}
                value={recordableVaccines(pet.species).find((v) => v === draft.vaccine) ?? null}
                onChange={(vaccine) => patch({ vaccine })}
                options={recordableVaccines(pet.species).map((v) => ({ value: v, label: t(`vaccination.vaccine.${v}`) }))}
              />
            )}
          </FieldShell>
          {draft.vaccine === "other" && (
            <FieldShell label={t("health.otherName")} error={entryErrors.otherName}>
              {({ id: field, describedBy, invalid }) => (
                <Input id={field} maxLength={60} autoComplete="off" value={draft.otherName} aria-describedby={describedBy} aria-invalid={invalid || undefined}
                  onChange={(e) => patch({ otherName: e.target.value })} />
              )}
            </FieldShell>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <FieldShell label={t("health.givenLabel")} error={entryErrors.givenOn}>
              {({ id: field, describedBy, invalid }) => (
                <Input id={field} type="date" max={todayISO} value={draft.givenOn} aria-describedby={describedBy} aria-invalid={invalid || undefined}
                  onChange={(e) => patch({ givenOn: e.target.value })} />
              )}
            </FieldShell>
            <FieldShell label={t("health.dueLabel")} error={entryErrors.dueOn}>
              {({ id: field, describedBy, invalid }) => (
                <Input id={field} type="date" value={draft.dueOn} aria-describedby={describedBy} aria-invalid={invalid || undefined}
                  onChange={(e) => patch({ dueOn: e.target.value })} />
              )}
            </FieldShell>
          </div>
          <SaveFeedback save={entrySave} onRetry={saveEntry} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit">{t("health.saveVaccine")}</Button>
            <Button type="button" variant="ghost" onClick={closeForm}>{t("common.cancel")}</Button>
            {/* Gone at once, with no dialog behind it: it is held. */}
            {draft.open !== "new" && (
              <HoldButton type="button" className="sm:ms-auto" onClick={removeEntry}>
                {t("health.remove")}
              </HoldButton>
            )}
          </div>
        </form>
      </Disclosure>

      {asksAntiparasitic(pet.species) && (
        <form
          noValidate
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            saveDate();
          }}
        >
          <FieldShell label={t("health.antiparasitic")} help={t("health.antiparasiticHelp")} error={treatedLater ? t("health.error.future") : undefined}>
            {({ id: field, describedBy, invalid }) => (
              <div className="flex flex-wrap items-center gap-2">
                <Input id={field} type="date" max={todayISO} className="w-full sm:w-56" value={treatedOn} aria-describedby={describedBy}
                  aria-invalid={invalid || undefined} onChange={(e) => setTreatedOn(e.target.value)} />
                {treatedOn !== (record.antiparasiticOn ?? "") && (
                  <Button type="submit" variant="surface" disabled={treatedLater}>{t("health.saveDate")}</Button>
                )}
              </div>
            )}
          </FieldShell>
          <SaveFeedback save={dateSave} onRetry={saveDate} />
        </form>
      )}

      <h3 className="mt-6 text-ui font-semibold text-foreground">{t("health.documents")}</h3>
      <p id={`${id}-files`} className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
        {t("health.documentsHelp", { max: MAX_DOCUMENTS, size: Math.round(PDF_MAX_BYTES / 1000) })}
      </p>
      {record.documents.length > 0 && (
        <DocumentList
          documents={record.documents}
          action={(doc, name) => (
            <Button type="button" size="icon" variant="ghost" className="shrink-0 text-destructive" aria-label={t("health.removeDocument", { name })}
              onClick={() => write(documentSave, (stored) => ({ ...stored, documents: stored.documents.filter((d) => d.id !== doc.id) }))}>
              <Trash2 aria-hidden="true" />
            </Button>
          )}
        />
      )}
      {!full && (
        <Button type="button" variant="surface" className="mt-3" disabled={busy} aria-describedby={`${id}-files`} onClick={() => input.current?.click()}>
          {busy ? <ProgressIndicator className="symbol-spin" aria-hidden="true" /> : <DocumentBadgePlus aria-hidden="true" />}
          {t(busy ? "photo.preparing" : "health.addDocument")}
        </Button>
      )}
      {!full && <p className="mt-2 text-xs text-muted-foreground">{t("photo.reduction")}</p>}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          void addFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <FeedbackReveal>
        {fileError && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{fileError}</p>}
      </FeedbackReveal>
      <SaveFeedback save={documentSave} onRetry={() => input.current?.click()} />
    </section>
  );
}
