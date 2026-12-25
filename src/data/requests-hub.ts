import { awaitingReplyFrom } from "@/data/clarification";
import { canConfirmCompletion } from "@/data/care-completion";
import { isPast, proposalAwaitsOwner, requestAwaitsSitter, type CarePost, type Proposal } from "@/data/publications";
import type { CareRequest, CareType, DateRange, PetCategory } from "@/data/types";

/* ---------------------------------------------------------------------------
   DEMANDES — the Care Hub's reading of the stored records (ETHALA, Demandes
   redesign). Nothing here is stored and nothing here invents a status: every
   section, every bar of the calendar and the next deadline are derived from
   the same requests, posts and proposals the rest of the app reads, with the
   same rules (`requestAwaitsSitter`, `proposalAwaitsOwner`, the completion).

   A reference names what a card or a calendar bar opens: a direct request,
   a published request, or a proposal (the sitter's own).
   ------------------------------------------------------------------------ */

export type HubRef = { kind: "request" | "post" | "proposal"; id: string };

export const refKey = (ref: HubRef) => `${ref.kind}:${ref.id}`;

export function parseRef(value: string | null | undefined): HubRef | null {
  const match = value ? /^(request|post|proposal):(.+)$/.exec(value) : null;
  return match ? { kind: match[1] as HubRef["kind"], id: match[2] } : null;
}

/* ------------------------------------------------------------- sections */

/** The owner's Reçues: proposals on their published requests. Nothing waits
    on the sitter once they proposed, so there is no middle section. */
export function ownerInbox(proposals: readonly Proposal[], postOf: (id: string) => CarePost | null, todayISO: string) {
  const toDecide = proposals.filter((p) => proposalAwaitsOwner(p, postOf(p.postId), todayISO));
  const history = proposals.filter((p) => !toDecide.includes(p) && p.status !== "accepted");
  return { toDecide, waiting: [] as Proposal[], history };
}

/** The sitter's Reçues: direct requests to their profile. A question the
    sitter asked moves a request to « waiting for the owner ». */
export function sitterInbox(requests: readonly CareRequest[], todayISO: string) {
  const live = requests.filter((r) => requestAwaitsSitter(r, todayISO));
  const waiting = live.filter((r) => awaitingReplyFrom(r) === "owner");
  const toDecide = live.filter((r) => !waiting.includes(r));
  const history = requests.filter((r) => !live.includes(r) && r.status !== "accepted");
  return { toDecide, waiting, history };
}

/** The owner's Envoyées. A direct request with a question for the owner
    comes first; a published request with proposals waiting comes first. */
export function ownerOutbox(
  direct: readonly CareRequest[],
  posts: readonly CarePost[],
  proposals: readonly Proposal[],
  todayISO: string,
) {
  const liveDirect = direct
    .filter((r) => requestAwaitsSitter(r, todayISO))
    .sort((a, b) => Number(awaitingReplyFrom(b) === "owner") - Number(awaitingReplyFrom(a) === "owner"));
  const waitingOn = (post: CarePost) => proposals.filter((p) => p.postId === post.id && proposalAwaitsOwner(p, post, todayISO)).length;
  const livePosts = posts
    .filter((p) => p.status === "open" && !isPast(p.dates, todayISO))
    .sort((a, b) => Number(waitingOn(b) > 0) - Number(waitingOn(a) > 0));
  const history = [
    ...direct.filter((r) => !liveDirect.includes(r) && r.status !== "accepted"),
    ...posts.filter((p) => !livePosts.includes(p) && p.status !== "accepted"),
  ];
  return { direct: liveDirect, posts: livePosts, history };
}

/** The sitter's Envoyées: their proposals, the live ones first. */
export function sitterOutbox(proposals: readonly Proposal[], postOf: (id: string) => CarePost | null, todayISO: string) {
  const live = proposals.filter((p) => p.status === "pending" && !isPast(postOf(p.postId)?.dates ?? { start: "", end: "" }, todayISO) && postOf(p.postId) !== null);
  const history = proposals.filter((p) => !live.includes(p) && p.status !== "accepted");
  return { live, history };
}

/** One accepted arrangement, whichever way it was made. */
export type Arrangement = {
  ref: HubRef;
  dates: DateRange;
  completion: CareRequest["completion"];
  /** The owner may confirm it took place now (`canConfirmCompletion`). */
  confirmable: boolean;
};

/**
 * Validées: what is expected of the person, what is under way, what is
 * coming, what was confirmed — then the cancelled history. « Effectuée »
 * comes only from the owner's stored confirmation, never from the dates: an
 * accepted care whose dates have passed without it stays « en cours » (the
 * owner, who can confirm it, finds it under « Actions attendues »).
 */
export function careOrganisation<T extends Arrangement>(items: readonly T[], cancelled: readonly T[], todayISO: string, side: "owner" | "sitter") {
  const actions = side === "owner" ? items.filter((a) => !a.completion && a.confirmable) : [];
  const done = items.filter((a) => a.completion);
  const rest = items.filter((a) => !a.completion && !actions.includes(a));
  const ongoing = rest.filter((a) => a.dates.start <= todayISO);
  const upcoming = rest.filter((a) => a.dates.start > todayISO).sort((a, b) => a.dates.start.localeCompare(b.dates.start));
  return { actions, ongoing, upcoming, done, cancelled: [...cancelled] };
}

export function requestArrangement(request: CareRequest, todayISO: string): Arrangement {
  return {
    ref: { kind: "request", id: request.id },
    dates: request.dates,
    completion: request.completion,
    confirmable: canConfirmCompletion(request, todayISO),
  };
}

export function postArrangement(post: CarePost, accepted: Proposal | null, todayISO: string): Arrangement {
  return {
    ref: { kind: "post", id: post.id },
    dates: post.dates,
    completion: post.completion,
    confirmable: accepted?.status === "accepted" && canConfirmCompletion(post, todayISO),
  };
}

/* ------------------------------------------------------------- calendar */

export type CalendarTone = "pending" | "validated";

export type CalendarEntry = {
  ref: HubRef;
  petName: string;
  species: PetCategory;
  petId: string | null;
  careType: CareType;
  dates: DateRange;
  /** Requested dates (waiting for an answer) or an accepted care. */
  tone: CalendarTone;
};

/**
 * The periods worth a place on the calendar: requested dates still waiting
 * for an answer, and accepted cares (confirmed or not). Drafts are never
 * records, so they never appear. A proposal on a post that is itself listed
 * is the same care: it is drawn once, as the post.
 */
export function calendarEntries(
  { requests = [], posts = [], proposals = [] }: {
    requests?: readonly CareRequest[];
    posts?: readonly CarePost[];
    proposals?: readonly { proposal: Proposal; post: CarePost | null }[];
  },
  todayISO: string,
): CalendarEntry[] {
  const entries: CalendarEntry[] = [];
  for (const r of requests) {
    const tone = r.status === "accepted" ? "validated" : requestAwaitsSitter(r, todayISO) ? "pending" : null;
    if (tone) entries.push({ ref: { kind: "request", id: r.id }, petName: r.pet.name, species: r.pet.species, petId: r.pet.id, careType: r.careType, dates: r.dates, tone });
  }
  const listed = new Set(posts.map((p) => p.id));
  for (const p of posts) {
    const tone = p.status === "accepted" ? "validated" : p.status === "open" && !isPast(p.dates, todayISO) ? "pending" : null;
    if (tone) entries.push({ ref: { kind: "post", id: p.id }, petName: p.pet.name, species: p.pet.species, petId: p.petId, careType: p.careType, dates: p.dates, tone });
  }
  for (const { proposal, post } of proposals) {
    if (!post || listed.has(post.id)) continue;
    const tone = proposal.status === "accepted" ? "validated" : proposal.status === "pending" && post.status === "open" && !isPast(post.dates, todayISO) ? "pending" : null;
    if (tone) entries.push({ ref: { kind: "proposal", id: proposal.id }, petName: post.pet.name, species: post.pet.species, petId: post.petId, careType: post.careType, dates: post.dates, tone });
  }
  return entries.sort((a, b) => a.dates.start.localeCompare(b.dates.start) || b.dates.end.localeCompare(a.dates.end));
}

/** The entries covering one day. */
export const entriesOn = (entries: readonly CalendarEntry[], iso: string) =>
  entries.filter((e) => e.dates.start <= iso && iso <= e.dates.end);

/**
 * A level for every entry so that two periods sharing a day never share a
 * level, kept the same across weeks so a long bar stays on one line. Two
 * periods on one level never overlap — which says nothing about a conflict:
 * an overlap is only drawn, never judged.
 */
export function assignLevels(entries: readonly CalendarEntry[]): Map<string, number> {
  const levels = new Map<string, number>();
  const ends: string[] = [];
  for (const entry of [...entries].sort((a, b) => a.dates.start.localeCompare(b.dates.start) || b.dates.end.localeCompare(a.dates.end))) {
    let level = ends.findIndex((end) => end < entry.dates.start);
    if (level < 0) level = ends.length;
    ends[level] = entry.dates.end;
    levels.set(refKey(entry.ref), level);
  }
  return levels;
}

export type TrackSegment = {
  entry: CalendarEntry;
  level: number;
  /** Columns 0–6 within the week. */
  from: number;
  to: number;
  /** The period goes on before / after this week. */
  continuesBefore: boolean;
  continuesAfter: boolean;
};

/** The bars of one week (seven ISO days), each period cut at the week's edges. */
export function weekSegments(entries: readonly CalendarEntry[], week: readonly string[], levels: Map<string, number>): TrackSegment[] {
  const first = week[0], last = week[week.length - 1];
  return entries
    .filter((e) => e.dates.start <= last && e.dates.end >= first)
    .map((entry) => {
      const from = entry.dates.start < first ? 0 : week.indexOf(entry.dates.start);
      const to = entry.dates.end > last ? week.length - 1 : week.indexOf(entry.dates.end);
      return {
        entry,
        level: levels.get(refKey(entry.ref)) ?? 0,
        from,
        to,
        continuesBefore: entry.dates.start < first,
        continuesAfter: entry.dates.end > last,
      };
    });
}

/** The weeks of a month as ISO days, starting on `firstDay` (0 = Sunday). */
export function monthWeeks(year: number, month: number, firstDay: number): string[][] {
  const start = new Date(Date.UTC(year, month, 1));
  const lead = (start.getUTCDay() - firstDay + 7) % 7;
  const cursor = new Date(Date.UTC(year, month, 1 - lead));
  const weeks: string[][] = [];
  do {
    const week: string[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(cursor.toISOString().slice(0, 10));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getUTCMonth() === month);
  return weeks;
}

/** Whole days from `fromISO` to `toISO`. */
export function daysBetween(fromISO: string, toISO: string): number {
  const [a, b] = [fromISO, toISO].map((iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));
  return Math.round((b - a) / 86_400_000);
}

export type Deadline =
  | { type: "ongoing"; entry: CalendarEntry; daysLeft: number }
  | { type: "upcoming"; entry: CalendarEntry; daysUntil: number };

/**
 * What comes next: an accepted care under way today, else the nearest start
 * still ahead (an accepted care first when two start the same day). A
 * request's start is also the day it stops being answerable.
 */
export function nextDeadline(entries: readonly CalendarEntry[], todayISO: string): Deadline | null {
  const ongoing = entries.find((e) => e.tone === "validated" && e.dates.start <= todayISO && todayISO <= e.dates.end);
  if (ongoing) return { type: "ongoing", entry: ongoing, daysLeft: daysBetween(todayISO, ongoing.dates.end) };
  const upcoming = entries
    .filter((e) => e.dates.start >= todayISO)
    .sort((a, b) => a.dates.start.localeCompare(b.dates.start) || Number(b.tone === "validated") - Number(a.tone === "validated"))[0];
  return upcoming ? { type: "upcoming", entry: upcoming, daysUntil: daysBetween(todayISO, upcoming.dates.start) } : null;
}

/* ------------------------------------------------------------- search */

const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/** A card matches when one of its words (the animal, the other person, the
    service as written) contains the query, accents and case aside. */
export function matchesQuery(fields: readonly (string | null | undefined)[], query: string): boolean {
  const q = fold(query.trim());
  return !q || fields.some((field) => field && fold(field).includes(q));
}

/** Search appears once a tab holds enough cards to need it. */
export const SEARCH_FROM = 6;
