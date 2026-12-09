import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import {
  ADMISSION_STEPS,
  PUBLICATION_STEPS,
  admissionRequirements,
  guidedNextPath,
  publicationRequirements,
  type Requirement,
} from "@/data/admission";
import { SITTER_DASHBOARD, cameFromDashboard } from "@/data/sitter-sections";
import type { DemoState } from "@/state/demo/reducer";
import { useDemo } from "@/state/demo/context";
import { toISODate, today } from "@/utils/dates";

/** Router state on the hub's single primary action (ETHALA 1.3): the screen
    was opened as a step of the guided path, so saving continues to the next
    unanswered step instead of returning to the hub. Back still returns to
    the hub, because each step replaces the previous one. */
export const GUIDED = { fromDashboard: true, guided: true } as const;

export function isGuided(state: unknown): boolean {
  return typeof state === "object" && state !== null && (state as { guided?: unknown }).guided === true;
}

const isDemoState = (value: unknown): value is DemoState =>
  typeof value === "object" && value !== null && "sitter" in value && "requests" in value;

/**
 * Leave a sitter section editor.
 *
 * Opened from the dashboard (the usual case), the editor pops history, so the
 * stack stays `… → Mon profil` and Back from there goes where it went before
 * the edit. Opened any other way — a deep link, the first pass of the join
 * flow — it replaces itself with the dashboard instead of stacking one.
 *
 * ETHALA 1.3: opened as a GUIDED step (or `force` guided, at the end of the
 * first pass), and given the state the save returned, it goes on to the next
 * unanswered step of the guided path — computed from that saved state, never
 * from what this screen rendered.
 */
export function useReturnToDashboard(): (saved?: unknown, options?: { guided?: boolean }) => void {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    (saved?: unknown, options?: { guided?: boolean }) => {
      const guided = options?.guided === true || isGuided(location.state);
      if (guided && isDemoState(saved) && saved.sitter) {
        const next = guidedNextPath(saved.sitter.application, saved.sitter, saved.sitter.profile, toISODate(today()));
        if (next && next !== location.pathname) {
          navigate(next, { replace: true, state: cameFromDashboard(location.state) ? GUIDED : { guided: true } });
          return;
        }
      }
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
      if (cameFromDashboard(location.state) && idx > 0) navigate(-1);
      else navigate(SITTER_DASHBOARD, { replace: true });
    },
    [navigate, location.state, location.pathname],
  );
}

/** Which step a requirement list puts a path in, for the guided screens. */
function stepOfPath(requirements: readonly Requirement[], path: string) {
  return requirements.find((r) => r.path === path)?.step ?? null;
}

/**
 * The compact progress a GUIDED step screen shows in its top bar: « Étape 2
 * sur 5 — Expérience et services », or the finish-my-profile steps after
 * approval. Undefined on a screen opened any other way.
 */
export function useGuidedProgress(): { current: number; total: number; label: string } | undefined {
  const { t } = useTranslation();
  const location = useLocation();
  const { state } = useDemo();
  const sitter = state.sitter;
  if (!sitter || !isGuided(location.state)) return undefined;
  const { application, profile } = sitter;
  const admission = admissionRequirements(application, profile, toISODate(today()));
  const applicantStep = stepOfPath(admission, location.pathname);
  const steps: readonly string[] = applicantStep && ADMISSION_STEPS.some((step) => step === applicantStep) ? ADMISSION_STEPS : PUBLICATION_STEPS;
  const step = applicantStep ?? stepOfPath(publicationRequirements(application, profile), location.pathname);
  if (!step) return undefined;
  const current = steps.indexOf(step) + 1;
  return {
    current,
    total: steps.length,
    label: t("admission.progress.step", { current, total: steps.length, name: t(`admission.step.${step}.label`) }),
  };
}
