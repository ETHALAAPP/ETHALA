/* Shared fixtures for the unit tests (ETHALA 1.2). Not a test file itself:
   `scripts/unit-tests.mjs` only runs `*.test.ts`. */
import { emptyApplication, makeSnapshot, type SitterApplication } from "@/data/admission";
import type { SitterProfile } from "@/data/types";
import { emptySitterProfile, type SitterWorkspace } from "@/state/demo/reducer";

const AT = "2026-01-02T10:00:00.000Z";

/** A profile that meets every essential (walks, cats). */
export const publishableProfile = (id = "me", patch: Partial<SitterProfile> = {}): SitterProfile => ({
  ...emptySitterProfile(id),
  publicName: "Lina K.",
  wilayaCode: "alger",
  communeCode: "",
  headline: { en: "Dogs at home.", fr: "Dogs at home.", ar: "Dogs at home." },
  services: ["walk"],
  rates: { walk: 500 },
  serviceDurations: { walk: 60 },
  acceptedSpecies: ["cat"],
  ...patch,
});

/** An application a fictional administrator approved for exactly this
    profile, so nothing reads as a change awaiting review. */
export function approvedApplication(profile: SitterProfile, patch: Partial<SitterApplication> = {}): SitterApplication {
  const draft: SitterApplication = {
    ...emptyApplication(profile.id),
    general: {
      legalFirstName: "Lina",
      legalLastName: "Kaci",
      birthDate: "1990-04-02",
      phone: "+213550123456",
      email: "",
    },
    identity: { documentType: "nationalId", front: "nid-front-a", back: "nid-back-a", selfie: "selfie-a" },
  };
  const snapshot = makeSnapshot(draft, profile, AT);
  const event = (n: number, action: "submit" | "startReview" | "approve", from: SitterApplication["status"], to: SitterApplication["status"]) => ({
    id: `${draft.id}-e${n}`,
    at: AT,
    actor: action === "submit" ? ({ kind: "sitter" } as const) : ({ kind: "admin", id: "admin-nadia" } as const),
    action,
    from,
    to,
    reason: null,
    sections: [],
    snapshotVersion: 1,
  });
  return {
    ...draft,
    status: "approved",
    identityStatus: "demoVerified",
    snapshots: [snapshot],
    approvedVersion: 1,
    history: [event(1, "submit", "draft", "submitted"), event(2, "startReview", "submitted", "inReview"), event(3, "approve", "inReview", "approved")],
    ...patch,
  };
}

/** The visitor's own sitter workspace. `approved: false` is a draft
    application — never discoverable, whatever `published` says. */
export function sitterWorkspace(
  profile: SitterProfile,
  { published = true, hidden = false, approved = true }: { published?: boolean; hidden?: boolean; approved?: boolean } = {},
): SitterWorkspace {
  return {
    profile,
    published,
    hidden,
    idDocument: null,
    application: approved ? approvedApplication(profile) : emptyApplication(profile.id),
  };
}
