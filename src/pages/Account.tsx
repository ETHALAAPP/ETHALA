import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";
import { PageHead } from "@/components/layout/deck/pane";
import { CalendarX } from "lucide-react";
import type { ReactNode } from "react";

import { ChevronForward, Eye, Gearshape, PersonCropCircle, QuestionmarkCircle, Scroll } from "@/components/icons/symbols";
import SpaceCard from "@/components/entry/SpaceCard";
import { HomeHeart } from "@/components/icons/ethala-icons";
import { ThemeSwitch } from "@/components/shared/ThemeControls";
import { LIST_GROUP, REGISTER_ROW, ROW_ICON } from "@/components/shared/register";
import { SETTINGS_PATH, ACCOUNT_PATH } from "@/components/layout/workspace-nav";
import { communeWithWilaya, getWilaya } from "@/data/algeria";
import { WELCOME_PATH, hasSession, sitterVisibility } from "@/data/navigation";
import { localized } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { useSwitchWorkspace } from "@/hooks/use-workspace";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

/** The account form, returning here once saved (and Back returning here). */
const EDIT_ACCOUNT = `/owner/account?next=${encodeURIComponent(ACCOUNT_PATH)}`;

/**
 * COMPTE — the person, in one place (Nidz 1.6).
 *
 * The last tab of both bars. 1.5 had one screen called "Compte" that was
 * really the settings: the language picker filled a phone screen before the
 * person's own name appeared, and their animals were a separate tab. The
 * approved split:
 *
 *   Compte       who you are (or that you are browsing without an account),
 *                your two spaces, help and safety;
 *   Paramètres   behind the gear at the top-right — language, security and
 *                privacy, the reset, the test tools.
 *
 * Everything here is a fact the person gave or a door to a real screen.
 * Browsing without an account is stated as a normal state, with what an
 * account is for — never as a wall (public discovery needs nothing).
 *
 * Layout (2026): on a wide screen, two columns that start and end on the
 * same lines — the person on the left (identity, « Mon compte », then the
 * sitter profile, or help and safety), the two spaces on the right, wider,
 * their pictures growing to the left column's height. On a phone, one column with the
 * spaces right after the person. Each layout is rendered in its own order
 * so the reading order is the visual order.
 */
export default function Account() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const switchWorkspace = useSwitchWorkspace();
  const wide = useIsWide();
  const active = state.activeWorkspace === "sitter" && state.sitter ? "sitter" : "owner";
  const account = state.account;
  const visibility = sitterVisibility(state);

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;

  const place = account
    ? (communeWithWilaya(account.communeId, lng) ??
      (account.wilayaId ? localized(getWilaya(account.wilayaId)?.name ?? { en: "", fr: "", ar: "" }, lng) : null))
    : null;

  const identity = account && (
    <section aria-label={t("account.identity.title")} className="surface flex items-center gap-4 p-4">
      {account.photoUrl ? (
        <img src={account.photoUrl} alt="" className="size-portrait-card shrink-0 rounded-full object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className="flex size-portrait-card shrink-0 items-center justify-center rounded-full bg-primary-soft text-h1 font-semibold text-primary"
        >
          {account.firstName.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <bdi className="block break-words text-name font-semibold text-foreground">
          {account.firstName} {account.lastName}
        </bdi>
        <span className="mt-0.5 block break-words text-sm text-muted-foreground">
          {place ? <bdi>{place}</bdi> : t("account.identity.noPlace")}
        </span>
      </span>
    </section>
  );

  const mine = (
    <div className={LIST_GROUP}>
      <Row
        to={EDIT_ACCOUNT}
        icon={<PersonCropCircle className="size-5" />}
        label={t("account.personal.title")}
        line={t("account.personal.line")}
        neutral
      />
      {/* Paramètres, under the personal details (navigation 2026: no
          floating button under the header any more). */}
      <Row
        to={SETTINGS_PATH}
        icon={<Gearshape className="size-5" />}
        label={t("nav.settings")}
        line={t("account.settingsLine")}
        neutral
      />
      <ThemeSwitch className={REGISTER_ROW} iconClassName={cn(ROW_ICON, "bg-foreground/[0.05]")} />
    </div>
  );

  /* The switch: the two space cards of the entry screen, the current one
     marked. The other lands where that side begins (`workspaceHome`,
     NAV-01) — or its first step when it does not exist yet, or the step
     where an unfinished profile stopped. Nothing is erased by switching. */
  const spaces = (
    <section aria-labelledby="account-spaces" className="flex flex-1 flex-col">
      <h2 id="account-spaces" className="text-title font-semibold text-foreground">
        {t("account.spaces.title")}
      </h2>
      <ul className="entry-chapters--compact flex-1">
        {(["owner", "sitter"] as const).map((space) => (
          <SpaceCard
            key={space}
            variant="compact"
            space={space}
            title={t(`account.spaces.${space}`)}
            current={active === space}
            line={
              active === space
                ? t("account.spaces.current")
                : space === "owner"
                  ? t("workspace.toOwner")
                  : visibility === "none"
                    ? t("account.spaces.sitterNone")
                    : visibility === "draft"
                      ? t("account.spaces.sitterDraft")
                      : visibility === "hidden"
                        ? t("account.spaces.sitterHidden")
                        : t("workspace.toSitter")
            }
            door={
              active === space
                ? null
                : space === "sitter" && !state.sitter
                  ? { to: "/sitter/start" }
                  : { onSelect: () => switchWorkspace(space) }
            }
          />
        ))}
      </ul>
    </section>
  );

  /* « Mon profil pet-sitter » — the 1.6 « Mon profil » tab, now here
     (§22.2): every section of the professional profile, its preview and
     its publication status, in one place. */
  const sitter = active === "sitter" && state.sitter && (
    <section aria-labelledby="account-sitter">
      <h2 id="account-sitter" className="text-title font-semibold text-foreground">
        {t("account.sitterProfile.title")}
      </h2>
      <div className={cn("mt-3", LIST_GROUP)}>
        <Row
          to="/sitter/profile"
          icon={<HomeHeart className="size-5" />}
          label={t("account.sitterProfile.sections")}
          line={t(`account.sitterProfile.status.${visibility}`)}
        />
        <Row
          to="/sitter/preview"
          icon={<Eye className="size-5" />}
          label={t("account.sitterProfile.preview")}
          line={t("account.sitterProfile.previewLine")}
        />
        {visibility === "listed" && (
          <Row
            to={`/sitters/${state.sitter.profile.id}`}
            icon={<Eye className="size-5" />}
            label={t("account.publicProfile.title")}
            line={t("account.publicProfile.line")}
          />
        )}
        <Row
          to="/sitter/profile/availability"
          icon={<CalendarX className="size-5" />}
          label={t("account.sitterProfile.availability")}
          line={t("account.sitterProfile.availabilityLine")}
        />
      </div>
    </section>
  );

  const help = (
    <section aria-labelledby="account-help">
      <h2 id="account-help" className="text-title font-semibold text-foreground">
        {t("account.help.title")}
      </h2>
      <div className={cn("mt-3", LIST_GROUP)}>
        <Row to="/help" icon={<QuestionmarkCircle className="size-5" />} label={t("nav.help")} line={t("account.help.helpLine")} />
        <Row
          to="/policies"
          icon={<Scroll className="size-5" />}
          label={t("nav.policies")}
          line={t("account.help.policiesLine")}
        />
      </div>
    </section>
  );

  return (
    <div data-screen-push="" className="container pb-10 pt-3 md:pb-16 md:pt-8">
      <PageHead>
        <title>
          {t("common.appName")} — {t("account.title")}
        </title>
        <meta name="robots" content="noindex" />
      </PageHead>

      <h1 className="sr-only">{t("account.title")}</h1>
      {wide ? (
        <div className="account-columns mx-auto grid max-w-[75rem] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10">
          <div className="flex flex-col gap-8">
            {identity}
            <section aria-labelledby="account-mine">
              <h2 id="account-mine" className="text-title font-semibold text-foreground">
                {t("account.mine.title")}
              </h2>
              <div className="mt-3">{mine}</div>
            </section>
            {sitter || help}
          </div>
          <div className="flex flex-col gap-8">
            {spaces}
            {sitter && help}
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-[720px]">
          {identity}
          <div className={account ? "mt-8" : undefined}>{spaces}</div>
          <div className="mt-8">{mine}</div>
          {sitter && <div className="mt-8">{sitter}</div>}
          <div className="mt-8">{help}</div>
        </div>
      )}
    </div>
  );
}

function Chevron() {
  return <ChevronForward className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />;
}

function Row({ to, icon, label, line, neutral }: { to: string; icon: ReactNode; label: string; line: string; neutral?: boolean }) {
  return (
    <Link to={to} className={REGISTER_ROW}>
      {/* `neutral`: deep-green icon on a neutral tile, no pastel green. */}
      <span aria-hidden="true" className={neutral ? cn(ROW_ICON, "bg-foreground/[0.05]") : ROW_ICON}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{label}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{line}</span>
      </span>
      <Chevron />
    </Link>
  );
}
