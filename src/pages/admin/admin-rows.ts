import type { ApplicationStatus, SitterApplication } from "@/data/admission";
import { wilayaOfPlace } from "@/data/algeria";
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
