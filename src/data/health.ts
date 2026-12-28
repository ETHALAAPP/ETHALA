import { isHealthRef } from "./media-reference";
/* ---------------------------------------------------------------------------
   VACCINATION AND HEALTH RECORD (« Carnet de santé ») — the owner's own
   declarations about their animal's health.

   TWO LAYERS, KEPT APART.

     declaration  the mandatory yes / no answers given when the animal is
                  created (`Vaccination`): rabies, and the other vaccines;
     record       what the owner adds later if they wish (`HealthRecord`):
                  the vaccines received with their dates, the last
                  antiparasitic treatment, and photos or PDF of the paper
                  record.

   NOTHING HERE IS VERIFIED. A « yes » is what the owner said, a document is
   a file the owner chose: neither is checked by anyone, no screen may word
   either as « verified », and none of it draws a trust badge.

   ONLY RELEVANT QUESTIONS. The questions depend on the species
   (`asksRabies`, `complementaryVaccines`): a fish owner is asked nothing. A
   species outside the lists is « not concerned », which is different from
   « not answered ». An animal saved before this existed reads « not
   answered » — a migration never declares a vaccination.

   WHAT A SITTER SEES. Before a care is confirmed, `SharedHealth` only: the
   reminder dates, whether a proof exists, the date of the antiparasitic
   treatment and whether a treatment has to be given. Never the documents,
   never the treatment itself. The record opens with the confirmed care and
   closes with it (`care-access.ts`).
   ------------------------------------------------------------------------ */

import { isISODate } from "@/utils/dates";
import type { Declared, Pet, SharedPet } from "./pets";
import type { PetCategory } from "./types";

/* -------------------------------------------------------------- vaccines */

export type OtherVaccineId =
  | "distemper"
  | "hepatitis"
  | "parvovirus"
  | "leptospirosis"
  | "kennelCough"
  | "leishmaniasis"
  | "panleukopenia"
  | "herpesCalici"
  | "felv"
  | "chlamydia"
  | "myxomatosis"
  | "rhd"
  /* « Je ne sais pas lesquels »: vaccinated, but the owner cannot name them.
     An honest answer in the list, never read as a named vaccine. */
  | "unspecified";
/** `other` is a vaccine the owner names themselves, in the record only. */
export type VaccineId = "rabies" | OtherVaccineId | "other";

const RABIES_SPECIES: readonly PetCategory[] = ["dog", "cat", "ferret"];

const COMPLEMENTARY: Partial<Record<PetCategory, readonly OtherVaccineId[]>> = {
  dog: ["distemper", "hepatitis", "parvovirus", "leptospirosis", "kennelCough", "leishmaniasis"],
  cat: ["panleukopenia", "herpesCalici", "felv", "chlamydia"],
  rabbit: ["myxomatosis", "rhd"],
  ferret: ["distemper"],
};

export const asksRabies = (species: PetCategory): boolean => RABIES_SPECIES.includes(species);

/** The other vaccines given to this species; empty when none is usual. */
export const complementaryVaccines = (species: PetCategory): readonly OtherVaccineId[] => COMPLEMENTARY[species] ?? [];

/** Whether ETHALA asks anything about this species' vaccination. */
export const vaccinationConcerns = (species: PetCategory): boolean =>
  asksRabies(species) || complementaryVaccines(species).length > 0;

/** External parasites are treated on mammals that go out or live with others. */
const ANTIPARASITIC_SPECIES: readonly PetCategory[] = ["dog", "cat", "rabbit", "ferret"];
export const asksAntiparasitic = (species: PetCategory): boolean => ANTIPARASITIC_SPECIES.includes(species);

/** A treatment lasts one to three months: an older one is to be confirmed. */
export const ANTIPARASITIC_DAYS = 92;

/* ----------------------------------------------------------- declaration */

export type Vaccination = {
  rabies: Declared;
  others: Declared;
  /** Which ones, when `others` is yes. */
  otherIds: OtherVaccineId[];
};

export const EMPTY_VACCINATION: Vaccination = Object.freeze({ rabies: "unknown", others: "unknown", otherIds: [] });

/** Every question that applies to this species has its answer. */
export function vaccinationAnswered(species: PetCategory, v: Vaccination): boolean {
  if (asksRabies(species) && v.rabies === "unknown") return false;
  if (complementaryVaccines(species).length === 0) return true;
  return v.others === "no" || (v.others === "yes" && v.otherIds.length > 0);
}

/* ---------------------------------------------------------------- record */

export type VaccineEntry = {
  id: string;
  vaccine: VaccineId;
  /** The owner's own name for it, when `vaccine` is `other`. */
  otherName: string;
  /** ISO dates, or null when the owner did not give them. */
  givenOn: string | null;
  dueOn: string | null;
};

export const DOCUMENT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** A file the owner chose. It stays in this browser: there is no server. */
export type HealthDocument = {
  id: string;
  name: string;
  type: DocumentType;
  dataUrl: string;
  addedAt: string;
};

export type HealthRecord = {
  entries: VaccineEntry[];
  documents: HealthDocument[];
  /** The last antiparasitic treatment, when given. */
  antiparasiticOn: string | null;
};

export const EMPTY_HEALTH: HealthRecord = Object.freeze({ entries: [], documents: [], antiparasiticOn: null });

/* The whole app lives in one browser record of about five million
   characters, so a document is bounded. Said on the screen before choosing. */
export const MAX_DOCUMENTS = 4;
export const PDF_MAX_BYTES = 700_000;
export const DOCUMENT_MAX_CHARS = 980_000;
export const MAX_ENTRIES = 30;

/** Is this date after that one? The two dates of an entry must agree. */
export const datesAgree = (entry: Pick<VaccineEntry, "givenOn" | "dueOn">): boolean =>
  !entry.givenOn || !entry.dueOn || entry.dueOn > entry.givenOn;

/** An entry worth keeping: a named vaccine and coherent dates. */
export function entryValid(entry: VaccineEntry, todayISO: string): boolean {
  if (entry.vaccine === "other" && !entry.otherName.trim()) return false;
  if (entry.givenOn && entry.givenOn > todayISO) return false;
  return datesAgree(entry);
}

/** The vaccines that can be recorded for this species. */
export const recordableVaccines = (species: PetCategory): VaccineId[] => [
  ...(asksRabies(species) ? (["rabies"] as const) : []),
  ...complementaryVaccines(species),
  "other",
];

/**
 * The declaration, brought in line with the record: a vaccine written in the
 * record was received, so its question reads « yes ». Never the other way —
 * removing an entry withdraws a date, not the answer.
 */
export function reconcileVaccination(species: PetCategory, v: Vaccination, record: HealthRecord): Vaccination {
  const listed = complementaryVaccines(species);
  const recorded = record.entries.map((e) => e.vaccine).filter((id): id is OtherVaccineId => (listed as readonly string[]).includes(id));
  const rabies = asksRabies(species) && record.entries.some((e) => e.vaccine === "rabies") ? "yes" : v.rabies;
  if (recorded.length === 0) return rabies === v.rabies ? v : { ...v, rabies };
  const named = new Set<OtherVaccineId>([...(v.others === "yes" ? v.otherIds : []), ...recorded]);
  named.delete("unspecified");
  return { rabies, others: "yes", otherIds: listed.filter((id) => named.has(id)) };
}

/* --------------------------------------------- what a sitter is shown */

/** The part of the record a sitter needs BEFORE deciding. No document. */
export type SharedHealth = {
  rabiesDueOn: string | null;
  /** The reminder date of each other vaccine that has one. */
  otherDue: { vaccine: OtherVaccineId; dueOn: string }[];
  /** The owner added at least one document. Not a verification of it. */
  hasDocument: boolean;
  antiparasiticOn: string | null;
  /** Whether a treatment has to be given during the care — not which one. */
  treatment: Declared;
};

/** The reminder that counts for a vaccine: the one of its latest entry. */
function reminderOf(entries: readonly VaccineEntry[], vaccine: VaccineId): string | null {
  const latest = entries
    .filter((e) => e.vaccine === vaccine)
    .sort((a, b) => (a.givenOn ?? a.dueOn ?? "").localeCompare(b.givenOn ?? b.dueOn ?? ""))
    .at(-1);
  return latest?.dueOn ?? null;
}

/** A reminder that has passed, unless the same vaccine was given since. */
export function entryOverdue(entries: readonly VaccineEntry[], entry: VaccineEntry, todayISO: string): boolean {
  if (!entry.dueOn || entry.dueOn >= todayISO) return false;
  return !entries.some(
    (e) => e.id !== entry.id && e.vaccine === entry.vaccine && e.otherName === entry.otherName && (e.givenOn ?? "") > (entry.givenOn ?? ""),
  );
}

export function shareHealth(pet: Pick<Pet, "species" | "health" | "care">): SharedHealth {
  const { entries, documents, antiparasiticOn } = pet.health;
  return {
    rabiesDueOn: asksRabies(pet.species) ? reminderOf(entries, "rabies") : null,
    otherDue: complementaryVaccines(pet.species).flatMap((vaccine) => {
      const dueOn = reminderOf(entries, vaccine);
      return dueOn ? [{ vaccine, dueOn }] : [];
    }),
    hasDocument: documents.length > 0,
    antiparasiticOn,
    treatment: pet.care.treatment,
  };
}

/** The owner's own animal and the copy a sitter reads give the same answer. */
export function healthOf(pet: Pet | SharedPet): SharedHealth {
  return "shared" in pet ? pet.shared : shareHealth(pet);
}

export type VaccineState = "yes" | "overdue" | "no" | "unknown";

/** What to show about an animal's vaccination, today. `null` means the
    question does not apply to the species: nothing is drawn. */
export type VaccinationView = {
  rabies: VaccineState | null;
  others: VaccineState | null;
  otherIds: OtherVaccineId[];
  /** The other vaccines whose reminder date has passed. */
  overdue: OtherVaccineId[];
};

export function vaccinationView(pet: Pet | SharedPet, todayISO: string): VaccinationView {
  const health = healthOf(pet);
  const { rabies, others, otherIds } = pet.vaccination;
  const overdue = health.otherDue.filter((r) => r.dueOn < todayISO).map((r) => r.vaccine);
  const rabiesLate = rabies === "yes" && health.rabiesDueOn !== null && health.rabiesDueOn < todayISO;
  return {
    rabies: asksRabies(pet.species) ? (rabiesLate ? "overdue" : rabies) : null,
    others: complementaryVaccines(pet.species).length > 0 ? (others === "yes" && overdue.length > 0 ? "overdue" : others) : null,
    otherIds,
    overdue,
  };
}

/** Under this age, in months, an animal cannot be vaccinated against rabies. */
const RABIES_FROM_MONTHS = 3;
/** Rabies vaccination is a legal matter for these two. */
const REGULATED_RABIES: readonly PetCategory[] = ["dog", "cat"];

export function tooYoungForRabies({ ageInfo: age }: Pet | SharedPet): boolean {
  return Boolean(age) && age!.status !== "unknown" && age!.years * 12 + age!.months < RABIES_FROM_MONTHS;
}

/** Declared not vaccinated although the law asks for it: no care is published,
    sent or confirmed for this animal, whatever a sitter requires. */
export function rabiesForbidsCare(pet: Pet | SharedPet): boolean {
  return REGULATED_RABIES.includes(pet.species) && pet.vaccination.rabies === "no" && !tooYoungForRabies(pet);
}

/* --------------------------------------------------------------- storage */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const declared = (value: unknown): Declared => (value === "yes" || value === "no" ? value : "unknown");
const dateOrNull = (value: unknown): string | null => (typeof value === "string" && isISODate(value) ? value : null);

const KNOWN: ReadonlySet<string> = new Set([...Object.values(COMPLEMENTARY).flat(), "unspecified"]);
const isOther = (value: unknown): value is OtherVaccineId => typeof value === "string" && KNOWN.has(value);
/** A vaccine of this species' own list (or « I don't know which »). */
const forSpecies = (species: PetCategory, value: unknown): value is OtherVaccineId =>
  isOther(value) && (value === "unspecified" || complementaryVaccines(species).includes(value));

/** Out of untrusted storage. Anything missing is « not answered ». */
export function restoreVaccination(value: unknown, species: PetCategory): Vaccination {
  if (!isRecord(value)) return EMPTY_VACCINATION;
  const others = complementaryVaccines(species).length > 0 ? declared(value.others) : "unknown";
  return {
    rabies: asksRabies(species) ? declared(value.rabies) : "unknown",
    others,
    otherIds:
      others === "yes" && Array.isArray(value.otherIds)
        ? [...new Set(value.otherIds.filter((id): id is OtherVaccineId => forSpecies(species, id)))]
        : [],
  };
}

/** Only a health record reference or a bounded legacy file of the declared type. */
export function restoreDocument(value: unknown): HealthDocument | null {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id) return null;
  const type = DOCUMENT_TYPES.find((t) => t === value.type);
  if (!type || typeof value.dataUrl !== "string") return null;
  if ((!isHealthRef(value.dataUrl) && !value.dataUrl.startsWith(`data:${type};base64,`)) || value.dataUrl.length > DOCUMENT_MAX_CHARS) return null;
  return {
    id: value.id,
    name: typeof value.name === "string" ? value.name.slice(0, 80) : "",
    type,
    dataUrl: value.dataUrl,
    addedAt: typeof value.addedAt === "string" ? value.addedAt : "",
  };
}

export function restoreHealth(value: unknown, species: PetCategory): HealthRecord {
  if (!isRecord(value)) return EMPTY_HEALTH;
  const entries = (Array.isArray(value.entries) ? value.entries : []).flatMap((raw): VaccineEntry[] => {
    if (!isRecord(raw) || typeof raw.id !== "string" || !raw.id) return [];
    const vaccine: VaccineId | null =
      raw.vaccine === "other" || (raw.vaccine === "rabies" && asksRabies(species))
        ? raw.vaccine
        : forSpecies(species, raw.vaccine)
          ? raw.vaccine
          : null;
    if (!vaccine) return [];
    const entry = {
      id: raw.id,
      vaccine,
      otherName: vaccine === "other" && typeof raw.otherName === "string" ? raw.otherName.slice(0, 60) : "",
      givenOn: dateOrNull(raw.givenOn),
      dueOn: dateOrNull(raw.dueOn),
    };
    return datesAgree(entry) ? [entry] : [{ ...entry, dueOn: null }];
  });
  return {
    entries: entries.slice(0, MAX_ENTRIES),
    documents: (Array.isArray(value.documents) ? value.documents : [])
      .map(restoreDocument)
      .filter((d): d is HealthDocument => d !== null)
      .slice(0, MAX_DOCUMENTS),
    antiparasiticOn: dateOrNull(value.antiparasiticOn),
  };
}

export function restoreSharedHealth(value: unknown, species: PetCategory): SharedHealth {
  const raw = isRecord(value) ? value : {};
  return {
    rabiesDueOn: asksRabies(species) ? dateOrNull(raw.rabiesDueOn) : null,
    otherDue: (Array.isArray(raw.otherDue) ? raw.otherDue : []).flatMap((r) => {
      const dueOn = isRecord(r) ? dateOrNull(r.dueOn) : null;
      return isRecord(r) && dueOn && forSpecies(species, r.vaccine) ? [{ vaccine: r.vaccine, dueOn }] : [];
    }),
    hasDocument: raw.hasDocument === true,
    antiparasiticOn: dateOrNull(raw.antiparasiticOn),
    treatment: declared(raw.treatment),
  };
}
