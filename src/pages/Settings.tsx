import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";

import { ChevronForward } from "@/components/icons/symbols";
import BackButton from "@/components/shared/BackButton";
import { LIST_GROUP, REGISTER_ROW, ROW_ICON } from "@/components/shared/register";
import { ACCOUNT_PATH, SETTINGS_PATH } from "@/components/layout/workspace-nav";
import { WELCOME_PATH, hasSession } from "@/data/navigation";
import { useIsWide } from "@/hooks/use-mobile";
import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

import { SectionBody, VersionLines } from "./SettingsSection";
import {
  SETTINGS_GROUPS,
  firstReadableSection,
  isSettingsSection,
  sectionIndex,
  sectionReadable,
  type SettingsSectionId,
} from "./settings-sections";
import "./settings.css";

/**
 * PARAMÈTRES (Nidz 1.7 §23) — behind the gear of Compte, shared by both
 * spaces. Eight sections in three categories (ETHALA 1.6):
 *
 *   Compte et confidentialité — Sécurité du compte · Confidentialité et
 *   données · Gestion du compte
 *   Préférences de l'application — Notifications · Langue et accessibilité ·
 *   Localisation
 *   Assistance et informations — Aide et assistance · Informations légales
 *
 * The rail names sections only; what each holds is said once, beside it.
 *
 * ONE page for `/settings` and `/settings/:section` (ETHALA 1.5, D06), so the
 * rail stays mounted while the section beside it changes:
 *
 *  - On a phone, `/settings` is the index and a section is its own screen,
 *    reached by a new history entry: Back returns to the index.
 *  - From 1024 px, the rail sits beside the open section, and `/settings`
 *    shows the first section this device may read IN PLACE — no redirect, so
 *    Back never lands on an address that bounces forward. Choosing another
 *    section REPLACES the entry and keeps focus on the rail; Back leaves
 *    Paramètres for wherever the person came from.
 *
 * Only controls that do something in this prototype exist; what needs a
 * server is named once, in words, where it belongs — never a dead switch.
 * Payments, receipts and payouts have no section at all: there is no
 * payment in ETHALA, and an empty « Moyens de paiement » page would imply
 * one is coming (the slot is documented in docs/NIDZ-1.7-NAVIGATION.md).
 */
export default function Settings() {
  const { t } = useTranslation();
  const { section } = useParams();
  const { hash } = useLocation();
  const { state } = useDemo();
  const wide = useIsWide();
  const session = hasSession(state);
  const asked = isSettingsSection(section) ? section : null;
  const shown: SettingsSectionId | null = asked ?? (wide ? firstReadableSection(session) : null);

  /* A section chosen in the rail opens at its top. The shell moves neither the
     scroll nor the focus for an in-place choice; the page brings its pane into
     view itself, and never on arrival (Back restores the browser's scroll). */
  const arrived = useRef(false);
  useEffect(() => {
    if (!arrived.current) {
      arrived.current = true;
      return;
    }
    if (wide && window.scrollY > 0) window.scrollTo({ top: 0, behavior: "auto" });
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The 1.6 address of the reset (`/settings#reset`, linked from Aide) now
     lives in « Gestion du compte ». */
  if (!section && hash === "#reset") return <Navigate to="/settings/account#reset" replace />;
  if (section !== undefined && !asked) return <Navigate to={SETTINGS_PATH} replace />;
  if (asked && !sectionReadable(asked, session)) return <Navigate to={WELCOME_PATH} replace />;

  const pageTitle = shown ? t(`settings.sections.${shown}.title`) : t("settings.title");

  return (
    <div className="container pb-6 pt-2 md:pb-10 md:pt-6">
      <Helmet>
        <title>
          {t("common.appName")} — {pageTitle}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>

      {wide ? (
        <div className="settings-page">
          <BackButton fallback={ACCOUNT_PATH} />
          <h1 className="text-h1 font-semibold text-foreground">{t("settings.title")}</h1>
          <div className="settings-columns mt-8 grid grid-cols-[19rem_minmax(0,1fr)] items-start gap-10 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-16">
            <div className="sticky top-24">
              <SectionRail current={shown} />
              <VersionLines className="mt-5 px-3" />
            </div>
            {shown && <SectionPane shown={shown} />}
          </div>
        </div>
      ) : shown ? (
        <div className="mx-auto max-w-[720px]">
          <BackButton fallback={SETTINGS_PATH} />
          <SectionHead id={shown} level={1} />
          <div className="mt-6">
            <SectionBody id={shown} nested={false} />
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-[720px]">
          <BackButton fallback={ACCOUNT_PATH} />
          <h1 className="text-h1 font-semibold text-foreground">{t("settings.title")}</h1>
          <SectionIndex />
          <VersionLines className="mt-6 px-1" />
        </div>
      )}
    </div>
  );
}

function SectionHead({ id, level }: { id: SettingsSectionId; level: 1 | 2 }) {
  const { t } = useTranslation();
  const title = t(`settings.sections.${id}.title`);
  return (
    <>
      {level === 1 ? (
        <h1 className="text-h1 font-semibold text-foreground">{title}</h1>
      ) : (
        <h2 id="settings-section-title" className="text-[1.5rem] font-semibold leading-tight tracking-[-0.01em] text-foreground">
          {title}
        </h2>
      )}
      <p className={cn("max-w-[64ch] text-ui text-muted-foreground", level === 1 ? "mt-1.5" : "mt-2")}>
        {t(`settings.sections.${id}.line`)}
      </p>
    </>
  );
}

/** The categories' names, above their sections in both menus: ordinary
    section titles. */
function GroupLabel({ id, children }: { id: string; children: string }) {
  return (
    /* Under the page title on a phone; over the rows' icons in the rail. */
    <p id={id} className="text-name lg:px-3 font-semibold text-foreground">
      {children}
    </p>
  );
}

/**
 * The open section beside the rail. A change of section slides on the block
 * axis, in the rail's direction: a section further down rises from below
 * while the one it replaces leaves upward, and the reverse going up (the
 * booking panel's step motion — same distance, duration and curve). Only
 * this column moves; the rail and the page stay put.
 *
 * The leaving section is a still copy of what was on screen (no ids, inert,
 * hidden from assistive technology), so the new one is live at once and a
 * further choice simply replaces the copy — interruptible at any point.
 */
function SectionPane({ shown }: { shown: SettingsSectionId }) {
  const pane = useRef<HTMLElement>(null);
  const ghostHost = useRef<HTMLDivElement>(null);
  const last = useRef(shown);
  const direction = useRef<"advance" | "retreat" | null>(null);
  const snapshot = useRef<{ node: HTMLElement; opacity: string; transform: string } | null>(null);

  if (last.current !== shown) {
    direction.current = sectionIndex(shown) > sectionIndex(last.current) ? "advance" : "retreat";
    last.current = shown;
    const node = pane.current;
    if (node) {
      /* Start the copy where the outgoing section actually is, even mid-arrival. */
      const style = getComputedStyle(node);
      snapshot.current = { node: node.cloneNode(true) as HTMLElement, opacity: style.opacity, transform: style.transform };
    }
  }

  useLayoutEffect(() => {
    const host = ghostHost.current;
    const taken = snapshot.current;
    snapshot.current = null;
    if (!host || !taken) return;
    host.replaceChildren();
    if (motionReduced()) return;
    const ghost = taken.node;
    for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>("[id]")]) el.removeAttribute("id");
    ghost.removeAttribute("aria-labelledby");
    ghost.classList.remove("page-in");
    ghost.inert = true;
    host.append(ghost);
    const leave = ghost.animate(
      [
        { opacity: taken.opacity, transform: taken.transform === "none" ? "none" : taken.transform },
        { opacity: 0, transform: `translateY(${direction.current === "advance" ? -16 : 16}px)` },
      ],
      { duration: MOTION.reveal, easing: EASE_MOVE, fill: "forwards" },
    );
    leave.finished.then(() => ghost.remove(), () => ghost.remove());
  }, [shown]);

  return (
    <div className="settings-panes relative min-w-0">
      <div ref={ghostHost} aria-hidden="true" className="settings-ghost" />
      <section
        ref={pane}
        key={shown}
        aria-labelledby="settings-section-title"
        /* No slide on arrival: the page's own entrance already plays. */
        className={cn("settings-pane min-w-0", direction.current && "page-in")}
        data-step-motion={direction.current ?? undefined}
      >
        <SectionHead id={shown} level={2} />
        <div className="mt-8">
          <SectionBody id={shown} nested />
        </div>
      </section>
    </div>
  );
}

/** A phone's index: the categories, each row its own screen. */
function SectionIndex() {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("settings.title")} className="mt-6 space-y-6">
      {SETTINGS_GROUPS.map((group) => (
        <section key={group.id} aria-labelledby={`settings-index-${group.id}`}>
          <GroupLabel id={`settings-index-${group.id}`}>{t(`settings.groups.${group.id}`)}</GroupLabel>
          <div className={cn("mt-2", LIST_GROUP)}>
            {group.sections.map(({ id, icon: Icon }) => (
              <Link key={id} to={`${SETTINGS_PATH}/${id}`} className={REGISTER_ROW}>
                <span aria-hidden="true" className={ROW_ICON}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1 font-medium text-foreground">{t(`settings.sections.${id}.title`)}</span>
                <ChevronForward className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </nav>
  );
}

/** The wide screen's rail, by category. ONE outlined capsule slides to the
    open section — the header bar's indicator, on the block axis, with its
    duration and curve — and `aria-current` names it, never colour alone. A
    choice replaces the entry and is marked in place (`inPlace`), so the page
    keeps focus on the rail. */
function SectionRail({ current }: { current: SettingsSectionId | null }) {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const [capsule, setCapsule] = useState<{ y: number; height: number; instant: boolean; hidden: boolean } | null>(null);

  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const measure = (instant: boolean) => {
      const active = box.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!active) return setCapsule((c) => (c ? { ...c, hidden: true } : c));
      const y = active.getBoundingClientRect().top - box.getBoundingClientRect().top;
      const height = active.offsetHeight;
      setCapsule((c) =>
        c && !c.hidden && Math.abs(c.y - y) < 0.5 && c.height === height
          ? c
          : { y, height, hidden: false, instant: instant || !c || c.hidden },
      );
    };
    measure(false);
    const observer = new ResizeObserver(() => measure(true));
    observer.observe(box);
    return () => observer.disconnect();
  }, [current]);

  return (
    <nav aria-label={t("settings.title")}>
      {/* Gaps between the groups only: `space-y` would also push the first
          group down (the capsule is the first child), and the rail would
          start lower than the section title beside it. */}
      <div ref={root} className="relative isolate [&>section+section]:mt-7">
        {capsule && (
          <span
            aria-hidden="true"
            className={cn(
              "settings-mark absolute inset-x-0 top-0 -z-10 rounded-2xl bg-card",
              capsule.instant
                ? "transition-[opacity] duration-200"
                : "transition-[transform,height,opacity] duration-300 ease-move motion-reduce:transition-none",
              capsule.hidden && "opacity-0",
            )}
            style={{ height: capsule.height, transform: `translateY(${capsule.y}px)` }}
          />
        )}
        {SETTINGS_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`settings-rail-${group.id}`}>
            <GroupLabel id={`settings-rail-${group.id}`}>{t(`settings.groups.${group.id}`)}</GroupLabel>
            <ul role="list" className="mt-2 grid gap-1">
              {group.sections.map(({ id, icon: Icon }) => {
                const active = id === current;
                return (
                  <li key={id}>
                    <Link
                      to={`${SETTINGS_PATH}/${id}`}
                      replace
                      state={{ inPlace: true }}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-14 items-center gap-3.5 rounded-2xl px-3 py-2 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                        !active && "hover:bg-card/60",
                        active && !capsule && "settings-mark relative bg-card",
                      )}
                    >
                      <span aria-hidden="true" className={ROW_ICON}>
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1 text-ui font-medium text-foreground">{t(`settings.sections.${id}.title`)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  );
}
