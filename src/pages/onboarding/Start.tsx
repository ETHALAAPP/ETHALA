import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import ownerArt600 from "@/assets/illustrations/journeys/owner-600.webp";
import ownerArt1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import { ArrowRight } from "lucide-react";

import { Leash, Suitcase } from "@/components/icons/ethala-icons";
import BrandMark from "@/components/shared/BrandMark";
import { WELCOME_PATH, hasSession, workspaceHome } from "@/data/navigation";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

/**
 * The first choice of activity, right after an account is opened.
 *
 * ETHALA 1.2 — two sections, ONE curve, TWO links:
 *
 *   top     owner, beige ground: the words on the start side, the picture
 *           on the end side;
 *   bottom  sitter, deep-teal ground: the picture on the start side (larger
 *           than before), the words on the end side.
 *
 * The seam is one smooth organic curve (a single asymmetric arc), mirrored in
 * Arabic with everything else. Each title keeps its subtitle, and the
 * subtitle opens with its pictogram — the suitcase, the leash — inline, in
 * the subtitle's colour, with no circle around it. (The brief's supplied
 * suitcase / dog-walker SVGs and new artwork were not in the repository;
 * the shipped in-app pictograms and pictures stand in until they are —
 * recorded in docs/ETHALA-1.2-PROGRESS.md.)
 *
 * ONLY THE ROUND ARROW UNDER EACH TEXT NAVIGATES. The sections, pictures and
 * words are not clickable any more (the brief): one target per choice, large
 * (56 px), named by its title. Destinations and resume are unchanged — the
 * owner need flow, or wherever the sitter application stands.
 *
 * A choice of where to START, not a role: one account keeps both spaces.
 */
export default function Start() {
  const { t } = useTranslation();
  const { state, dispatch } = useDemo();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;

  const name = state.account?.firstName ?? "";
  const sitterTo = state.sitter ? workspaceHome(state, "sitter") : "/sitter/start";

  const half = "relative flex min-h-[19rem] flex-[1_1_0px] flex-col";
  const copy = "relative z-10 flex max-w-[17rem] flex-col gap-3 sm:max-w-sm";
  const title =
    "text-balance text-[clamp(1.625rem,6.6vw,2.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] [@media(max-height:640px)]:text-[1.375rem]";
  const subtitle = "flex items-start gap-2 text-base leading-snug md:text-lg";
  /* The one control of each section. Press: 0.97 in 150 ms; the arrow leans
     forward on hover only where there is a hover. Both gone under reduced
     motion (index.css). */
  const arrow = cn(
    "group/arrow mt-3 inline-flex size-14 items-center justify-center rounded-full shadow-pill",
    "transition-transform duration-150 ease-out active:scale-[0.97]",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2",
  );
  const arrowIcon =
    "size-6 transition-transform duration-200 ease-out rtl:-scale-x-100 [@media(hover:hover)]:group-hover/arrow:translate-x-0.5 rtl:[@media(hover:hover)]:group-hover/arrow:-translate-x-0.5";
  const art = "pointer-events-none min-h-[8rem] w-full flex-[1_1_0px] select-none object-contain";

  return (
    <main className="relative flex min-h-dvh flex-col">
      <Helmet>
        <title>
          {t("common.appName")} — {t("start.choose")}
        </title>
      </Helmet>

      <div className="absolute inset-x-0 top-0 z-20 px-5 pt-[max(0.875rem,env(safe-area-inset-top))] md:px-10">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <BrandMark withName={false} />
          <h1 ref={heading} tabIndex={-1} className="text-sm font-medium leading-tight text-foreground/80 focus:outline-none">
            <span className="block">{t("start.hello", { name })}</span>
            <span className="block text-muted-foreground">{t("start.choose")}</span>
          </h1>
        </div>
      </div>

      {/* OWNER — words first, picture on the end side. */}
      <section
        aria-labelledby="start-owner"
        className={cn(half, "overflow-hidden bg-owner pb-14 pt-[calc(max(0.875rem,env(safe-area-inset-top))+4.25rem)] md:pb-28")}
      >
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 md:static md:px-10">
          <div className={cn(copy, "welcome-rise")}>
            <h2 id="start-owner" className={cn(title, "text-foreground")}>
              {t("start.owner.title")}
            </h2>
            <p className={cn(subtitle, "text-muted-foreground")}>
              <Suitcase className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>{t("start.owner.body")}</span>
            </p>
            <Link
              to="/owner/need/pet"
              aria-labelledby="start-owner"
              onClick={() => dispatch({ type: "setWorkspace", workspace: "owner" })}
              className={cn(arrow, "bg-primary text-primary-foreground focus-visible:ring-primary focus-visible:ring-offset-[hsl(var(--owner-ground))]")}
            >
              <ArrowRight className={arrowIcon} aria-hidden="true" strokeWidth={2} />
            </Link>
          </div>
          <img
            src={ownerArt600}
            srcSet={`${ownerArt600} 600w, ${ownerArt1200} 1200w`}
            sizes="(min-width: 768px) 600px, 90vw"
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className={cn(
              art,
              "-mt-2 max-h-[20rem] object-right-bottom rtl:object-left-bottom",
              "md:absolute md:bottom-20 md:end-[max(2.5rem,calc((100vw-72rem)/2+2.5rem))] md:mt-0 md:h-[72%] md:max-h-[26rem] md:min-h-0 md:w-auto md:max-w-[min(54%,calc(min(100%,72rem)-29rem))] md:flex-none",
            )}
          />
        </div>
      </section>

      {/* SITTER — picture on the start side, words on the end side; its
          curve is the seam. */}
      <section
        aria-labelledby="start-sitter"
        className={cn(half, "overflow-x-clip bg-primary pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-primary-foreground md:pt-10")}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -top-[2.75rem] h-12 w-full rtl:-scale-x-100 md:-top-[4.75rem] md:h-20"
        >
          {/* One smooth asymmetric arc — a single bend, no wave. */}
          <path className="fill-primary" d="M0 104C300 22 760 -6 1060 30c160 19 280 44 380 62V120H0Z" />
        </svg>
        {/* Each picture is capped to the room the copy column leaves —
            the container (72rem at most) minus the 24rem column, its 2.5rem
            padding on both sides and a 1.5rem gap — so a title, subtitle or
            arrow never sits on the artwork at any width. */}
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 md:static md:px-10">
          <div className={cn(copy, "welcome-rise self-end [animation-delay:90ms]")}>
            <h2 id="start-sitter" className={cn(title, "text-white")}>
              {t("start.sitter.title")}
            </h2>
            <p className={cn(subtitle, "text-primary-on-deep")}>
              <Leash className="mt-0.5 size-5 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>{t("start.sitter.body")}</span>
            </p>
            <Link
              to={sitterTo}
              aria-labelledby="start-sitter"
              className={cn(arrow, "bg-white text-primary focus-visible:ring-white focus-visible:ring-offset-[hsl(var(--primary))]")}
            >
              <ArrowRight className={arrowIcon} aria-hidden="true" strokeWidth={2} />
            </Link>
          </div>
          <img
            src={sitterArt600}
            srcSet={`${sitterArt600} 600w, ${sitterArt1200} 1200w`}
            sizes="(min-width: 768px) 680px, 95vw"
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className={cn(
              art,
              "mt-1 max-h-[24rem] object-left-bottom rtl:object-right-bottom",
              "md:absolute md:bottom-0 md:start-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] md:mt-0 md:h-[96%] md:max-h-[32rem] md:min-h-0 md:w-auto md:max-w-[min(60%,calc(min(100%,72rem)-29rem))] md:flex-none",
            )}
          />
        </div>
      </section>
    </main>
  );
}
