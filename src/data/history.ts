import { findPost, postsPublished, proposalsReceived, proposalsSent, requestsReceived, requestsSent } from "@/data/repository";
import { ownerInbox, ownerOutbox, refKey, sitterInbox, sitterOutbox, type HubRef } from "@/data/requests-hub";
import type { DemoState } from "@/state/demo/reducer";

/* ---------------------------------------------------------------------------
   DEMANDES — deleting from the History.

   One record is shared by two people: the owner's request IS the sitter's
   received request, a proposal belongs to the sitter who made it and to the
   owner of the post. Deleting it from one person's History therefore never
   erases the record — the other person keeps their own History, and what has
   to be kept (a review, a confirmed care, a conversation) stays where it is.
   What is stored is the person's choice: this reference is gone from MY
   History, on this side, for good. There is no « restore ».

   Only a closed item can be deleted — exactly what the hub lists under
   History (`ownerInbox`, `ownerOutbox`, `sitterInbox`, `sitterOutbox`: not
   live and not accepted). An item still waiting, an accepted arrangement, a
   confirmed care and a draft are never deletable; the reducer checks it too.
   ------------------------------------------------------------------------ */

export type HistorySide = "owner" | "sitter";

/** `refKey`s of the items each side deleted from its History. */
export type HiddenHistory = Record<HistorySide, string[]>;

export const NO_HIDDEN_HISTORY: HiddenHistory = { owner: [], sitter: [] };

/** Every item this side currently sees under History, in any tab. */
export function closedRefs(state: DemoState, side: HistorySide, todayISO: string): Set<string> {
  const postOf = (id: string) => findPost(state, id);
  const refs: HubRef[] =
    side === "owner"
      ? [
          ...ownerInbox(proposalsReceived(state), postOf, todayISO).history.map((p) => ({ kind: "proposal" as const, id: p.id })),
          ...ownerOutbox(requestsSent(state), postsPublished(state), state.proposals, todayISO).history.map((item) =>
            "sitterId" in item ? { kind: "request" as const, id: item.id } : { kind: "post" as const, id: item.id },
          ),
        ]
      : [
          ...sitterInbox(requestsReceived(state), todayISO).history.map((r) => ({ kind: "request" as const, id: r.id })),
          ...sitterOutbox(proposalsSent(state), postOf, todayISO).history.map((p) => ({ kind: "proposal" as const, id: p.id })),
        ];
  return new Set(refs.map(refKey));
}

/** Whether this side deleted the item from its History. */
export function isDeleted(hidden: HiddenHistory, side: HistorySide, ref: HubRef): boolean {
  return hidden[side].includes(refKey(ref));
}

/** The History as this side still sees it. */
export function keptHistory<T>(items: readonly T[], hidden: HiddenHistory, side: HistorySide, refOf: (item: T) => HubRef): T[] {
  if (hidden[side].length === 0) return [...items];
  const gone = new Set(hidden[side]);
  return items.filter((item) => !gone.has(refKey(refOf(item))));
}

/** The deletion itself: only closed items of this side, each once. Null when
    nothing in the list may be deleted (still waiting, accepted, unknown). */
export function withDeleted(state: DemoState, side: HistorySide, refs: readonly HubRef[], todayISO: string): HiddenHistory | null {
  const closed = closedRefs(state, side, todayISO);
  const current = new Set(state.hiddenHistory[side]);
  const added = refs.map(refKey).filter((key) => closed.has(key) && !current.has(key));
  if (added.length === 0) return null;
  return { ...state.hiddenHistory, [side]: [...state.hiddenHistory[side], ...new Set(added)] };
}

const REF_KEY = /^(request|post|proposal):.+$/;

/** Storage is untrusted: a list of well-formed references per side. */
export function restoreHiddenHistory(raw: unknown): HiddenHistory {
  const side = (value: unknown) =>
    Array.isArray(value) ? [...new Set(value.filter((key): key is string => typeof key === "string" && key.length < 200 && REF_KEY.test(key)))] : [];
  if (typeof raw !== "object" || raw === null) return { owner: [], sitter: [] };
  const record = raw as Record<string, unknown>;
  return { owner: side(record.owner), sitter: side(record.sitter) };
}
