/* ---------------------------------------------------------------------------
   MESSAGES BEFORE A REQUEST (Nidz 1.4, step 5).

   An owner may want to ask a sitter something before asking for care at all —
   "do you take a dog who has never stayed away?". A CONVERSATION is that
   exchange: one owner, one sitter, the care being considered, and the notes
   written about it.

   WHAT IT IS NOT. Real messaging. There is no server, so nothing written here
   reaches anyone else's phone (design system §0.1: « ne jamais simuler comme
   réels des échanges, notifications ou accusés de lecture »):

     - a message exists only in this browser;
     - it is "ajouté", never "envoyé" or "délivré";
     - there is no read receipt: nothing here can know whether the other
       person saw anything, and no surface may say so;
     - "unread" means only that THIS SPACE, ON THIS DEVICE, has not opened the
       conversation since the other side wrote in it — the same person can hold
       both spaces of one account, exactly as with requests.

   Only the visitor's OWN sitter profile can answer, from the sitter space —
   the same mechanism that lets a request reach "Demandes reçues". An example
   profile has nobody behind it, and every surface says so.

   THE CONTRACT A BACKEND WILL REPLACE (pure data, so it is a change of
   transport, not of model):

     GET  /conversations                 → Conversation[] for the caller's side
     POST /conversations                 { sitterId, context } → Conversation
     POST /conversations/:id/messages    { text } → ConversationMessage
       - the server stamps id, createdAt and author from the authenticated
         identity — never from the client;
     PUT  /conversations/:id/seen        → the caller's own last-opened mark
       - delivery, read receipts and push notifications become real THERE,
         and only then may the interface mention them.
   ------------------------------------------------------------------------ */

import { restoreSharedPet, type SharedPet } from "./pets";
import { CARE_TYPES, type CareType, type DateRange } from "./types";

export type ConversationSide = "owner" | "sitter";

/* MESSENGER 2.0 — what a message may carry besides its words.

   A photo is reduced on the device before it is kept (`utils/media.ts`): a
   WebP re-encode, which also drops the camera's metadata (GPS included). The
   conversation stores only a light thumbnail; the reduced photo itself and
   any file are kept in this browser's IndexedDB under the attachment's id
   (`utils/media.ts`) and read when someone opens them. Videos are never
   accepted. A backend replaces the store with an upload, and the thumbnail
   with the server's own (`POST /conversations/:id/attachments`). */
export type ConversationAttachment = {
  id: string;
  kind: "photo" | "file";
  name: string;
  mime: string;
  /** Bytes of what is kept (the reduced photo, or the file as chosen). */
  size: number;
  width?: number;
  height?: number;
  /** A small WebP data URL — photos only. */
  thumb?: string;
};

/** A care arrangement, by reference — read live, never copied. */
export type CareRef = { kind: "request" | "post"; id: string };

export const ATTACHMENTS_MAX = 10;
export const FILE_MAX_BYTES = 10 * 1024 * 1024;

export type ConversationMessage = {
  id: string;
  author: ConversationSide;
  text: string;
  createdAt: string;
  attachments?: ConversationAttachment[];
  /** A request shared into the conversation (« Partager une demande »). */
  share?: CareRef;
};

/** The care being considered, copied when the conversation starts — like a
    request, so editing the animal later does not rewrite what was asked
    about. Every part is optional: a question can come before any plan. */
export type ConversationContext = {
  pet: SharedPet | null;
  careType: CareType | null;
  dates: DateRange | null;
  communeCode: string | null;
};

export type Conversation = {
  id: string;
  sitterId: string;
  /** The owner's public name (first name + initial), as on a request. */
  ownerName: string;
  createdAt: string;
  context: ConversationContext;
  messages: ConversationMessage[];
  /** When each SPACE of this device last opened the conversation. View state,
      never a read receipt. */
  seen: { owner: string | null; sitter: string | null };
  /** When each space pinned the conversation to the top of its list — a
      preference of that space, null when not pinned. */
  pinned: { owner: string | null; sitter: string | null };
  /** The messages each space pinned, oldest pin first. */
  pins: { owner: string[]; sitter: string[] };
  /** The care this conversation is explicitly about — chosen by a person
      among the requests the two really share (`sharedCare`), never inferred.
      Changing it rewrites no message, date or status. */
  care: CareRef | null;
};

/** Anything a message can hold: words, attachments or a shared request. */
export function messageHasContent(m: Pick<ConversationMessage, "text" | "attachments" | "share">): boolean {
  return Boolean(m.text || m.attachments?.length || m.share);
}

export const MESSAGE_MAX_LENGTH = 1000;

export const EMPTY_CONTEXT: ConversationContext = { pet: null, careType: null, dates: null, communeCode: null };

const stamp = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function newConversation(input: {
  sitterId: string;
  ownerName: string;
  context: ConversationContext;
  now?: string;
}): Conversation {
  const now = input.now ?? new Date().toISOString();
  return {
    id: `conv-${stamp()}`,
    sitterId: input.sitterId,
    ownerName: input.ownerName,
    createdAt: now,
    context: input.context,
    messages: [],
    /* The owner is the one starting it, so the owner space has seen it. */
    seen: { owner: now, sitter: null },
    pinned: { owner: null, sitter: null },
    pins: { owner: [], sitter: [] },
    care: null,
  };
}

export function newConversationMessage(
  author: ConversationSide,
  text: string,
  now?: string,
  extra: { attachments?: ConversationAttachment[]; share?: CareRef } = {},
): ConversationMessage {
  const message: ConversationMessage = {
    id: `cmsg-${stamp()}`,
    author,
    text: text.trim().slice(0, MESSAGE_MAX_LENGTH),
    createdAt: now ?? new Date().toISOString(),
  };
  if (extra.attachments?.length) message.attachments = extra.attachments.slice(0, ATTACHMENTS_MAX);
  if (extra.share) message.share = extra.share;
  return message;
}

export const newAttachmentId = () => `att-${stamp()}`;

/* ---------------------------------------------------------- the list */

/** The conversations a side lists, split: its pinned ones (most recently
    pinned first) above, every other one by latest activity. A conversation
    is in one list, never both. */
export function splitPinned(list: readonly Conversation[], side: ConversationSide): { pinned: Conversation[]; recent: Conversation[] } {
  const pinned = list.filter((c) => c.pinned[side]).sort((a, b) => ((a.pinned[side] ?? "") < (b.pinned[side] ?? "") ? 1 : -1));
  return { pinned, recent: list.filter((c) => !c.pinned[side]) };
}

/** Lower case, accents folded: « Éloïse » is found by « eloise ». */
export function foldText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

/** Where a query occurs in a text, on the folded text (same length as the
    original for Latin and Arabic: one folded char per original char once
    combining marks are kept apart). Returns [start, end) ranges. */
export function matchRanges(text: string, query: string): Array<[number, number]> {
  const q = foldText(query.trim());
  if (!q) return [];
  /* Fold char by char so offsets stay aligned with the original. */
  const chars = Array.from(text);
  const folded = chars.map((c) => foldText(c));
  const ranges: Array<[number, number]> = [];
  const joined = folded.join("");
  /* Map each folded index back to its original char index. */
  const back: number[] = [];
  folded.forEach((f, i) => {
    for (let k = 0; k < f.length; k += 1) back.push(i);
  });
  let from = 0;
  for (;;) {
    const at = joined.indexOf(q, from);
    if (at < 0) break;
    const start = back[at];
    const end = back[at + q.length - 1] + 1;
    ranges.push([start, end]);
    from = at + q.length;
  }
  /* Back to UTF-16 offsets for slicing. */
  const offset = (i: number) => chars.slice(0, i).join("").length;
  return ranges.map(([s, e]) => [offset(s), offset(e)]);
}

/** The messages of one conversation a query finds, oldest first — in its
    words and in its attachments' names. Every message, shown or not. */
export function searchMessages(messages: readonly ConversationMessage[], query: string): ConversationMessage[] {
  const q = foldText(query.trim());
  if (!q) return [];
  return messages.filter(
    (m) => foldText(m.text).includes(q) || (m.attachments ?? []).some((a) => a.kind === "file" && foldText(a.name).includes(q)),
  );
}

/* --------------------------------------------------------- the thread */

export type MessageGroup = {
  /** The first message's id — a stable key. */
  key: string;
  author: ConversationSide;
  messages: ConversationMessage[];
};

export type MessageDay = { day: string; groups: MessageGroup[] };

/** Messages by day (local calendar day), then by run of one author. A run
    breaks after `gapMinutes` of silence, so two exchanges an afternoon apart
    do not read as one breath. */
export function groupMessages(messages: readonly ConversationMessage[], gapMinutes = 10): MessageDay[] {
  const days: MessageDay[] = [];
  let previous: ConversationMessage | null = null;
  for (const m of messages) {
    const day = localDay(m.createdAt);
    let current = days.at(-1);
    if (!current || current.day !== day) {
      current = { day, groups: [] };
      days.push(current);
      previous = null;
    }
    const group = current.groups.at(-1);
    const gap = previous ? Date.parse(m.createdAt) - Date.parse(previous.createdAt) : Infinity;
    if (group && previous && previous.author === m.author && gap <= gapMinutes * 60_000) {
      group.messages.push(m);
    } else {
      current.groups.push({ key: m.id, author: m.author, messages: [m] });
    }
    previous = m;
  }
  return days;
}

/** A local calendar day, YYYY-MM-DD. */
export function localDay(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Where a bubble sits in its run, for its corners. */
export function bubblePosition(index: number, count: number): "single" | "first" | "middle" | "last" {
  if (count === 1) return "single";
  if (index === 0) return "first";
  return index === count - 1 ? "last" : "middle";
}

/** Every photo and file of a conversation, newest first, with the message
    that carried it. */
export function sharedMedia(messages: readonly ConversationMessage[]): {
  photos: Array<{ attachment: ConversationAttachment; message: ConversationMessage }>;
  files: Array<{ attachment: ConversationAttachment; message: ConversationMessage }>;
} {
  const photos: Array<{ attachment: ConversationAttachment; message: ConversationMessage }> = [];
  const files: Array<{ attachment: ConversationAttachment; message: ConversationMessage }> = [];
  for (const m of [...messages].reverse()) {
    for (const a of m.attachments ?? []) (a.kind === "photo" ? photos : files).push({ attachment: a, message: m });
  }
  return { photos, files };
}

/** A message's preview line: its words, else what it carries. */
export function previewKind(m: ConversationMessage): "text" | "photo" | "file" | "share" {
  if (m.text) return "text";
  if (m.attachments?.some((a) => a.kind === "photo")) return "photo";
  if (m.attachments?.length) return "file";
  return "share";
}

export function lastMessage(conversation: Conversation): ConversationMessage | null {
  return conversation.messages.at(-1) ?? null;
}

/** Messages the OTHER side added since this side last opened the thread. */
export function unreadCount(conversation: Conversation, side: ConversationSide): number {
  const seenAt = conversation.seen[side];
  return conversation.messages.filter((m) => m.author !== side && (!seenAt || m.createdAt > seenAt)).length;
}

/** The conversations a side can see: all of them for the owner; for the
    sitter, only those addressed to their own profile. */
export function conversationsFor(
  conversations: readonly Conversation[],
  side: ConversationSide,
  ownSitterId: string | null,
): Conversation[] {
  const list = side === "owner" ? [...conversations] : conversations.filter((c) => c.sitterId === ownSitterId);
  /* Most recent activity first. */
  const at = (c: Conversation) => lastMessage(c)?.createdAt ?? c.createdAt;
  return list.sort((a, b) => (at(a) < at(b) ? 1 : at(a) > at(b) ? -1 : 0));
}

/* --------------------------------------------------------------- storage */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isTime = (v: unknown): v is string => typeof v === "string" && Number.isFinite(Date.parse(v));
const isISODate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/* A thumbnail is our own small WebP/JPEG/PNG data URL — anything else
   (a remote address, a script URL) is dropped. */
const isThumb = (v: unknown): v is string =>
  typeof v === "string" && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 200_000;

export function restoreAttachment(raw: unknown): ConversationAttachment | null {
  if (!isObject(raw) || typeof raw.id !== "string" || typeof raw.name !== "string" || typeof raw.mime !== "string") return null;
  if (raw.id.startsWith("media:")) return null;
  if (raw.kind !== "photo" && raw.kind !== "file") return null;
  /* Never a video, whatever was stored. */
  if (/^video\//i.test(raw.mime)) return null;
  const size = typeof raw.size === "number" && Number.isFinite(raw.size) && raw.size >= 0 ? raw.size : 0;
  const attachment: ConversationAttachment = { id: raw.id, kind: raw.kind, name: raw.name.slice(0, 200), mime: raw.mime.slice(0, 100), size };
  if (typeof raw.width === "number" && typeof raw.height === "number") {
    attachment.width = raw.width;
    attachment.height = raw.height;
  }
  if (raw.kind === "photo" && isThumb(raw.thumb)) attachment.thumb = raw.thumb;
  return attachment;
}

export function restoreCareRef(raw: unknown): CareRef | null {
  if (!isObject(raw) || (raw.kind !== "request" && raw.kind !== "post") || typeof raw.id !== "string" || !raw.id) return null;
  return { kind: raw.kind, id: raw.id };
}

function restoreMessage(raw: unknown): ConversationMessage | null {
  if (!isObject(raw)) return null;
  if (typeof raw.id !== "string" || typeof raw.text !== "string" || !isTime(raw.createdAt)) return null;
  if (raw.author !== "owner" && raw.author !== "sitter") return null;
  const message: ConversationMessage = { id: raw.id, author: raw.author, text: raw.text.slice(0, MESSAGE_MAX_LENGTH), createdAt: raw.createdAt };
  const attachments = Array.isArray(raw.attachments)
    ? raw.attachments.map(restoreAttachment).filter((a): a is ConversationAttachment => a !== null).slice(0, ATTACHMENTS_MAX)
    : [];
  if (attachments.length) message.attachments = attachments;
  const share = restoreCareRef(raw.share);
  if (share) message.share = share;
  return messageHasContent(message) ? message : null;
}

function restoreContext(raw: unknown): ConversationContext {
  if (!isObject(raw)) return EMPTY_CONTEXT;
  const d = raw.dates;
  const dates =
    isObject(d) && isISODate(d.start) && isISODate(d.end) && d.start <= d.end ? { start: d.start, end: d.end } : null;
  return {
    pet: restoreSharedPet(raw.pet),
    careType: typeof raw.careType === "string" && (CARE_TYPES as readonly string[]).includes(raw.careType) ? (raw.careType as CareType) : null,
    dates,
    communeCode: typeof raw.communeCode === "string" ? raw.communeCode : null,
  };
}

/** Read the conversations out of untrusted storage; one bad record costs that
    record, one bad message costs that message. */
export function restoreConversations(raw: unknown): Conversation[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((c): Conversation[] => {
    if (!isObject(c) || typeof c.id !== "string" || typeof c.sitterId !== "string" || !isTime(c.createdAt)) return [];
    const seen = isObject(c.seen) ? c.seen : {};
    const pinned = isObject(c.pinned) ? c.pinned : {};
    const pins = isObject(c.pins) ? c.pins : {};
    const pinList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    return [
      {
        id: c.id,
        sitterId: c.sitterId,
        ownerName: typeof c.ownerName === "string" ? c.ownerName : "",
        createdAt: c.createdAt,
        context: restoreContext(c.context),
        messages: Array.isArray(c.messages)
          ? c.messages.map(restoreMessage).filter((m): m is ConversationMessage => m !== null)
          : [],
        seen: { owner: isTime(seen.owner) ? seen.owner : null, sitter: isTime(seen.sitter) ? seen.sitter : null },
        pinned: { owner: isTime(pinned.owner) ? pinned.owner : null, sitter: isTime(pinned.sitter) ? pinned.sitter : null },
        pins: { owner: pinList(pins.owner), sitter: pinList(pins.sitter) },
        care: restoreCareRef(c.care),
      },
    ];
  });
}
