import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

import JourneyChapters from "@/components/entry/JourneyChapters";
import BrandMark from "@/components/shared/BrandMark";
import { JOURNEY_START, WELCOME_PATH, hasSession, workspaceHome } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";

/**
 * The first choice of activity, right after an account was opened without
 * one (« Ouvrir un compte » on /welcome). ETHALA 1.5 (D02): the same two
 * chapters as /welcome, without the thread — one design for one choice.
 *
 * Only each chapter's arrow navigates: the owner need flow, or wherever the
 * sitter application stands. A choice of where to START, not a role: one
 * account keeps both spaces.
 */
export default function Start() {
  const { t } = useTranslation();
  const { state, dispatch } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);
  const signedIn = hasSession(state);

  useEffect(() => {
    if (!signedIn) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    heading.current?.focus({ preventScroll: true });
  }, [signedIn]);

  if (!signedIn) return <Navigate to={WELCOME_PATH} replace />;

  const name = state.account?.firstName ?? "";
  const sitterTo = state.sitter ? workspaceHome(state, "sitter") : JOURNEY_START.sitter;

  return (
    <div className="entry-stage min-h-dvh bg-background text-foreground">
      <Helmet>
        <title>
          {t("common.appName")} — {t("start.choose")}
        </title>
      </Helmet>
      <header className="entry-wrap entry-bar">
        <BrandMark />
      </header>
      <main>
        <JourneyChapters
          className="!pt-6 lg:!pt-10"
          titleAs="h2"
          owner={{ to: JOURNEY_START.owner, onClick: () => dispatch({ type: "setWorkspace", workspace: "owner" }) }}
          sitter={{ to: sitterTo }}
          heading={
            <>
              <h1 ref={heading} tabIndex={-1} className="text-balance text-persuade-2 font-semibold text-foreground focus:outline-none">
                <span className="block">{t("start.hello", { name })}</span>
                <span id="journeys-title" className="block font-normal">
                  {t("start.choose")}
                </span>
              </h1>
              <p className="mt-3.5 max-w-[40ch] text-lead text-muted-foreground">{t("entry.journeysBody")}</p>
            </>
          }
        />
      </main>
    </div>
  );
}
