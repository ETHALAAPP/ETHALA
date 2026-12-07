import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import ownerArt600 from "@/assets/illustrations/journeys/owner-600.webp";
import ownerArt1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import { Leash, Suitcase } from "@/components/icons/ethala-icons";
import BrandMark from "@/components/shared/BrandMark";
import { WELCOME_PATH, hasSession, workspaceHome } from "@/data/navigation";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

/**
 * The first choice of activity, right after an account is opened (ETHALA 1.0
 * §3.2) — the « Immersive Organic Split ».
 *
 * Two halves of equal weight, stacked, joined by one soft asymmetric curve:
 *
 *   top     owner, beige ground, the golden retriever and the calico cat on
 *           the end side, a suitcase, « Faire garder mon animal »;
 *   bottom  sitter, deep-teal ground, the sitter with the dog and the cat on
 *           the start side, a leash, « Devenir pet-sitter ».
 *
 * EACH HALF IS ONE LINK, whole: picture, words and empty space. No button,
 * no arrow. The curve is painted by the sitter link (its SVG lets clicks
 * through everywhere it is transparent), so the two hit areas meet along the
 * curve you see and never overlap.
 *
 * A choice of where to START, not a role: one account keeps both spaces and
 * Compte switches between them. Choosing the sitter side does not move the
 * active space until a profile is published (the reducer's rule).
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

  /* The press: the words settle back a hair while the picture leans in —
     felt under the thumb, 160 ms, gone under reduced motion. */
  const half = cn(
    "group relative flex min-h-[17rem] flex-[1_1_0px] flex-col outline-none",
    "focus-visible:ring-[3px] focus-visible:ring-inset",
  );
  const copy =
    "relative z-10 flex max-w-[16rem] flex-col gap-3 transition-transform duration-150 ease-out group-active:scale-[0.98] sm:max-w-sm";
  const tile = "flex size-12 shrink-0 items-center justify-center rounded-full [@media(max-height:640px)]:size-10";
  const title =
    "text-balance text-[clamp(1.625rem,6.6vw,2.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] [@media(max-height:640px)]:text-[1.375rem]";
  /* In flow on a phone: grows into the height left under the words, and
     never below a readable size (the page scrolls on very short screens). */
  const art =
    "pointer-events-none min-h-[7rem] w-full flex-[1_1_0px] select-none object-contain transition-transform duration-300 ease-out group-active:scale-[1.02] [@media(hover:hover)]:group-hover:scale-[1.02]";

  return (
    <main className="relative flex min-h-dvh flex-col">
      <Helmet>
        <title>
          {t("common.appName")} — {t("start.choose")}
        </title>
      </Helmet>

      {/* Context, not a control: clicks pass through to the owner half. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-5 pt-[max(0.875rem,env(safe-area-inset-top))] md:px-10">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <BrandMark withName={false} />
          <h1 ref={heading} tabIndex={-1} className="text-sm font-medium leading-tight text-foreground/80 focus:outline-none">
            <span className="block">{t("start.hello", { name })}</span>
            <span className="block text-muted-foreground">{t("start.choose")}</span>
          </h1>
        </div>
      </div>

      {/* OWNER — the top half. On a phone the picture follows the words and
          takes whatever height is left, so the two never collide whatever the
          screen; from md it stands beside them. */}
      <Link
        to="/owner/need/pet"
        onClick={() => dispatch({ type: "setWorkspace", workspace: "owner" })}
        className={cn(half, "overflow-hidden bg-owner pb-12 pt-[calc(max(0.875rem,env(safe-area-inset-top))+4.25rem)] focus-visible:ring-primary md:pb-28")}
      >
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 md:static md:px-10">
          <div className={cn(copy, "welcome-rise")}>
            <span className={tile + " bg-owner-surface text-primary shadow-pill"}>
              <Suitcase className="size-6" aria-hidden="true" strokeWidth={1.75} />
            </span>
            <span className={cn(title, "text-foreground")}>{t("start.owner.title")}</span>
            <span className="text-base leading-snug text-muted-foreground md:text-lg">{t("start.owner.body")}</span>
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
              "-mt-4 max-h-[22rem] origin-bottom-right object-right-bottom rtl:origin-bottom-left rtl:object-left-bottom",
              "md:absolute md:bottom-20 md:end-[max(2.5rem,calc((100vw-72rem)/2+2.5rem))] md:mt-0 md:h-[74%] md:max-h-[26rem] md:min-h-0 md:w-auto md:max-w-[56%] md:flex-none",
            )}
          />
        </div>
      </Link>

      {/* SITTER — the bottom half; its curve is the seam. */}
      <Link
        to={sitterTo}
        className={cn(
          half,
          /* Clipped sideways only: the curve rises above the box. */
          "overflow-x-clip bg-primary pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 text-primary-foreground focus-visible:ring-white md:pt-10",
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 -top-[2.75rem] h-12 w-full rtl:-scale-x-100 md:-top-[4.75rem] md:h-20"
        >
          {/* Painted, so it is part of this link; the rest of the box is
              transparent to the pointer. */}
          <path
            className="pointer-events-auto fill-primary"
            d="M0 78C168 30 330 18 520 52c170 30 270 74 470 62 196-12 300-86 450-92V120H0Z"
          />
        </svg>
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 md:static md:px-10">
          <div className={cn(copy, "welcome-rise self-end [animation-delay:90ms]")}>
            <span className={tile + " bg-white/10 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25)]"}>
              <Leash className="size-6" aria-hidden="true" strokeWidth={1.75} />
            </span>
            <span className={cn(title, "text-white")}>{t("start.sitter.title")}</span>
            <span className="text-base leading-snug text-primary-on-deep md:text-lg">{t("start.sitter.body")}</span>
          </div>
          <img
            src={sitterArt600}
            srcSet={`${sitterArt600} 600w, ${sitterArt1200} 1200w`}
            sizes="(min-width: 768px) 560px, 90vw"
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            className={cn(
              art,
              "mt-2 max-h-[22rem] origin-bottom-left object-left-bottom rtl:origin-bottom-right rtl:object-right-bottom",
              "md:absolute md:bottom-0 md:start-[max(2.5rem,calc((100vw-72rem)/2+2.5rem))] md:mt-0 md:h-[86%] md:max-h-[26rem] md:min-h-0 md:w-auto md:max-w-[52%] md:flex-none",
            )}
          />
        </div>
      </Link>
    </main>
  );
}
