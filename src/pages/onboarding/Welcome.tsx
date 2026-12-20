import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import hero480 from "@/assets/illustrations/welcome/welcome-woman-480.webp";
import hero720 from "@/assets/illustrations/welcome/welcome-woman-720.webp";
import hero960 from "@/assets/illustrations/welcome/welcome-woman-960.webp";
import hero1327 from "@/assets/illustrations/welcome/welcome-woman-1327.webp";
import WelcomeCards from "@/components/entry/WelcomeCards";
import WelcomeFooter from "@/components/entry/WelcomeFooter";
import WelcomePaws from "@/components/entry/WelcomePaws";
import BrandMark from "@/components/shared/BrandMark";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { LOGIN_PATH, afterSignInPath, entryChoicePath, hasSession } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";
import "@/components/entry/welcome.css";
import "@/components/entry/welcome-motion.css";

export default function Welcome() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);
  const signedIn = hasSession(state);

  useEffect(() => {
    if (signedIn) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    heading.current?.focus({ preventScroll: true });
  }, [signedIn]);

  if (signedIn) return <Navigate to={afterSignInPath(state)} replace />;

  const choices = { owner: entryChoicePath(state, "owner"), sitter: entryChoicePath(state, "sitter") };
  const highlight = t("entry.highlight");
  const [before, after] = t("entry.titleRest").split(highlight);

  function showJourneys() {
    const section = document.getElementById("journeys");
    if (!section) return;
    const reduce = state.preferences.reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Align the full section without the app's sticky-header scroll padding.
    const top = window.scrollY + section.getBoundingClientRect().top;
    section.focus({ preventScroll: true });
    window.scrollTo({ top, behavior: reduce ? "instant" : "smooth" });
  }

  return (
    <div className="welcome min-h-dvh">
      <Helmet>
        <title>{t("common.appName")} — {t("entry.title")}</title>
        <meta name="description" content={t("entry.welcomeIntro")} />
      </Helmet>
      <a href="#journeys" className="sr-only z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t("entry.skipToJourneys")}
      </a>
      <WelcomePaws />
      <div className="welcome-paper">
        <header className="welcome-wrap welcome-header">
          <BrandMark className="welcome-logo" />
          <div className="welcome-actions">
            <Link className="welcome-login" to={LOGIN_PATH}>{t("welcome.signIn")}</Link>
            <LanguageSwitcher withCode className="bg-transparent text-primary shadow-none hover:bg-primary/5" />
          </div>
        </header>
        <main>
          <section className="welcome-wrap entry-hero" aria-labelledby="entry-title">
            <div>
              <h1 ref={heading} id="entry-title" tabIndex={-1} className="focus:outline-none">
                <span>{t("entry.titleLead")}</span>{" "}
                <span>{before}{after !== undefined && <mark>{highlight}</mark>}{after}</span>
              </h1>
              <p>{t("entry.welcomeIntro")}</p>
            </div>
            <img
              src={hero960}
              srcSet={`${hero480} 480w, ${hero720} 720w, ${hero960} 960w, ${hero1327} 1327w`}
              sizes="(min-width: 720px) min(44vw, 604px), 95vw"
              width={1327}
              height={1014}
              alt=""
              aria-hidden="true"
              draggable={false}
              decoding="async"
              {...{ fetchpriority: "high" }}
              className="entry-hero-art"
            />
            <button
              type="button"
              className="welcome-scroll"
              aria-label={t("entry.skipToJourneys")}
              aria-controls="journeys"
              onClick={showJourneys}
            >
              <ChevronDown aria-hidden="true" size={44} viewBox="4 4 16 16" />
            </button>
          </section>
          <WelcomeCards {...choices} />
        </main>
      </div>
      <WelcomeFooter {...choices} />
    </div>
  );
}
