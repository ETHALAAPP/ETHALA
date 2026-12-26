import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { workspaceAccueil } from "@/data/navigation";
import type { Workspace } from "@/data/workspace";
import { RETURN, lastAddress } from "@/lib/view-memory";
import { motionReduced } from "@/lib/motion";
import { routeSettled } from "@/lib/route-settled";
import { useDemo } from "@/state/demo/context";

/**
 * Switch which side of the account you are looking at.
 *
 * The two halves have to happen together, which is the whole reason this is a
 * hook rather than two lines at each call site: recording the workspace without
 * navigating leaves you on a screen belonging to the other side with the new
 * side's chrome around it, and navigating without recording means the next
 * shared screen — Compte, Messages — follows the side you left.
 *
 * Where it lands is ALWAYS the destination space's Accueil (`workspaceAccueil`),
 * whatever was last opened in that space and whatever the state of the sitter
 * profile — only the Accueil's own view (Mes animaux / Explorer) is restored.
 * The sitter's unfinished profile stays one tap away in Compte.
 *
 * It changes the view. It does not touch capabilities, and it discards nothing:
 * the other side's pets, requests and profile are exactly where they were,
 * and its home shows what it was left showing.
 *
 * MOTION — the theme crossfade. The space being left and the space arriving
 * are one picture each, its ground, cards, bars and words together: the old
 * one fades out while the new one fades in, on the same curve, so the colours
 * pass into each other with nothing flashing between them (styles:
 * `html[data-space-motion]` in profile-motion.css). The route push stands
 * aside meanwhile — a change of space is not a move between screens. Reduced
 * motion, or no View Transitions: the switch is immediate.
 */
export function useSwitchWorkspace(): (workspace: Workspace) => void {
  const { dispatch } = useDemo();
  const navigate = useNavigate();

  return useCallback(
    (workspace: Workspace) => {
      const destination = lastAddress(workspaceAccueil(workspace));
      const go = () => {
        dispatch({ type: "setWorkspace", workspace });
        navigate(destination, { state: RETURN });
      };
      const root = document.documentElement;
      if (typeof document.startViewTransition !== "function" || motionReduced() || root.matches("[data-profile-motion], [data-tab-motion], [data-welcome-motion], [data-theme-motion]")) {
        go();
        return;
      }
      const path = destination.split(/[?#]/)[0] || "/";
      root.dataset.spaceMotion = "";
      const transition = document.startViewTransition(async () => {
        go();
        await routeSettled(() => window.location.pathname === path && !!document.querySelector("main"));
        window.scrollTo({ top: 0, behavior: "instant" });
        /* The crossfade is the arrival: the screen's own entrance would play twice. */
        document.querySelectorAll<HTMLElement>(".workspace-shell .page-in").forEach((el) => {
          el.style.animation = "none";
        });
      });
      transition.ready.catch(() => {
        /* Skipped (hidden tab, another transition): the switch itself still ran. */
      });
      transition.finished.finally(() => delete root.dataset.spaceMotion);
    },
    [dispatch, navigate],
  );
}
