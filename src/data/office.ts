import { getDemoAdmin } from "./admins";
import { ATTACHMENTS_MAX, MESSAGE_MAX_LENGTH, restoreAttachment, type ConversationAttachment } from "./conversations";
import type { DemoAccount } from "@/state/demo/reducer";

// Legacy records have one device account. Its creation date is independent of
// profile edits, workspaces and optional sitter enrolment.
export const localId = (account: DemoAccount | null) => (account ? "local:" + (account.createdAt || "legacy") : null);
export const sitterAccount = (sitterId: string) => "sitter:" + sitterId;
export const OFFICE_PATH = "/messages/administration";
export const CONTEXTS = ["application", "profile", "animal", "review", "report", "history", "account"] as const;
export type Reference = { kind: (typeof CONTEXTS)[number]; id: string };
export type OfficeMessage = {
  id: string;
  createdAt: string;
  adminId: string | null;
  text: string;
  context?: Reference;
  attachments?: ConversationAttachment[];
};
export type OfficeThread = { messages: OfficeMessage[]; opened: Record<string, number> };
export type Office = Record<string, OfficeThread>;
export const unread = (thread: OfficeThread | undefined, adminId?: string) => {
  if (!thread) return 0;
  const start = thread.opened[adminId ?? "user"] ?? 0;
  let n = 0;
  for (let i = start; i < thread.messages.length; i++) if (Boolean(thread.messages[i].adminId) !== Boolean(adminId)) n++;
  return n;
};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export function readOfficeMessage(m: unknown): OfficeMessage | null {
  if (
    !object(m) ||
    !m.id ||
    typeof m.id !== "string" ||
    typeof m.text !== "string" ||
    typeof m.createdAt !== "string" ||
    !Number.isFinite(Date.parse(m.createdAt))
  )
    return null;
  const adminId = m.adminId;
  if (!(adminId === null || (typeof adminId === "string" && getDemoAdmin(adminId)))) return null;
  const msg: OfficeMessage = {
    id: m.id,
    createdAt: m.createdAt,
    text: m.text.trim().slice(0, MESSAGE_MAX_LENGTH),
    adminId: typeof adminId === "string" ? adminId : null,
  };
  const attachments = Array.isArray(m.attachments)
    ? m.attachments
        .slice(0, ATTACHMENTS_MAX)
        .map(restoreAttachment)
        .filter((a): a is ConversationAttachment => !!a)
    : [];
  if (attachments.length) msg.attachments = attachments;
  const ref = m.context;
  const kind = CONTEXTS.find((k) => object(ref) && k === ref.kind);
  if (adminId && kind && object(ref) && typeof ref.id === "string") msg.context = { kind, id: ref.id };
  return msg.text || attachments.length ? msg : null;
}

export function restoreOffice(value: unknown): Office {
  const out: Office = {};
  if (!object(value)) return out;
  for (const [account, raw] of Object.entries(value)) {
    if (!/^(local|sitter):.+/.test(account) || !object(raw) || !Array.isArray(raw.messages)) continue;
    const messages = new Map<string, OfficeMessage>();
    for (const rawMessage of raw.messages) {
      const m = readOfficeMessage(rawMessage);
      if (m) messages.set(m.id, m);
    }
    const opened: Record<string, number> = {};
    if (object(raw.opened))
      for (const [key, n] of Object.entries(raw.opened)) {
        if ((key === "user" || getDemoAdmin(key)) && typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= messages.size)
          opened[key] = n;
      }
    if (messages.size) out[account] = { messages: [...messages.values()], opened };
  }
  return out;
}
