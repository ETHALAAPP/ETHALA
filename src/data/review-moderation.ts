// A decision applies to the comment and resolves just its own report.
// Subsequent decisions never overwrite the record that preceded them.
export type Report = { id: string; reporterId: string | null; at: string; reason: string };
export type ModerationDecision = { id: string; reportId: string; hide: boolean; by: string; at: string; reason: string };
export type ReviewModeration = { reports: Report[]; decisions: ModerationDecision[] };

export function commentHidden(moderation?: ReviewModeration) {
  return moderation?.decisions.at(-1)?.hide ?? false;
}

export function pendingReports(moderation?: ReviewModeration) {
  if (!moderation) return [];
  const closed = new Set(moderation.decisions.map((d) => d.reportId));
  return moderation.reports.filter((r) => !closed.has(r.id));
}

export const awaitingModeration = (moderation?: ReviewModeration) => pendingReports(moderation).length > 0;

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export function restoreModeration(value: unknown): Record<string, ReviewModeration> {
  const out: Record<string, ReviewModeration> = {};
  if (!record(value)) return out;
  for (const [id, raw] of Object.entries(value)) {
    if (!record(raw) || Object.prototype.hasOwnProperty.call(Object.prototype, id)) continue;
    const reports = new Map<string, Report>();
    const decisions = new Map<string, ModerationDecision>();
    const legacyId = "legacy-report-" + id;
    if (typeof raw.reportedAt === "string") reports.set(legacyId, { id: legacyId, reporterId: null, at: raw.reportedAt, reason: "" });
    for (const r of Array.isArray(raw.reports) ? raw.reports : []) {
      if (!record(r) || typeof r.id !== "string" || typeof r.at !== "string" || typeof r.reason !== "string") continue;
      reports.set(r.id, { id: r.id, reporterId: typeof r.reporterId === "string" ? r.reporterId : null, at: r.at, reason: r.reason });
    }
    const history = Array.isArray(raw.decisions)
      ? raw.decisions
      : record(raw.decision)
        ? [{ ...raw.decision, id: "legacy-decision-" + id, reportId: legacyId }]
        : [];
    for (const d of history) {
      if (
        !record(d) ||
        typeof d.id !== "string" ||
        typeof d.reportId !== "string" ||
        !reports.has(d.reportId) ||
        typeof d.by !== "string" ||
        typeof d.at !== "string" ||
        typeof d.reason !== "string"
      )
        continue;
      decisions.set(d.id, { id: d.id, reportId: d.reportId, hide: d.hide === true, by: d.by, at: d.at, reason: d.reason });
    }
    if (reports.size) out[id] = { reports: [...reports.values()], decisions: [...decisions.values()] };
  }
  return out;
}
