import { ChevronForward, Pencil } from "@/components/icons/symbols";
import { ThemeChoices } from "@/components/shared/ThemeControls";
import Disclosure, { FeedbackReveal } from "@/components/shared/Disclosure";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Textarea } from "@/components/ui/textarea";
import { Copy, Download, LogOut, Trash2 } from "lucide-react";

import ConfirmAction from "@/components/shared/ConfirmAction";
import Expandable from "@/components/shared/Expandable";
import { ChipGroup } from "@/components/shared/Chip";
import { LIST_GROUP, REGISTER_ROW } from "@/components/shared/register";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import PlaceField from "@/components/explore/PlaceField";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SupportContent } from "@/components/shared/Support";
import { localId } from "@/data/office";
import { checkLocation, placeName } from "@/data/algeria";
import { accountPlace, sharedPoint, type GivenPlace } from "@/data/location";
import { APP_BUILD, LICENSES } from "@/data/app-info";
import { WELCOME_PATH, sitterVisibility } from "@/data/navigation";
import { ESSENTIAL_TOPICS, OPTIONAL_TOPICS, topicEnabled, type NotificationTopic } from "@/data/preferences";
import { bookingPath } from "@/data/request-draft";
import { isPubliclyListed, sitterNameFor } from "@/data/repository";
import { PHONE_PREFIX } from "@/data/types";
import { SUPPORTED_LOCALES, hasExplicitLocale, setLocale, type AppLocale } from "@/i18n";
import { clearFormDrafts } from "@/hooks/use-form-draft";
import { forgetViews } from "@/lib/view-memory";
import { useAppLocale } from "@/hooks/use-locale";
import { useAction } from "@/hooks/use-action";
import { useSave } from "@/hooks/use-save";
import { startDiagnostic } from "@/lib/diagnostic";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { readStoredRaw } from "@/state/demo/reducer";

import type { SettingsSectionId } from "./settings-sections";
import { isHealthRef, isPhotoRef } from "@/data/media-reference";
import { clearMedia, inlineForExport } from "@/utils/media";

const LOCALE_LABEL_KEY: Record<AppLocale, string> = { en: "common.english", fr: "common.french", ar: "common.arabic" };
const LANGUAGE_OPTIONS: AppLocale[] = [...SUPPORTED_LOCALES];
const EDIT_ACCOUNT = (back: string) => `/owner/account?next=${encodeURIComponent(back)}`;

/** How deep the blocks' headings sit: under the section's own `h1` on a
    phone, under « Paramètres » and the section's `h2` beside the rail. */
const HeadingDepth = createContext<2 | 3>(2);

/**
 * The content of one category of Paramètres (ETHALA 1.7 §23); the page around
 * it — index, rail, title, Back — is `Settings`. Every row is either a control
 * that genuinely changes something here, a link to where that thing lives, or
 * ONE line stating what the prototype cannot do — never a switch that does
 * nothing.
 */
export function SectionBody({ id, nested }: { id: SettingsSectionId; nested: boolean }) {
  return (
    <HeadingDepth.Provider value={nested ? 3 : 2}>
      <div className="space-y-8">
        {id === "security" && <Security />}
        {id === "privacy" && <Privacy />}
        {id === "notifications" && <Notifications />}
        {id === "preferences" && <Preferences />}
        {id === "location" && <LocationPrefs />}
        {id === "help" && <HelpSection />}
        {id === "legal" && <Legal />}
        {id === "account" && <AccountManagement />}
      </div>
    </HeadingDepth.Provider>
  );
}

/** The milestone and, on its own line, the build identifier (OWN-018). */
export function VersionLines({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={cn("text-caption text-muted-foreground", className)}>
      <span className="block">{t("support.version")}</span>
      <span className="block">
        {t("settings.legal.build")}{" "}
        <bdi dir="ltr" className="whitespace-nowrap">
          {APP_BUILD === "dev" ? t("settings.legal.buildDev") : APP_BUILD}
        </bdi>
      </span>
    </p>
  );
}

/* ---------------------------------------------------------------- pieces */

function BlockHeading({ id, children }: { id: string; children: ReactNode }) {
  const depth = useContext(HeadingDepth);
  const Heading = depth === 3 ? "h3" : "h2";
  return (
    <Heading id={id} className={cn("font-semibold text-foreground", depth === 3 ? "text-name" : "text-title")}>
      {children}
    </Heading>
  );
}

function Block({ id, title, children, note }: { id: string; title: string; children: ReactNode; note?: string }) {
  return (
    <section aria-labelledby={id}>
      <BlockHeading id={id}>{title}</BlockHeading>
      {note && <p className="mt-1.5 max-w-[64ch] text-sm text-muted-foreground">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function LinkRow({ to, label, line }: { to: string; label: string; line?: string }) {
  return (
    <Link to={to} className={REGISTER_ROW}>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{label}</span>
        {line && <span className="mt-0.5 block text-sm text-muted-foreground">{line}</span>}
      </span>
      <ChevronForward className="size-5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
    </Link>
  );
}

function InfoRow({ label, line }: { label: string; line: ReactNode }) {
  return (
    <div className={cn(REGISTER_ROW, "items-start hover:bg-transparent")}>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{label}</span>
        <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{line}</span>
      </span>
    </div>
  );
}

function SwitchRow({
  id,
  label,
  line,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  line?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    /* The whole row is the label, so the target is the row (≥ 64 px), not the
       24 px track; a click on the track itself is not repeated by the label. */
    <label htmlFor={id} className={cn(REGISTER_ROW, "hover:bg-transparent", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{label}</span>
        {line && <span className="mt-0.5 block text-sm text-muted-foreground">{line}</span>}
      </span>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

/** The browser's answer for one permission, when it gives one. */
function usePermission(name: "geolocation"): "granted" | "denied" | "prompt" | "unknown" {
  const [value, setValue] = useState<"granted" | "denied" | "prompt" | "unknown">("unknown");
  useEffect(() => {
    let status: PermissionStatus | null = null;
    const update = () => status && setValue(status.state as "granted" | "denied" | "prompt");
    navigator.permissions
      ?.query({ name })
      .then((s) => {
        status = s;
        update();
        s.addEventListener("change", update);
      })
      .catch(() => setValue("unknown"));
    return () => status?.removeEventListener("change", update);
  }, [name]);
  return value;
}

/* ------------------------------------------------ security and privacy */

function Security() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const account = state.account;
  return (
    /* The section's own title already says « Sécurité du compte ». */
    <section aria-label={t("settings.security.accountTitle")} className="space-y-3">
      <div className={LIST_GROUP}>
        <LinkRow
          to={EDIT_ACCOUNT("/settings/security")}
          label={t("settings.security.phone")}
          line={account?.phoneNumber ? `${PHONE_PREFIX} ${account.phoneNumber} · ${t("settings.security.unverified")}` : t("settings.security.noPhone")}
        />
        <InfoRow
          label={t("settings.security.method")}
          line={account?.signInMethod ? t(`settings.security.methodValue.${account.signInMethod}`) : t("settings.security.methodLocal")}
        />
        <InfoRow label={t("settings.security.session")} line={t("settings.security.sessionLine")} />
      </div>
      <Expandable label={t("settings.security.unavailableTitle")}>
        <p className="px-1 text-sm leading-relaxed text-muted-foreground">{t("settings.security.notAvailable")}</p>
      </Expandable>
    </section>
  );
}

/* ------------------------------------------------------- privacy and data */

function Privacy() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const action = useAction();
  const visibility = sitterVisibility(state);
  const [exported, setExported] = useState(false);

  const exportData = async () => {
    const raw = readStoredRaw();
    if (typeof raw !== "string") return;
    const data = JSON.parse(raw);
    // Personal export excludes the moderation desk, the other recipients and
    // all internal review notes, including context hidden from the recipient.
    delete data.reviewModeration;
    delete data.fixtureApplications;
    if (data.sitter?.application) delete data.sitter.application.evaluations;
    const id = localId(state.account);
    const thread = id && state.office[id];
    data.office =
      thread && id
        ? { [id]: { messages: thread.messages.map(({ context: _context, adminId, ...m }) => ({ ...m, fromAdmin: Boolean(adminId) })) } }
        : {};
    // Preserve the pre-v8 personal export even after the browser moved the
    // underlying bytes into IndexedDB. Never follow arbitrary record strings.
    for (const item of [data.account, data.sitter?.profile, ...(data.pets ?? [])]) {
      if (item && isPhotoRef(item.photoUrl)) item.photoUrl = await inlineForExport(item.photoUrl);
    }
    for (const pet of data.pets ?? [])
      for (const doc of pet.health?.documents ?? []) {
        if (isHealthRef(doc.dataUrl)) doc.dataUrl = await inlineForExport(doc.dataUrl);
      }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ETHALA-mes-donnees.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExported(true);
  };

  return (
    <>
      <SaveFeedback save={action.save} onRetry={action.retry} />
      <Block id="sec-privacy" title={t("settings.privacy.dataTitle")}>
        <div className={LIST_GROUP}>
          <InfoRow label={t("settings.security.personalInfo")} line={t("settings.security.personalInfoLine")} />
          {state.sitter && (
            <SwitchRow
              id="sitter-hidden"
              label={t("settings.security.profileVisible")}
              line={
                visibility === "draft"
                  ? t("settings.security.profileDraft")
                  : state.sitter.hidden
                    ? t("settings.security.profileHiddenLine")
                    : t("settings.security.profileVisibleLine")
              }
              checked={!state.sitter.hidden}
              disabled={!state.sitter.published}
              onChange={(visible) => action.run({ type: "setSitterHidden", hidden: !visible })}
            />
          )}
        </div>
        <div className="mt-3">
          <Expandable label={t("settings.privacy.howKept")}>
            <div className={LIST_GROUP}>
              <InfoRow label={t("settings.security.localTitle")} line={t("settings.security.localBody")} />
              {/* OWN-017: written after a browser network trace — the map's tile
                  service is the only outside host the app contacts. */}
              <InfoRow label={t("settings.security.leaves")} line={t("settings.security.leavesLine")} />
            </div>
          </Expandable>
        </div>
      </Block>

      <Block id="sec-blocked" title={t("settings.security.blockedTitle")} note={t("settings.security.blockedNote")}>
        {state.blockedSitters.length === 0 ? (
          <p className="surface p-4 text-sm text-muted-foreground">{t("settings.security.blockedNone")}</p>
        ) : (
          <ul role="list" className={LIST_GROUP}>
            {state.blockedSitters.map((id) => (
              <li key={id} className={cn(REGISTER_ROW, "hover:bg-transparent")}>
                <bdi className="min-w-0 flex-1 font-medium text-foreground">{sitterNameFor(state, id)}</bdi>
                <Button type="button" variant="surface" onClick={() => action.run({ type: "unblockSitter", id })}>
                  {t("settings.security.unblock")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block id="sec-data" title={t("settings.security.dataTitle")} note={t("settings.security.dataNote")}>
        <div className="surface p-4">
          <ul role="list" className="grid gap-1 text-sm text-foreground">
            <li>{t("settings.security.dataCount.pets", { count: state.pets.length })}</li>
            <li>{t("settings.security.dataCount.requests", { count: state.requests.length })}</li>
            <li>{t("settings.security.dataCount.posts", { count: state.posts.length })}</li>
            <li>{t("settings.security.dataCount.conversations", { count: state.conversations.length })}</li>
          </ul>
          <Button type="button" variant="surface" className="mt-4" onClick={exportData}>
            <Download aria-hidden="true" />
            {t("settings.security.export")}
          </Button>
          <FeedbackReveal>
            {exported && (
              <p role="status" className="mt-2 text-sm text-muted-foreground">
                {t("settings.security.exported")}
              </p>
            )}
          </FeedbackReveal>
        </div>
      </Block>
    </>
  );
}

/* ---------------------------------------------------------- notifications */

function Notifications() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const side = state.activeWorkspace;
  const action = useAction();
  /* Only the topic that changed: the reducer merges it into what is stored. */
  const set = (topic: NotificationTopic, value: boolean) =>
    action.run({ type: "setPreferences", patch: { notifications: { [topic]: value } } });
  const optional = OPTIONAL_TOPICS.filter((topic) => topic !== "opportunities" || state.sitter);

  return (
    <>
      <SaveFeedback save={action.save} onRetry={action.retry} />
      <DemoNotice compact title={t("settings.notifications.demoTitle")} body={t("settings.notifications.demoBody")} />
      <Block id="notif-essential" title={t("settings.notifications.essentialTitle")} note={t("settings.notifications.essentialNote")}>
        <div className={LIST_GROUP}>
          {ESSENTIAL_TOPICS.map((topic) => (
            /* Nothing to choose: a sentence, not a switch that refuses. */
            <p key={topic} className={cn(REGISTER_ROW, "hover:bg-transparent")}>
              <span className="min-w-0 flex-1 font-medium text-foreground">{t(`settings.notifications.topics.${topic}`)}</span>
              <span className="shrink-0 text-sm text-muted-foreground">{t("settings.notifications.alwaysOn")}</span>
            </p>
          ))}
        </div>
      </Block>
      <Block id="notif-optional" title={t("settings.notifications.optionalTitle")}>
        <div className={LIST_GROUP}>
          {optional.map((topic) => (
            <SwitchRow
              key={topic}
              id={`notif-${topic}`}
              label={t(`settings.notifications.topics.${topic}`)}
              line={topic === "promotions" ? t("settings.notifications.promotionsLine") : topic === "opportunities" && side !== "sitter" ? t("settings.notifications.opportunitiesLine") : undefined}
              checked={topicEnabled(state.preferences, topic)}
              onChange={(value) => set(topic, value)}
            />
          ))}
        </div>
      </Block>
    </>
  );
}

/* ------------------------------------------------------------ preferences */

function Preferences() {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { state } = useDemo();
  const action = useAction();
  const explicit = hasExplicitLocale();
  return (
    <>
      <SaveFeedback save={action.save} onRetry={action.retry} />
      <Block
        id="pref-language"
        title={t("settings.language.title")}
        note={explicit ? t("settings.language.chosen") : t("settings.language.following")}
      >
        <ChipGroup
          labelledBy="pref-language"
          value={locale}
          onChange={setLocale}
          options={LANGUAGE_OPTIONS.map((lng) => ({ value: lng, label: t(LOCALE_LABEL_KEY[lng]) }))}
        />
      </Block>
      <Block id="pref-theme" title={t("theme.title")} note={t("theme.note")}>
        <ThemeChoices labelledBy="pref-theme" />
      </Block>
      <Block id="pref-a11y" title={t("settings.preferences.a11yTitle")}>
        <div className={LIST_GROUP}>
          <SwitchRow
            id="reduce-motion"
            label={t("settings.preferences.reduceMotion")}
            line={t("settings.preferences.reduceMotionLine")}
            checked={state.preferences.reduceMotion}
            onChange={(value) => action.run({ type: "setPreferences", patch: { reduceMotion: value } })}
          />
        </div>
      </Block>
    </>
  );
}

/* --------------------------------------------------------------- location */

function LocationPrefs() {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { state } = useDemo();
  const account = state.account;
  const given = accountPlace(account);
  const geo = usePermission("geolocation");
  const save = useSave({ watch: (s) => s.account && { wilayaId: s.account.wilayaId, communeId: s.account.communeId, location: s.account.location ?? null } });
  const [place, setPlace] = useState<GivenPlace>(given);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const [communeError, setCommuneError] = useState<string>();
  /* The fields open on demand, as on the animal's profile: the saved area is
     what the section shows first. */
  const [editing, setEditing] = useState(false);
  const current = placeName(given, locale);
  const shown = sharedPoint(given);

  const submit = (force = false) => {
    const problem = checkLocation(place, { wilayaRequired: false, manual: true });
    if (problem === "communeRequired") {
      setCommuneError(t("location.communeRequired"));
      return;
    }
    if (problem) {
      setError(t("location.invalid"));
      return;
    }
    const result = save.save(
      (base) =>
        base.account
          ? { type: "setAccount", account: { ...base.account, wilayaId: place.wilayaCode, communeId: place.communeCode, location: place.publicLocation } }
          : null,
      { force },
    );
    if (result) {
      setSaved(true);
      setEditing(false);
    }
  };

  return (
    <>
      <Block id="loc-area" title={t("settings.location.areaTitle")} note={t("settings.location.areaNote")}>
        <div className="surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 text-ui font-medium text-foreground">
              <bdi>{current ?? t("settings.location.noArea")}</bdi>
              {shown && <span className="block text-sm font-normal text-muted-foreground">{t(`locationPicker.precision.${shown.precision}`)}</span>}
            </p>
            <Button type="button" variant="surface" aria-expanded={editing} aria-controls="loc-area-fields" onClick={() => {
              setEditing((v) => !v);
              setPlace(given);
              setSaved(false);
            }}>
              <Pencil aria-hidden="true" />
              {t("settings.location.edit")}
            </Button>
          </div>
          <FeedbackReveal>
            {saved && !editing && (
              <p role="status" className="mt-2 text-sm text-muted-foreground">
                {t("settings.location.saved")}
              </p>
            )}
          </FeedbackReveal>
          <Disclosure measured id="loc-area-fields" open={editing} className="space-y-4 pt-4">
          <PlaceField
            bare
            value={place}
            onChange={(next) => {
              setPlace(next);
              setSaved(false);
              setError(undefined);
              setCommuneError(undefined);
            }}
            purpose="account"
            anyWilayaLabel={t("settings.location.noArea")}
            error={error}
            communeError={communeError}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => submit()}>
              {t("ownerAccount.save")}
            </Button>
            <Button type="button" variant="ghost" onClick={() => {
              setEditing(false);
              setError(undefined);
              setPlace(given);
            }}>
              {t("common.cancel")}
            </Button>
          </div>
          </Disclosure>
          <SaveFeedback save={save} onRetry={() => submit()} onKeepMine={() => submit(true)} />
        </div>
      </Block>
      <div>
        <div className={LIST_GROUP}>
          <InfoRow label={t("settings.security.location")} line={t(`settings.security.locationLine.${geo}`)} />
          {state.sitter && (
            <LinkRow to="/sitter/apply/area" label={t("settings.location.sitterArea")} line={t("settings.location.sitterAreaLine")} />
          )}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------- help */

function HelpSection() {
  const { t } = useTranslation();
  const [kind, setKind] = useState<"problem" | "feedback">("problem");
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const report = `${t(`settings.help.kind.${kind}`)} — ETHALA (${APP_BUILD})\n${navigator.userAgent}\n\n${text.trim()}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <div className={LIST_GROUP}>
        <LinkRow to="/help" label={t("support.center")} line={t("settings.help.centerLine")} />
        <LinkRow to="/help#about" label={t("support.about")} />
        <LinkRow to="/help#how" label={t("support.how")} />
      </div>
      <Block id="help-contact" title={t("support.contact")}>
        <SupportContent topic="contact" />
        <Expandable label={t("settings.help.contactOpen")} line={t("settings.help.contactNote")}>
          <div className="surface space-y-4 p-4">
            <ChipGroup
              labelledBy="help-contact"
              value={kind}
              onChange={(v) => {
                setKind(v);
                setCopied(false);
              }}
              options={[
                { value: "problem" as const, label: t("settings.help.kind.problem") },
                { value: "feedback" as const, label: t("settings.help.kind.feedback") },
              ]}
            />
            <Textarea
              variant="soft"
              aria-label={t("settings.help.textLabel")}
              rows={5}
              value={text}
              maxLength={2000}
              placeholder={t("settings.help.placeholder")}
              onChange={(e) => {
                setText(e.target.value);
                setCopied(false);
              }}
            />
            <Button type="button" variant="surface" disabled={!text.trim()} onClick={() => void copy()}>
              <Copy aria-hidden="true" />
              {t("settings.help.copy")}
            </Button>
            <FeedbackReveal>
              {copied && (
                <p role="status" className="text-sm text-muted-foreground">
                  {t("settings.help.copied")}
                </p>
              )}
            </FeedbackReveal>
          </div>
        </Expandable>
      </Block>
    </>
  );
}

function Legal() {
  const { t } = useTranslation();
  return (
    <>
      <div className={LIST_GROUP}>
        <InfoRow label={t("settings.legal.version")} line="" />
        <InfoRow
          label={t("settings.legal.build")}
          line={
            <>
              <bdi dir="ltr" className="block whitespace-nowrap font-medium text-foreground">
                {APP_BUILD === "dev" ? t("settings.legal.buildDev") : APP_BUILD}
              </bdi>
              <span className="block">{t("settings.legal.buildNote")}</span>
            </>
          }
        />
        <LinkRow to="/policies#terms" label={t("settings.legal.terms")} />
        <LinkRow to="/policies#privacy" label={t("settings.security.privacyPolicy")} />
        <LinkRow to="/policies" label={t("settings.legal.legalInfo")} />
      </div>
      <Block id="legal-licenses" title={t("settings.legal.licensesTitle")}>
        <Expandable label={t("settings.legal.licensesOpen")} line={t("settings.legal.licensesNote")}>
        <ul role="list" className={LIST_GROUP}>
          {LICENSES.map((l) => (
            <li key={l.name} className={cn(REGISTER_ROW, "min-h-12 hover:bg-transparent")}>
              <span className="font-medium text-foreground">{l.name}</span>
              <span className="text-sm text-muted-foreground">{l.licence}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 px-1 text-sm text-muted-foreground">{t("settings.legal.mapData")}</p>
        <p className="mt-2 px-1 text-sm text-muted-foreground">{t("settings.legal.illustrations")}</p>
        </Expandable>
      </Block>
    </>
  );
}

/* ----------------------------------------------------- account management */

function AccountManagement() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { state, commit } = useDemo();
  const erase = useSave();

  useEffect(() => {
    if (hash !== "#reset") return;
    const frame = window.requestAnimationFrame(() => document.getElementById("reset")?.scrollIntoView({ block: "start" }));
    return () => window.cancelAnimationFrame(frame);
  }, [hash]);

  const signOut = () => {
    if (!commit({ type: "signOut" }).ok) return;
    navigate(WELCOME_PATH, { replace: true });
    forgetViews();
  };
  /* Everything this browser holds, gone — and confirmed gone before saying
     so (A-02). There is no server copy to delete, and the dialog says so. */
  const eraseAll = () => {
    if (!erase.save({ type: "reset" })) return;
    clearFormDrafts();
    void clearMedia();
    navigate(WELCOME_PATH, { replace: true });
    forgetViews();
  };

  return (
    <>
      <Block id="acc-session" title={t("settings.account.sessionTitle")}>
        <div className="surface p-4">
          <p className="text-sm text-muted-foreground">{t("settings.account.signOutBody")}</p>
          <ConfirmAction
            className="mt-3"
            trigger={
              <>
                <LogOut aria-hidden="true" />
                {t("settings.account.signOut")}
              </>
            }
            title={t("settings.account.signOutTitle")}
            body={t("settings.account.signOutConfirmBody")}
            confirm={t("settings.account.signOut")}
            onConfirm={signOut}
          />
        </div>
      </Block>

      <Block id="acc-delete" title={t("settings.account.deleteTitle")}>
        <div id="reset" className="surface scroll-mt-20 p-4">
          <p className="text-sm text-muted-foreground">{t("settings.account.deleteBody")}</p>
          <ConfirmAction
            className="mt-3"
            destructive
            trigger={
              <>
                <Trash2 aria-hidden="true" />
                {t("settings.account.delete")}
              </>
            }
            title={t("settings.account.deleteConfirmTitle")}
            body={t("settings.account.deleteConfirmBody")}
            confirm={t("settings.account.deleteConfirm")}
            onConfirm={eraseAll}
          />
          <SaveFeedback
            className="mt-4"
            save={erase}
            onRetry={eraseAll}
            failedTitle={t("settings.reset.failedTitle")}
            failedBody={t("settings.reset.failedBody")}
          />
        </div>
      </Block>

      {/* TEST TOOLING, separate from the product (Audit 1.3 LOT 07): with no
          other users, the only way to see the sitter side receive a request
          or a message is to address one to your own profile. */}
      {state.sitter && isPubliclyListed(state, state.sitter.profile) && (
        <section aria-labelledby="settings-tools" className="rounded-lg border border-dashed border-input p-4">
          <BlockHeading id="settings-tools">{t("settings.tools.title")}</BlockHeading>
          <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-muted-foreground">{t("settings.tools.body")}</p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Button asChild variant="surface">
              <Link to={bookingPath(state.sitter.profile.id)}>{t("settings.tools.selfRequest")}</Link>
            </Button>
            <Button asChild variant="surface">
              <Link to={`/messages/to/${state.sitter.profile.id}`}>{t("settings.tools.selfMessage")}</Link>
            </Button>
          </div>
        </section>
      )}
      <section aria-labelledby="settings-measure" className="rounded-lg border border-dashed border-input p-4">
        <BlockHeading id="settings-measure">{t("settings.tools.measure")}</BlockHeading>
        <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-muted-foreground">{t("settings.tools.measureBody")}</p>
        <Button type="button" variant="surface" className="mt-4" onClick={() => void startDiagnostic()}>{t("settings.tools.measureStart")}</Button>
      </section>
    </>
  );
}
