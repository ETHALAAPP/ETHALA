import { useEffect, useMemo, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import hero480 from "@/assets/illustrations/welcome/welcome-woman-480.webp";
import hero720 from "@/assets/illustrations/welcome/welcome-woman-720.webp";
import hero960 from "@/assets/illustrations/welcome/welcome-woman-960.webp";
import hero1327 from "@/assets/illustrations/welcome/welcome-woman-1327.webp";
import JourneyChapters from "@/components/entry/JourneyChapters";
import { useEntryThread } from "@/components/entry/use-entry-thread";
import BrandMark from "@/components/shared/BrandMark";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { LOGIN_PATH, REGISTER_PATH, afterSignInPath, entryChoicePath, hasSession } from "@/data/navigation";
import { useDemo } from "@/state/demo/context";

/**
 * The first screen without a session (ETHALA 1.5 « Le Fil », Gate B).
 *
 *   hero       the promise and the two account actions at the start; the
 *              signature picture (the woman with her dog and cat) whole at
 *              the end, above the fold;
 *   journeys   « Par quoi commencer ? »: the owner's and the sitter's
 *              chapters, each on its space's ground, each with one arrow.
 *
 * One terracotta thread joins them (`useEntryThread`): decorative, never over
 * a word, drawn a section at a time once per session, at rest under reduced
 * motion. The role is chosen here, before any account: each arrow carries its
 * journey in `next` (`entryChoicePath`), and choosing creates nothing. Someone
 * already signed in never sees this screen.
 */
export default function Welcome() {
  const { t, i18n } = useTranslation();
  const { state } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);
  const signedIn = hasSession(state);

  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const heroArt = useRef<HTMLImageElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const owner = useRef<HTMLLIElement>(null);
  const sitter = useRef<HTMLLIElement>(null);
  const ownerArt = useRef<HTMLImageElement>(null);
  const sitterArt = useRef<HTMLImageElement>(null);
  const chapterRefs = useMemo(() => ({ head, list, owner, sitter, ownerArt, sitterArt }), []);
  const threadRefs = useMemo(() => ({ stage, svg, path, heroArt, ...chapterRefs }), [chapterRefs]);
  useEntryThread(threadRefs, i18n.dir(i18n.language) === "rtl", state.preferences.reduceMotion);

  useEffect(() => {
    if (signedIn) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    heading.current?.focus({ preventScroll: true });
  }, [signedIn]);

  if (signedIn) return <Navigate to={afterSignInPath(state)} replace />;

  return (
    <div ref={stage} className="entry-stage min-h-dvh bg-background text-foreground">
      <Helmet>
        <title>
          {t("common.appName")} — {t("entry.title")}
        </title>
        <meta name="description" content={t("entry.subtitle")} />
      </Helmet>

      <a
        href="#journeys"
        className="sr-only z-50 rounded-full bg-primary px-5 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t("entry.skipToJourneys")}
      </a>

      <svg ref={svg} className="entry-thread-layer" aria-hidden="true" focusable="false">
        <path ref={path} className="entry-thread" pathLength={1} d="" />
      </svg>

      {/* A size container: at a large text size on a narrow phone the name
          gives way (14.5em, measured) so the language control — the one a
          visitor who cannot read this page needs — stays on screen. */}
      <header className="entry-wrap entry-bar [container-type:inline-size]">
        <BrandMark className="[&>img]:size-[2.375rem]" nameClassName="[@container_(max-width:14.5em)]:hidden" />
        {/* Quiet on the entry paper: ink, no white chip or shadow — the only
            raised objects here are the actions (ETHALA 1.5 finish review). */}
        <LanguageSwitcher withCode className="bg-transparent shadow-none hover:bg-foreground/[0.06] data-[state=open]:bg-foreground/[0.06]" />
      </header>

      <main>
        <section className="entry-wrap entry-hero" aria-labelledby="entry-title">
          <div className="entry-hero-copy">
            <h1
              ref={heading}
              id="entry-title"
              tabIndex={-1}
              className="text-balance text-display-entry text-foreground focus:outline-none lg:text-display-entry-lg"
            >
              <span className="entry-title-lead">{t("entry.titleLead")}</span> <span className="entry-title-rest">{t("entry.titleRest")}</span>
            </h1>
            <p className="entry-sub mt-4 text-lead text-muted-foreground lg:mt-6">{t("entry.subtitle")}</p>
            <div className="mt-6 flex max-w-[27.5rem] flex-col gap-3 lg:mt-9 lg:max-w-none lg:flex-row lg:flex-wrap">
              <Button asChild size="lg" className="w-full lg:min-h-14 lg:w-auto lg:px-7">
                <Link to={REGISTER_PATH}>{t("welcome.createAccount")}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full bg-background text-primary shadow-[inset_0_0_0_1.5px_hsl(var(--primary))] hover:bg-secondary lg:min-h-14 lg:w-auto lg:px-7"
              >
                <Link to={LOGIN_PATH}>{t("welcome.signIn")}</Link>
              </Button>
            </div>
          </div>
          {/* The signature picture. Decorative: the promise says what it shows. Never mirrored. */}
          <img
            ref={heroArt}
            src={hero960}
            srcSet={`${hero480} 480w, ${hero720} 720w, ${hero960} 960w, ${hero1327} 1327w`}
            sizes="(min-width: 1024px) min(55vw, 820px), 100vw"
            width={1327}
            height={1014}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            {...{ fetchpriority: "high" }}
            className="entry-hero-art entry-rise"
          />
        </section>

        <JourneyChapters
          refs={chapterRefs}
          owner={{ to: entryChoicePath(state, "owner") }}
          sitter={{ to: entryChoicePath(state, "sitter") }}
          heading={
            <>
              <h2 id="journeys-title" className="text-balance text-persuade-2 font-semibold text-foreground">
                {t("start.choose")}
              </h2>
              <p className="mt-3.5 max-w-[40ch] text-lead text-muted-foreground">{t("register.intro")}</p>
            </>
          }
        />
      </main>
    </div>
  );
}
