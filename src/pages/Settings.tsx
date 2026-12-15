import { useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import BackButton from "@/components/shared/BackButton";
import { LIST_GROUP, REGISTER_ROW, ROW_ICON } from "@/components/shared/register";
import { ACCOUNT_PATH, SETTINGS_PATH } from "@/components/layout/workspace-nav";
import { WELCOME_PATH, hasSession } from "@/data/navigation";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

import { SectionBody, VersionLines } from "./SettingsSection";
import {
  SETTINGS_SECTIONS,
  firstReadableSection,
  isSettingsSection,
  sectionReadable,
  type SettingsSectionId,
} from "./settings-sections";

/**
 * PARAMÈTRES (Nidz 1.7 §23) — behind the gear of Compte, shared by both
 * spaces. Seven categories:
 *
 *   Sécurité et confidentialité · Notifications · Préférences ·
 *   Localisation · Aide et assistance · Informations légales · Gestion du
 *   compte.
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
    <div className="container pb-10 pt-4 md:pb-16 md:pt-8">
      <Helmet>
        <title>
          {t("common.appName")} — {pageTitle}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>

      {wide ? (
        <div className="mx-auto max-w-[1120px]">
          <BackButton fallback={ACCOUNT_PATH} />
          <h1 className="text-h1 font-semibold text-foreground md:text-h1-lg">{t("settings.title")}</h1>
          <div className="mt-8 grid grid-cols-[19rem_minmax(0,1fr)] items-start gap-10 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-16">
            <div className="sticky top-24">
              <SectionRail current={shown} />
              <VersionLines className="mt-5 px-3" />
            </div>
            {shown && (
              <section key={shown} aria-labelledby="settings-section-title" className="min-w-0 animate-in fade-in-0 duration-150">
                <SectionHead id={shown} level={2} />
                <div className="mt-6">
                  <SectionBody id={shown} nested />
                </div>
              </section>
            )}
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
          <h1 className="text-h1 font-semibold text-foreground md:text-h1-lg">{t("settings.title")}</h1>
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
        <h1 className="text-h1 font-semibold text-foreground md:text-h1-lg">{title}</h1>
      ) : (
        <h2 id="settings-section-title" className="text-title font-semibold text-foreground">
          {title}
        </h2>
      )}
      <p className="mt-1.5 max-w-[64ch] text-ui text-muted-foreground">{t(`settings.sections.${id}.line`)}</p>
    </>
  );
}

/** A phone's index: the grouped list, each row its own screen. */
function SectionIndex() {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("settings.title")} className={cn("mt-6", LIST_GROUP)}>
      {SETTINGS_SECTIONS.map(({ id, icon: Icon }) => (
        <Link key={id} to={`${SETTINGS_PATH}/${id}`} className={REGISTER_ROW}>
          <span aria-hidden="true" className={ROW_ICON}>
            <Icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-foreground">{t(`settings.sections.${id}.title`)}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{t(`settings.sections.${id}.line`)}</span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

/** The wide screen's rail: the open section is outlined in ink and named
    `aria-current` — never colour alone. A choice replaces the entry and is
    marked in place (`inPlace`), so the page keeps focus on the rail. */
function SectionRail({ current }: { current: SettingsSectionId | null }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("settings.title")}>
      <ul role="list" className="grid gap-1">
        {SETTINGS_SECTIONS.map(({ id, icon: Icon }) => {
          const active = id === current;
          return (
            <li key={id}>
              <Link
                to={`${SETTINGS_PATH}/${id}`}
                replace
                state={{ inPlace: true }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 items-center gap-3.5 rounded-2xl px-3 py-2.5 text-start transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
                  active ? "bg-card shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))]" : "hover:bg-card/60",
                )}
              >
                <span aria-hidden="true" className={ROW_ICON}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-ui font-medium text-foreground">{t(`settings.sections.${id}.title`)}</span>
                  <span className="mt-0.5 block text-caption text-muted-foreground">{t(`settings.sections.${id}.line`)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
