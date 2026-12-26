import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import hero480 from "@/assets/illustrations/welcome/welcome-woman-480.webp";
import hero720 from "@/assets/illustrations/welcome/welcome-woman-720.webp";
import hero960 from "@/assets/illustrations/welcome/welcome-woman-960.webp";
import hero1327 from "@/assets/illustrations/welcome/welcome-woman-1327.webp";
import plaque309 from "@/assets/illustrations/welcome/ethala-plaque-309.webp";
import plaque618 from "@/assets/illustrations/welcome/ethala-plaque-618.webp";
import WelcomeCards from "@/components/entry/WelcomeCards";
import WelcomeFooter from "@/components/entry/WelcomeFooter";
import WelcomePaws from "@/components/entry/WelcomePaws";
import BrandMark from "@/components/shared/BrandMark";
import { ThemeToggle } from "@/components/shared/ThemeControls";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { LOGIN_PATH, afterSignInPath, entryChoicePath, hasSession } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";
import "@/components/entry/welcome.css";
import "@/components/entry/welcome-motion.css";
import { motionReduced } from "@/lib/motion";
import { isCovered, liftCover } from "@/lib/start";

export default function Welcome() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  /* index.html drew this very picture before the code came: it does not
     arrive a second time (no preview, no entrance), it is uncovered. */
  const [covered] = useState(isCovered);
  const signedIn = hasSession(state);

  useEffect(() => void liftCover(picture.current), []);

  useEffect(() => {
    if (signedIn) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    heading.current?.focus({ preventScroll: true });
  }, [signedIn]);

  if (signedIn) return <Navigate to={afterSignInPath(state)} replace />;

  const choices = { owner: entryChoicePath(state, "owner"), sitter: entryChoicePath(state, "sitter") };
  /* The word and what closes the sentence after it, in one colour. */
  const rest = t("entry.titleRest");
  const at = rest.indexOf(t("entry.highlight"));

  function showJourneys() {
    const section = document.getElementById("journeys");
    if (!section) return;
    // Align the full section without the app's sticky-header scroll padding.
    const top = window.scrollY + section.getBoundingClientRect().top;
    section.focus({ preventScroll: true });
    window.scrollTo({ top, behavior: motionReduced() ? "instant" : "smooth" });
  }

  return (
    <div className="welcome min-h-dvh" data-uncovered={covered || undefined}>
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
            <LanguageSwitcher withCode className="bg-transparent text-primary shadow-none hover:bg-primary-soft" />
            <ThemeToggle className="text-primary hover:bg-primary-soft" />
          </div>
        </header>
        <main>
          <section className="welcome-wrap entry-hero" aria-labelledby="entry-title">
            <div>
              <h1 ref={heading} id="entry-title" tabIndex={-1} className="focus:outline-none">
                <span>{t("entry.titleLead")}</span>{" "}
                <span>{at < 0 ? rest : <>{rest.slice(0, at)}<mark>{rest.slice(at)}</mark></>}</span>
              </h1>
              <p>{t("entry.welcomeIntro")}</p>
            </div>
            {/* The garden plaque stands behind the people and animals: one
                frame with the picture's proportions, the plaque under the
                transparent illustration, so the characters overlap it.
                The first visit shows the same words and pictures before any
                code is here: keep `scripts/first-screen.ts` in step. */}
            <span className="entry-hero-art welcome-hero-stage" aria-hidden="true">
              <span className="welcome-hero-frame">
                <ProgressiveImage
                  preview={covered ? null : PREVIEW.plaque}
                  src={plaque309}
                  srcSet={`${plaque309} 309w, ${plaque618} 618w`}
                  sizes="(min-width: 720px) min(13vw, 182px), 29vw"
                  width={618}
                  height={831}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="welcome-plaque"
                />
                <ProgressiveImage
                  ref={picture}
                  preview={covered ? null : PREVIEW.welcome}
                  src={hero960}
                  srcSet={`${hero480} 480w, ${hero720} 720w, ${hero960} 960w, ${hero1327} 1327w`}
                  sizes="(min-width: 720px) min(44vw, 604px), 95vw"
                  width={1327}
                  height={1014}
                  alt=""
                  draggable={false}
                  decoding="async"
                  {...{ fetchpriority: "high" }}
                  className="welcome-hero-people"
                />
              </span>
            </span>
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
