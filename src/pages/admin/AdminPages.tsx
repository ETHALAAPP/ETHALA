import { FluidText } from "@/components/shared/FluidText";
import RatingStar from "@/components/shared/RatingStar";
import { ArrowUturnBackward, ChevronForward, DocumentBadgeClock, Eye, Magnifyingglass, Nosign, Pencil, PersonTextRectangle, Tray } from "@/components/icons/symbols";
import EmptyState from "@/components/shared/EmptyState";
import { StatusCapsule } from "@/components/shared/StatusBadge";
import type { StatusTone } from "@/components/shared/status-tone";
import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, Check, Star, X, type LucideIcon } from "lucide-react";

import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminSession } from "@/data/admin-session";
import { getDemoAdmin } from "@/data/admins";
import { REASON_MIN, reinstateEligible, visibilityOf, type SitterApplication } from "@/data/admission";
import { wilayaName } from "@/data/algeria";
import { latestAttempt } from "@/data/quiz";
import { allApplications, publicationFlags, reportedReviews, sitterNameFor } from "@/data/repository";
import { awaitingModeration } from "@/data/review-moderation";
import { CARE_TYPES, type CareType } from "@/data/types";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate } from "@/utils/dates";
import { formatList, isolate } from "@/utils/format";

import AdminConfirm from "./AdminConfirm";
import { ADMIN } from "./AdminShell";
import { STATUSES, matchesStatus, rowsOf, type Row } from "./admin-rows";

/* ------------------------------------------------------------- shared */

/* What waits for the team is amber, like what waits for a person in the app. */
const APPLICATION_STATUS: Record<SitterApplication["status"] | "suspended", { tone: StatusTone; icon: LucideIcon }> = {
  draft: { tone: "quiet", icon: Pencil },
  submitted: { tone: "attention", icon: Tray },
  inReview: { tone: "attention", icon: Eye },
  correction: { tone: "quiet", icon: DocumentBadgeClock },
  approved: { tone: "agreed", icon: Check },
  rejected: { tone: "quiet", icon: X },
  withdrawn: { tone: "quiet", icon: ArrowUturnBackward },
  suspended: { tone: "quiet", icon: Nosign },
};

export function StatusPill({ app }: { app: SitterApplication }) {
  const { t } = useTranslation();
  const key = app.suspension ? "suspended" : app.status;
  return <StatusCapsule {...APPLICATION_STATUS[key]}>{t(`admission.status.${key}`)}</StatusCapsule>;
}

function PageTitle({ title, intro }: { title: string; intro?: string }) {
  const { t } = useTranslation();
  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {title}
        </title>
      </Helmet>
      <h1 className="text-h1 font-semibold text-foreground">{title}</h1>
      {intro && <p className="mt-2 max-w-[70ch] text-base leading-relaxed text-muted-foreground">{intro}</p>}
    </>
  );
}

const SELECT =
  "h-11 w-full rounded-full border border-input bg-card px-4 text-base text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring";

/** The assessment as a list may summarise it: how far its reading is, and
    whether something in it needs attention. Never a score — an application
    from the earlier questionnaire shows its critical mistakes. */
function AssessmentSummary({ app }: { app: SitterApplication }) {
  const { t } = useTranslation();
  const quiz = latestAttempt(app.quiz);
  if (!quiz) return <span className="text-muted-foreground">{t("admin.applications.quizNone")}</span>;
  const marks = Object.values(app.evaluations[quiz.id] ?? {});
  const alerts = quiz.kind === "open" ? marks.filter((e) => e.mark === "dangerous").length : quiz.criticalMistakes.length;
  const settled = alerts === 0 && (quiz.kind === "choice" || marks.length === quiz.questionIds.length);
  const text =
    quiz.kind === "choice"
      ? alerts === 0
        ? t("admin.dossier.noCritical")
        : t("admin.dossier.criticalCount", { count: alerts })
      : alerts === 0
        ? t("admin.dossier.answersRead", { done: marks.length, total: quiz.questionIds.length })
        : t("admin.dossier.dangerousCount", { count: alerts });
  return (
    <span className={cn("inline-flex items-start gap-1.5", alerts > 0 && "font-medium text-foreground")}>
      {alerts > 0 ? (
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      ) : settled ? (
        <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
      ) : null}
      <span>{text}</span>
    </span>
  );
}

/* ----------------------------------------------------------- overview */

export function AdminOverview() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const rows = rowsOf(state);
  const count = (status: string) => rows.filter((r) => matchesStatus(r.app, status)).length;
  const reported = reportedReviews(state).filter((r) => awaitingModeration(state.reviewModeration[r.id]));
  /* The oldest first: a queue is worked from its head. */
  const queue = (status: "submitted" | "inReview") =>
    rows.filter((r) => r.app.status === status).sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""));

  /* Counts derived from the applications this browser holds — nothing more.
     No rate, trend or time-to-review: there is no data that could support
     one. Each one opens a list that shows exactly that many rows. */
  const totals: { key: string; n: number; to: string }[] = [
    { key: "correction", n: count("correction"), to: `${ADMIN.applications}?status=correction` },
    { key: "approved", n: count("approved"), to: `${ADMIN.applications}?status=approved` },
    { key: "suspended", n: count("suspended"), to: `${ADMIN.applications}?status=suspended` },
    { key: "reported", n: reported.length, to: `${ADMIN.reviews}#awaiting` },
  ];

  const decisions = rows
    .flatMap((r) => r.app.history.filter((e) => e.actor.kind === "admin").map((e) => ({ e, row: r })))
    .sort((a, b) => b.e.at.localeCompare(a.e.at))
    .slice(0, 8);

  return (
    <>
      <PageTitle title={t("admin.nav.overview")} intro={t("admin.overview.intro")} />

      <section aria-labelledby="workload" className="mt-8">
        <h2 id="workload" className="text-title font-semibold text-foreground">
          {t("admin.overview.workload")}
        </h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {(["submitted", "inReview"] as const).map((status) => {
            const list = queue(status);
            return (
              <section key={status} aria-labelledby={`q-${status}`} className="flex flex-col rounded-2xl bg-card px-5 pb-2 pt-5 shadow-card">
                <h3 id={`q-${status}`} className="flex items-baseline gap-3 text-ui font-semibold text-foreground">
                  <span className="text-h1 font-semibold leading-none tabular-nums">{list.length}</span>
                  {t(`admin.overview.tile.${status}`)}
                </h3>
                {list.length === 0 ? (
                  <p className="mb-3 mt-3 text-sm text-muted-foreground">{t("admin.overview.nothingWaiting")}</p>
                ) : (
                  <ul className="mt-3 divide-y divide-border border-t border-border">
                    {list.map((r) => (
                      <li key={r.app.id}>
                        <Link
                          to={`${ADMIN.applications}/${r.app.id}`}
                          className="group grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-2.5 focus-visible:rounded-xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                        >
                          <span className="min-w-0">
                            <span className="block break-words font-medium text-foreground group-hover:underline group-hover:underline-offset-4">
                              <bdi>{r.name}</bdi>
                            </span>
                            <span className="block text-sm text-muted-foreground">
                              {wilayaName(r.wilaya, lng) ?? "—"}
                              {r.submittedAt ? ` · ${t("admin.applications.sentOn", { date: formatDate(r.submittedAt.slice(0, 10), lng) })}` : ""}
                            </span>
                          </span>
                          <ChevronForward className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="totals" className="mt-10">
        <h2 id="totals" className="text-title font-semibold text-foreground">
          {t("admin.overview.totals")}
        </h2>
        <ul className="mt-3 grid grid-cols-2 border-y border-border md:grid-cols-4">
          {totals.map((tile, i) => (
            <li
              key={tile.key}
              className={cn(
                "min-w-0 border-border",
                i % 2 === 1 && "border-s",
                i >= 2 && "max-md:border-t",
                i === 2 && "md:border-s",
              )}
            >
              <Link
                to={tile.to}
                className="flex h-full flex-col gap-1 px-4 py-3.5 transition-colors duration-150 hover:bg-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="text-sm text-muted-foreground underline decoration-border underline-offset-4">{t(`admin.overview.tile.${tile.key}`)}</span>
                <span className="text-title font-semibold leading-none tabular-nums text-foreground">{tile.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="recent" className="mt-10">
        <h2 id="recent" className="text-title font-semibold text-foreground">
          {t("admin.overview.recent")}
        </h2>
        {decisions.length === 0 ? (
          <p className="mt-3 text-base text-muted-foreground">{t("admin.overview.noDecisions")}</p>
        ) : (
          <ul className="mt-3 border-b border-border">
            {decisions.map(({ e, row }) => (
              <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-border py-3">
                <span className="min-w-0">
                  <Link to={`${ADMIN.applications}/${row.app.id}`} className="tap-44 inline-block font-medium text-foreground underline-offset-4 hover:underline">
                    <bdi>{row.name}</bdi>
                  </Link>
                  <span className="text-muted-foreground"> · {t(`admission.event.${e.action}`)}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatDate(e.at.slice(0, 10), lng)} · {e.actor.kind === "admin" ? <bdi>{getDemoAdmin(e.actor.id)?.name}</bdi> : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------- applications */

export function AdminApplications() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const status = params.get("status") ?? "";
  const wilaya = params.get("wilaya") ?? "";
  const service = params.get("service") ?? "";
  const rows = rowsOf(state);
  const filtered = Boolean(q || status || wilaya || service);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const clear = () => setParams(new URLSearchParams(), { replace: true });

  const wilayas = useMemo(
    () => [...new Set(rows.map((r) => r.wilaya).filter((w): w is string => Boolean(w)))].sort(),
    [rows],
  );
  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => matchesStatus(r.app, status))
    .filter((r) => !wilaya || r.wilaya === wilaya)
    .filter((r) => !service || r.services.includes(service as CareType))
    .filter(
      (r) =>
        !needle ||
        r.name.toLowerCase().includes(needle) ||
        (r.profile?.publicName ?? "").toLowerCase().includes(needle) ||
        (wilayaName(r.wilaya, lng) ?? "").toLowerCase().includes(needle),
    )
    .sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));

  const cols = {
    wilaya: t("admin.applications.wilaya"),
    services: t("admin.applications.service"),
    assessment: t("admin.applications.colAssessment"),
    status: t("admin.applications.status"),
    sent: t("admin.applications.colSent"),
  };
  /* Below 1280 px the table becomes labelled cards (each cell says what it
     is): with the sidebar, a narrower screen cannot hold seven columns. */
  const cell = "px-3 py-3.5 align-middle max-xl:col-span-2 max-xl:grid max-xl:grid-cols-[5.5rem_minmax(0,1fr)] sm:max-xl:grid-cols-[7.5rem_minmax(0,1fr)] max-xl:items-baseline max-xl:justify-items-start max-xl:gap-x-2 max-xl:p-0 max-xl:text-sm max-xl:before:text-muted-foreground max-xl:before:content-[attr(data-label)]";

  return (
    <>
      <PageTitle title={t("admin.nav.applications")} intro={t("admin.applications.intro")} />
      <form role="search" className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-[2fr_1fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <label className="relative block md:col-span-3 xl:col-span-1">
          <span className="sr-only">{t("admin.applications.search")}</span>
          <Magnifyingglass className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={q}
            placeholder={t("admin.applications.search")}
            className="rounded-full ps-10"
            onChange={(e) => set("q", e.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">{t("admin.applications.status")}</span>
          <select className={SELECT} value={status} onChange={(e) => set("status", e.target.value)}>
            <option value="">{t("admin.applications.allStatuses")}</option>
            {[...STATUSES, "suspended"].map((s) => (
              <option key={s} value={s}>
                {t(`admission.status.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t("admin.applications.wilaya")}</span>
          <select className={SELECT} value={wilaya} onChange={(e) => set("wilaya", e.target.value)}>
            <option value="">{t("admin.applications.allWilayas")}</option>
            {wilayas.map((w) => (
              <option key={w} value={w}>
                {wilayaName(w, lng)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t("admin.applications.service")}</span>
          <select className={SELECT} value={service} onChange={(e) => set("service", e.target.value)}>
            <option value="">{t("admin.applications.allServices")}</option>
            {CARE_TYPES.map((c) => (
              <option key={c} value={c}>
                {t(`care.${c}`)}
              </option>
            ))}
          </select>
        </label>
      </form>

      <div className="mt-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          <FluidText text={t("admin.applications.shown", { n: shown.length, total: rows.length })} />
        </p>
        {filtered && shown.length > 0 && (
          <Button variant="ghost" size="sm" className="-me-3" onClick={clear}>
            {t("admin.applications.clear")}
          </Button>
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={t("admin.applications.empty")}
          body={t("admin.applications.emptyBody")}
          action={<Button onClick={clear}>{t("admin.applications.clear")}</Button>}
        />
      ) : (
        <div className="mt-2 rounded-2xl bg-card px-4 shadow-card xl:px-2">
          <table className="w-full border-collapse text-ui max-xl:block">
            <caption className="sr-only">{t("admin.nav.applications")}</caption>
            <thead className="max-xl:hidden">
              <tr className="border-b border-border">
                {[t("admin.applications.colName"), cols.wilaya, cols.services, cols.assessment, cols.status, cols.sent].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-3 pb-2.5 pt-4 text-start text-sm font-semibold text-muted-foreground">
                    {h}
                  </th>
                ))}
                <th scope="col" className="w-8">
                  <span className="sr-only">{t("admin.applications.open")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="max-xl:block">
              {shown.map((r) => (
                <tr
                  key={r.app.id}
                  className="relative border-b border-border last:border-b-0 has-[a:focus-visible]:outline has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-ring max-xl:grid max-xl:grid-cols-[minmax(0,1fr)_auto] max-xl:gap-x-3 max-xl:gap-y-1 max-xl:py-4 xl:[@media(hover:hover)]:hover:bg-secondary/60"
                >
                  <td className="px-3 py-3.5 align-middle max-xl:col-start-1 max-xl:p-0 xl:min-w-[10rem]">
                    <Link
                      to={`${ADMIN.applications}/${r.app.id}`}
                      className="block break-words font-semibold text-foreground after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-4 focus-visible:outline-none"
                    >
                      <bdi>{r.name}</bdi>
                    </Link>
                    <span className="block text-sm text-muted-foreground">
                      {r.app.isDemoFixture ? t("admin.applications.fictional") : t("admin.applications.thisDevice")}
                    </span>
                  </td>
                  <td data-label={cols.wilaya} className={cell}>
                    <span className="min-w-0 break-words">{wilayaName(r.wilaya, lng) ?? "—"}</span>
                  </td>
                  <td data-label={cols.services} className={cell}>
                    <span className="min-w-0 break-words">{formatList(r.services.map((s) => t(`care.${s}`)), lng) || "—"}</span>
                  </td>
                  <td data-label={cols.assessment} className={cell}>
                    <AssessmentSummary app={r.app} />
                  </td>
                  <td data-label={cols.status} className={cell}>
                    <StatusPill app={r.app} />
                  </td>
                  <td data-label={cols.sent} className={cn(cell, "whitespace-nowrap tabular-nums text-muted-foreground max-xl:text-foreground")}>
                    {r.submittedAt ? formatDate(r.submittedAt.slice(0, 10), lng) : "—"}
                  </td>
                  <td className="w-8 pe-3 align-middle max-xl:col-start-2 max-xl:row-start-1 max-xl:self-center max-xl:p-0">
                    <ChevronForward className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ sitters */

export function AdminSitters() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const rows = rowsOf(state).filter((r) => r.app.status === "approved");

  return (
    <>
      <PageTitle title={t("admin.nav.sitters")} intro={t("admin.sitters.intro")} />
      {rows.length === 0 ? (
        <EmptyState icon={PersonTextRectangle} title={t("admin.sitters.empty")} body={t("admin.sitters.emptyBody")} />
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-2xl bg-card px-5 shadow-card">
          {rows.map((r) => (
            <SitterRow key={r.app.id} row={r} lng={lng} />
          ))}
        </ul>
      )}
    </>
  );
}

function SitterRow({ row, lng }: { row: Row; lng: ReturnType<typeof useAppLocale> }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const admin = useAdminSession();
  const action = useAction((s) => allApplications(s).find((a) => a.id === row.app.id) ?? null);
  const [open, setOpen] = useState(false);
  const app = row.app;
  const flags = publicationFlags(state, app);
  const visibility = visibilityOf(app, flags);
  const eligible = row.profile ? reinstateEligible(app, row.profile) : false;
  const suspended = Boolean(app.suspension);

  const decide = (reason: string) => {
    if (!admin || !row.profile) return false;
    const at = new Date().toISOString();
    return Boolean(
      action.run({
        type: "adminDecide",
        applicationId: app.id,
        decision: suspended
          ? { action: "reinstate", at, adminId: admin.id, reason, profile: row.profile }
          : { action: "suspend", at, adminId: admin.id, reason },
      }),
    );
  };

  return (
    <li className="py-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto]">
        <div className="min-w-0 max-md:col-span-2">
          <Link to={`${ADMIN.applications}/${app.id}`} className="tap-44 inline-block font-semibold text-foreground underline-offset-4 hover:underline">
            <bdi>{row.name}</bdi>
          </Link>
          <p className="break-words text-sm text-muted-foreground">
            <bdi>{row.profile?.publicName}</bdi> · {wilayaName(row.wilaya, lng) ?? "—"}
          </p>
        </div>
        <p className="text-sm text-foreground max-md:col-span-2 max-md:row-start-3">
          <span className="text-muted-foreground">{t("admin.sitters.visibilityLabel")} </span>
          {t(`admin.sitters.visibility.${visibility}`)}
        </p>
        {/* Side by side while they fit, one under the other when they do not. */}
        <div className="flex flex-wrap items-center justify-between gap-2 max-md:col-span-2 max-md:row-start-2 md:contents">
          <span>
            <StatusPill app={app} />
          </span>
          <span>
            {(!suspended || eligible) && (
              <Button variant="outline" size="sm" className={suspended ? undefined : "text-destructive"} onClick={() => setOpen(true)}>
                {suspended ? t("admin.sitters.reinstate") : t("admin.sitters.suspend")}
              </Button>
            )}
          </span>
        </div>
      </div>
      {suspended && app.suspension && (
        <p className="mt-2 text-sm text-foreground">
          {t("admin.sitters.suspendedBecause")} <span dir="auto">{app.suspension.reason}</span>
        </p>
      )}
      {suspended && !eligible && <p className="mt-1 text-sm text-muted-foreground">{t("admin.sitters.notEligible")}</p>}
      {flags.hidden && <p className="mt-1 text-sm text-muted-foreground">{t("admin.sitters.hiddenBySitter")}</p>}
      <AdminConfirm
        open={open}
        onOpenChange={setOpen}
        title={t(suspended ? "admin.sitters.reinstateTitle" : "admin.sitters.suspendTitle")}
        subject={row.name}
        reason={{ label: t("admin.decision.reason"), min: REASON_MIN }}
        confirm={suspended ? t("admin.sitters.confirmReinstate") : t("admin.sitters.confirmSuspend")}
        tone={suspended ? "default" : "ending"}
        onConfirm={decide}
        save={action.save}
        onRetry={action.retry}
      >
        <p>{t(suspended ? "admin.sitters.reinstateBody" : "admin.sitters.suspendBody")}</p>
      </AdminConfirm>
    </li>
  );
}

/* ------------------------------------------------------------ reviews */

export function AdminReviews() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const reviews = reportedReviews(state);
  const awaiting = reviews.filter((r) => awaitingModeration(state.reviewModeration[r.id]));
  const decided = reviews.filter((r) => !awaitingModeration(state.reviewModeration[r.id]));
  const list = (items: typeof reviews) => (
    <ul className="mt-3 space-y-3">
      {items.map((r) => (
        <ReviewRow key={r.id} id={r.id} sitter={sitterNameFor(state, r.sitterId)} author={r.authorName} rating={r.rating} body={r.body} />
      ))}
    </ul>
  );
  return (
    <>
      <PageTitle title={t("admin.nav.reviews")} intro={t("admin.reviews.intro")} />
      {reviews.length === 0 ? (
        <EmptyState icon={Star} title={t("admin.reviews.empty")} body={t("admin.reviews.emptyBody")} />
      ) : (
        <>
          <section id="awaiting" aria-labelledby="awaiting-h" className="mt-8 scroll-mt-6">
            <h2 id="awaiting-h" className="flex items-baseline gap-3 text-title font-semibold text-foreground">
              <span className="tabular-nums">{awaiting.length}</span>
              {t("admin.overview.tile.reported")}
            </h2>
            {awaiting.length === 0 ? <p className="mt-3 text-base text-muted-foreground">{t("admin.overview.nothingWaiting")}</p> : list(awaiting)}
          </section>
          {decided.length > 0 && (
            <section aria-labelledby="decided-h" className="mt-10">
              <h2 id="decided-h" className="text-title font-semibold text-foreground">
                {t("admin.reviews.decided")}
              </h2>
              {list(decided)}
            </section>
          )}
        </>
      )}
    </>
  );
}

function ReviewRow({ id, sitter, author, rating, body }: { id: string; sitter: string; author: string; rating: number; body: string }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const admin = useAdminSession();
  const action = useAction((s) => s.reviewModeration[id] ?? null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const moderation = state.reviewModeration[id];
  const decided = moderation?.decision;
  const field = `reason-${id}`;

  const decide = (hide: boolean) => {
    if (!admin) return;
    if (reason.trim().length < REASON_MIN) {
      setError(t("admin.decision.reasonRequired"));
      return;
    }
    if (action.run({ type: "moderateReview", reviewId: id, adminId: admin.id, at: new Date().toISOString(), hide, reason: reason.trim() })) {
      setReason("");
    }
  };

  return (
    <li className="rounded-2xl bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-semibold text-foreground">
          {t("admin.reviews.about", { sitter: isolate(sitter), author: isolate(author) })}
        </p>
        <span className="inline-flex items-center gap-1 text-sm text-foreground">
          <RatingStar filled className="size-4" />
          {t("admin.reviews.rating", { rating })}
        </span>
      </div>
      <p dir="auto" className="mt-3 whitespace-pre-line border-s-2 border-border ps-3.5 text-base leading-relaxed text-foreground">
        {body || t("admin.reviews.noComment")}
      </p>
      <p className={cn("mt-3 text-sm", decided ? "text-foreground" : "font-medium text-foreground")}>
        {decided
          ? t(decided.hide ? "admin.reviews.hidden" : "admin.reviews.kept", { admin: isolate(getDemoAdmin(decided.by)?.name ?? "") })
          : t("admin.reviews.awaiting")}
        {decided?.reason ? <span className="text-muted-foreground"> — <span dir="auto">{decided.reason}</span></span> : ""}
      </p>
      <div className="mt-4 space-y-2 border-t border-border pt-4">
        <label htmlFor={field} className="block text-sm font-medium text-foreground">
          {t("admin.decision.reason")}
        </label>
        <p id={`${field}-min`} className="text-sm text-muted-foreground">
          {t("admin.decision.reasonMin", { min: REASON_MIN })} {t("admin.reviews.ratingStays")}
        </p>
        <Textarea
          id={field}
          rows={2}
          dir="auto"
          value={reason}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${field}-min ${field}-error` : `${field}-min`}
          onChange={(e) => {
            setReason(e.target.value);
            setError(undefined);
          }}
        />
        <FeedbackReveal>
          {error && (
            <p id={`${field}-error`} role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
        </FeedbackReveal>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive-soft hover:text-destructive" onClick={() => decide(true)}>
            {t("admin.reviews.hide")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => decide(false)}>
            {t("admin.reviews.keep")}
          </Button>
        </div>
        <SaveFeedback save={action.save} onRetry={action.retry} />
      </div>
    </li>
  );
}
