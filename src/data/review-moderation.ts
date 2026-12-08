/* ---------------------------------------------------------------------------
   REVIEW REPORTS AND MODERATION (ETHALA 1.2).

   Anyone reading a review can report it as abusive. An administrator then
   decides: hide its COMMENT, or keep it. Moderation never touches the
   rating — the author's score stays in the sitter's average, and no admin
   ever writes or edits a rating. A hidden comment is replaced by a line
   saying it was hidden by moderation.

   Local to this device, like everything in the prototype; the server will
   hold reports, decisions and their audit trail.
   ------------------------------------------------------------------------ */

export type ReviewModeration = {
  reportedAt: string;
  /** The administrator's decision, once taken. */
  decision: { hide: boolean; by: string; at: string; reason: string } | null;
};

export function commentHidden(moderation: ReviewModeration | undefined): boolean {
  return Boolean(moderation?.decision?.hide);
}

export function awaitingModeration(moderation: ReviewModeration | undefined): boolean {
  return Boolean(moderation && !moderation.decision);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function restoreModeration(value: unknown): Record<string, ReviewModeration> {
  if (!isRecord(value)) return {};
  const out: Record<string, ReviewModeration> = {};
  for (const [id, raw] of Object.entries(value)) {
    if (!isRecord(raw) || typeof raw.reportedAt !== "string") continue;
    const d = isRecord(raw.decision) ? raw.decision : null;
    out[id] = {
      reportedAt: raw.reportedAt,
      decision:
        d && typeof d.by === "string" && typeof d.at === "string" && typeof d.reason === "string"
          ? { hide: d.hide === true, by: d.by, at: d.at, reason: d.reason }
          : null,
    };
  }
  return out;
}
