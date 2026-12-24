import { PanelFlow } from "./panel-flow";
import { useContext, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";

import { useStepMotion } from "@/hooks/use-step-motion";
import { useLocation } from "react-router-dom";
import BackButton, { BackControl } from "@/components/shared/BackButton";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import { cn } from "@/lib/utils";

/**
 * The shell every step of the owner and sitter flows is built on.
 *
 * One shell, so the two sides of the marketplace cannot drift into two
 * different products (design system §22 — "ne pas créer deux applications
 * entièrement séparées"). It gives each step the same parts: a slim top bar,
 * the question, the fields, and one dominant action.
 *
 * Layout notes:
 *  - `min-h-dvh` flex column with the action bar last: on a short step the bar
 *    sits under the content, on a long one it pins to the bottom edge, so the
 *    primary action is always in thumb reach without ever overlaying a field
 *    (§15, §30).
 *  - The back control is `BackButton`, shared with the browsable shell so both
 *    sides of the app have one back affordance rather than two that drift. It
 *    sits at the inline start, which is top-right in Arabic (§34).
 *  - Focus and scroll are managed here rather than in fifteen screens: React
 *    Router resets neither, so without this a keyboard user loses their place
 *    on every step and a screen-reader user hears nothing on navigation.
 */
export default function FlowScreen({
  backTo,
  backLabel,
  progress,
  title,
  intro,
  children,
  action,
  secondaryAction,
  footNote,
  headerExtra,
  wide = false,
  /** Changes to this value re-run the scroll-and-focus reset. Pass the step
      key when several steps share one mounted FlowScreen. */
  stepKey,
  topEnd,
  titleAdornment,
  introId,
  aside,
}: {
  /** ETHALA 1.5: a column beside the stage from 1024 px (the request's steps).
      With it, the action row sits after the fields inside the stage there,
      and the pinned bar serves narrower screens only. Hidden below 1024 px:
      the step must still read whole without it. */
  aside?: ReactNode;
  /** An id on the intro, for a group the question labels. */
  introId?: string;
  /** A control at the inline end of the top bar (e.g. the language). */
  topEnd?: ReactNode;
  /** Beside the title — an « ! » that explains why the step asks. */
  titleAdornment?: ReactNode;
  /** Where back goes. Omit on a root screen: the audit is explicit that root
      screens carry no back control (Audit p.23).

      A path rather than a callback, because the value a step actually needs to
      supply is its logical parent — every screen was writing the same
      `useBack(parent)` line to turn one into the other. `BackButton` owns that
      now. */
  backTo?: string;
  backLabel?: string;
  /** Discreet completion indicator, for the multi-step sitter profile builder.
      Deliberately no "Étape 4 sur 7" text (Audit p.363) — the position is
      exposed to assistive technology, not printed on the screen. */
  progress?: { current: number; total: number; label: string };
  title: string;
  intro?: string;
  children?: ReactNode;
  /** The one dominant action for this step. */
  action?: ReactNode;
  secondaryAction?: ReactNode;
  /** Small print under the action — privacy notes, demo markers. */
  footNote?: ReactNode;
  /** Rendered between the intro and the fields, full column width. */
  headerExtra?: ReactNode;
  /** Widen the column for steps that show a summary rather than a form. */
  wide?: boolean;
  stepKey?: string;
}) {
  const { t } = useTranslation();
  const panel = useContext(PanelFlow);
  const embedded = !!panel;
  const heading = useRef<HTMLHeadingElement>(null);
  const { fill, content } = useStepMotion(progress?.current, progress?.total);
  const location = useLocation();
  const { pathname } = location;
  const shown = useRef<string | null>(null);
  const guided = Boolean(progress) || /^\/(register|login|owner\/need|sitter\/apply)(\/|$)/.test(pathname);

  useEffect(() => {
    if (embedded) heading.current?.closest("[data-animal-profile]")?.scrollTo({ top: 0 });
    /* The next question of this same screen starts at its top. Arriving on
       a screen is the router's (`placeScreen`). */
    else if (shown.current === pathname) window.scrollTo({ top: 0, behavior: "instant" });
    shown.current = pathname;
    /* No visible ring: `:focus-visible` also matches programmatic focus, so a
       ring would box the heading on every arrival including mouse ones — the
       same trade-off a skip link makes. */
    heading.current?.focus({ preventScroll: true });
    // Only a new question moves the page, not the address on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey, title, embedded]);

  const measure = wide ? "max-w-[720px]" : "max-w-[560px]";
  const hasTopBar = Boolean(backTo || progress || topEnd);
  const hasActions = Boolean(action || secondaryAction || footNote);

  const actions = (
    <>
      {footNote && <div className="mb-3 text-sm text-muted-foreground">{footNote}</div>}
      {/* DOM order is primary then secondary, so assistive technology
          and the tab order reach the dominant action first. Reversed
          on mobile so it is also the one closest to the thumb. */}
      <div
        className={cn(
          "step-actions flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center",
          /* Full width on mobile, intrinsic on desktop (§17). */
          "[&>*]:w-full sm:[&>*]:w-auto",
        )}
      >
        {action}
        {secondaryAction}
      </div>
    </>
  );

  const track = progress ? (
    <div
      role="progressbar"
      aria-label={t("common.progress")}
      aria-valuemin={0}
      aria-valuemax={progress.total}
      aria-valuenow={progress.current}
      aria-valuetext={progress.label}
      /* `--track` exists for exactly this (see src/index.css): a
         light neutral would vanish against the mist ground. */
      className="mx-auto h-1.5 w-full flex-1 overflow-hidden rounded-full bg-track/60"
    >
      <div
        ref={fill} data-step-fill=""
        className="h-full origin-left rounded-full bg-primary rtl:origin-right"
        style={{ transform: `scaleX(${progress.current / progress.total})` }}
      />
    </div>
  ) : (
    <span className="flex-1" />
  );

  if (panel) return (
    <div data-panel-flow="" className={progress ? "flow-steps" : undefined}>
      <div className="mb-4 flex min-h-11 items-center gap-4 pe-14">
        <BackControl onClick={panel.back} className="shadow-none" />
        {panel.label && <span className="min-w-0 truncate text-sm font-medium text-primary animate-fade-in">{panel.label}</span>}
        {track}
      </div>
      <div ref={content} key={stepKey ?? title} className="page-in">
        <div className="flex items-center gap-2">
          <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">{title}</h2>
          {titleAdornment}
        </div>
        {intro && <p id={introId} className="mt-2 text-muted-foreground">{intro}</p>}
        {headerExtra}
        <div className="mt-5 pb-3">{children}</div>
      </div>
      {hasActions && <div className="sticky bottom-0 z-10 bg-card py-4">{actions}</div>}
    </div>
  );

  return (
    /* `has-pinned-action` is what src/index.css keys the bottom scroll padding
       on — the document is the scroll container, but only a screen with a
       pinned action bar needs the room under it. */
    <div className={cn("has-pinned-action flex min-h-dvh flex-col bg-background", guided && "flow-steps", wide && "flow-wide")}>
      {hasTopBar && (
        /* The same bar geometry as the browsable header (`TOP_BAR_ROW`), so
           the back control does not move between a flow step and a profile. */
        <div className={TOP_BAR}>
          <div className={cn(TOP_BAR_ROW, guided && "step-row")}>
            {backTo ? (
              <BackButton fallback={backTo} label={backLabel} />
            ) : (
              <span className="size-11 shrink-0" aria-hidden="true" />
            )}

            {track}

            {/* Nidz 1.7 §22.4: no settings gear on journey steps any more — a
                focused step keeps to its question. Paramètres lives behind
                the gear of Compte; a step that needs something at the end of
                the bar (the language, on the account steps) passes it. */}
            {topEnd ?? <span className="size-11 shrink-0" aria-hidden="true" />}
          </div>
        </div>
      )}

      <main className="flex-1">
        <div className={cn("container pb-10 md:pb-16", hasTopBar ? "pt-2 md:pt-6" : "pt-8 md:pt-12")}>
          <div
            className={cn(
              aside &&
                "lg:mx-auto lg:grid lg:max-w-[1040px] lg:grid-cols-[17rem_minmax(0,40rem)] lg:items-start lg:justify-between lg:gap-x-12",
            )}
          >
          <div ref={content} data-step-motion={location.state?.stepMotion} key={stepKey ?? title} className={cn("page-in mx-auto", measure, aside && "lg:col-start-2 lg:row-start-1 lg:mx-0 lg:max-w-none")}>
            <div className="flex items-start gap-1.5">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-h1 font-semibold text-foreground focus:outline-none md:text-h1-lg"
              >
                {title}
              </h1>
              {titleAdornment && <span className="mt-0.5 shrink-0">{titleAdornment}</span>}
            </div>
            {intro && (
              <p id={introId} className="mt-3 text-base leading-relaxed text-muted-foreground">
                {intro}
              </p>
            )}
            {headerExtra}
            {children && <div className="mt-7 md:mt-9">{children}</div>}
            {aside && hasActions && <div className="mt-9 hidden lg:block">{actions}</div>}
          </div>
          {aside && <div className="hidden lg:sticky lg:top-[5.5rem] lg:col-start-1 lg:row-start-1 lg:block">{aside}</div>}
          </div>
        </div>
      </main>

      {hasActions && (
        <div
          className={cn("sticky bottom-0 z-30 bg-background shadow-chrome-t", aside && "lg:hidden")}
          /* The iOS home indicator overlaps a bottom-pinned bar and erodes the
             44px target underneath it. */
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <div className="container py-3 md:py-4">
            <div className={cn("mx-auto", measure)}>{actions}</div>
          </div>
        </div>
      )}
    </div>
  );
}
