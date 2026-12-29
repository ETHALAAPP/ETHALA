import type { TFunction } from "i18next";
import type { AppLocale } from "@/i18n";
import { serviceLabel } from "@/data/rates";
import { submittedAssessment } from "@/data/admission";
import type { ApplicationStatus, SitterApplication } from "@/data/admission";
import { wilayaName, wilayaOfPlace } from "@/data/algeria";
import { allApplications, applicationProfile } from "@/data/repository";
import type { CareType, SitterProfile } from "@/data/types";
import type { DemoState } from "@/state/demo/reducer";

/* The admin demo's list rows, derived from the applications this browser
   holds — the same reads the future `GET /admin/applications` will serve. */

export const STATUSES: ApplicationStatus[] = ["submitted", "inReview", "correction", "approved", "rejected", "withdrawn", "draft"];

export type Row = {
  app: SitterApplication;
  profile: SitterProfile | null;
  name: string;
  wilaya: string | null;
  services: CareType[];
  submittedAt: string | null;
};

export function rowsOf(state: DemoState): Row[] {
  return allApplications(state).map((app) => {
    const profile = applicationProfile(state, app);
    const snapshot = app.snapshots.at(-1)?.profile;
    const source = snapshot ?? profile;
    const lastSubmit = [...app.history].reverse().find((e) => e.action === "submit");
    return {
      app,
      profile,
      name: `${app.general.legalFirstName} ${app.general.legalLastName}`.trim() || app.sitterId,
      wilaya: source ? wilayaOfPlace(source) : null,
      services: source?.services ?? [],
      submittedAt: lastSubmit?.at ?? null,
    };
  });
}

/** What the applications filter means by a status: « approved » leaves out a
    suspended profile, which has its own entry — so a count on the overview
    and the list it opens always agree (ADM-R02). */
export function matchesStatus(app: SitterApplication, status: string): boolean {
  if (!status) return true;
  if (status === "process") return app.status === "submitted" || app.status === "inReview";
  if (status === "suspended") return Boolean(app.suspension);
  return app.status === status && !(status === "approved" && app.suspension);
}

/** The dossier and the table share filters and ordering across page boundaries. */
export function applicationQueue(rows: Row[], params: URLSearchParams, lng: AppLocale, t: TFunction) {
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? (params.get("view") === "all" ? "" : "process");
  const sort = params.get("sort") ?? "sent";
  const asc = (params.get("dir") ?? (status === "process" || status === "submitted" || status === "inReview" ? "asc" : "desc")) === "asc";
  const wilaya = params.get("wilaya") ?? "";
  const service = params.get("service") ?? "";
  const needle = q.trim().toLowerCase();
  const valueOf = (r: Row) => {
    switch (sort) {
      case "name":
        return r.name;
      case "wilaya":
        return wilayaName(r.wilaya, lng) ?? "";
      case "services":
        return r.services.map((s) => t(serviceLabel(s))).join();
      case "assessment":
        return String(Object.keys(r.app.evaluations[submittedAssessment(r.app)?.id ?? ""] ?? {}).length);
      case "status":
        return t(`admission.status.${r.app.suspension ? "suspended" : r.app.status}`);
      default:
        return r.submittedAt ?? "";
    }
  };
  const shown = rows
    .filter((r) => matchesStatus(r.app, status))
    .filter((r) => !wilaya || r.wilaya === wilaya)
    .filter((r) => !service || r.services.includes(service as CareType))
    .filter(
      (r) =>
        !needle ||
        r.app.id.toLowerCase().includes(needle) ||
        r.name.toLowerCase().includes(needle) ||
        (r.profile?.publicName ?? "").toLowerCase().includes(needle) ||
        (wilayaName(r.wilaya, lng) ?? "").toLowerCase().includes(needle),
    )
    .sort((a, b) => (asc ? 1 : -1) * valueOf(a).localeCompare(valueOf(b), lng, { numeric: true }));
  return { q, status, sort, asc, wilaya, service, shown };
}

export function nextPending(order: string[], current: string, pending: string[]) {
  const remaining = new Set(pending);
  const index = order.indexOf(current);
  return [...order.slice(index + 1), ...order.slice(0, Math.max(0, index))].filter((id) => remaining.has(id));
}
