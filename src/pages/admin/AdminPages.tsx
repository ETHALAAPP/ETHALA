import PersonPortrait from "@/components/shared/PersonPortrait";
import { Assignee, Waiting } from "./ReviewTeam";
import { serviceLabel } from "@/data/rates";
import { Pager } from "./ListControls";
import SearchField from "@/components/shared/SearchField";
import NativeSelect from "@/components/shared/NativeSelect";
import { FluidText } from "@/components/shared/FluidText";
import { directory, reviewIndex } from "@/data/directory";
import { foldText } from "@/data/conversations";
import Contact from "./Contact";
import { ArrowUturnBackward, ChevronForward, DocumentBadgeClock, Eye, Nosign, Pencil, Tray } from "@/components/icons/symbols";
import EmptyState from "@/components/shared/EmptyState";
import { StatusCapsule } from "@/components/shared/StatusBadge";
import type { StatusTone } from "@/components/shared/status-tone";
import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, Check, X, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAdminSession } from "@/data/admin-session";
import { getDemoAdmin } from "@/data/admins";
import { REASON_MIN, submittedAssessment, reinstateEligible, visibilityOf, type SitterApplication } from "@/data/admission";
import { wilayaName } from "@/data/algeria";
import { allApplications, publicationFlags, sitterNameFor } from "@/data/repository";
import { pendingReports } from "@/data/review-moderation";
import { CARE_TYPES } from "@/data/types";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate } from "@/utils/dates";
import { formatList, isolate } from "@/utils/format";

import AdminConfirm from "./AdminConfirm";
import { ADMIN } from "./AdminShell";
import { STATUSES, applicationQueue, matchesStatus, rowsOf, type Row } from "./admin-rows";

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

/** The assessment as a list may summarise it: how far its reading is, and
    whether something in it needs attention. Never a score — an application
    from the earlier questionnaire shows its critical mistakes. */
function AssessmentSummary({ app }: { app: SitterApplication }) {
  const { t } = useTranslation();
  const quiz = submittedAssessment(app);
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
  const rows = useMemo(() => rowsOf(state), [state]);
  const count = (status: string) => rows.filter((r) => matchesStatus(r.app, status)).length;
  const reported = Object.values(state.reviewModeration).flatMap(pendingReports);
  /* The oldest first: a queue is worked from its head. */
  const queue = rows
    .filter((r) => matchesStatus(r.app, "process"))
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""))
    .slice(0, 5);

  /* Counts derived from the applications this browser holds — nothing more.
     No rate, trend or time-to-review: there is no data that could support
     one. Each one opens a list that shows exactly that many rows. */
  const totals: { key: string; n: number; to: string }[] = [
    { key: "correction", n: count("correction"), to: `${ADMIN.applications}?status=correction` },
    { key: "approved", n: count("approved"), to: `${ADMIN.applications}?status=approved` },
    { key: "suspended", n: count("suspended"), to: `${ADMIN.applications}?status=suspended` },
  ];

  const admin = useAdminSession();
  const date = toISODate(new Date());
  const processed = rows.filter(({ app }) =>
    app.history.some(
      (e) =>
        e.actor.kind === "admin" &&
        e.actor.id === admin?.id &&
        ["approve", "reject", "requestCorrection"].includes(e.action) &&
        toISODate(new Date(e.at)) === date,
    ),
  ).length;
  const decisions = rows
    .flatMap((r) => r.app.history.filter((e) => e.actor.kind === "admin" && e.action !== "startReview").map((e) => ({ e, row: r })))
    .sort((a, b) => b.e.at.localeCompare(a.e.at))
    .slice(0, 8);

  return (
    <>
      <PageTitle title={t("admin.nav.overview")} intro={t("admin.overview.intro")} />

      <p className="mt-3 text-sm font-medium text-primary">{t(processed === 1 ? "desk.single" : "desk.processed", { n: processed })}</p>
      <section aria-labelledby="workload" className="mt-8">
        <h2 id="workload" className="text-title font-semibold text-foreground">
          {t("admin.overview.workload")}
        </h2>
        <div className="mt-3 divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-card lg:flex lg:divide-x lg:divide-y-0 rtl:divide-x-reverse">
          {["submitted", "inReview", "reported"].map((status) => (
            <Link
              key={status}
              className="flex min-h-14 flex-1 items-center justify-between gap-4 px-5 py-3 font-medium text-primary hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-inset"
              to={status === "reported" ? ADMIN.reviews + "?view=pending" : ADMIN.applications + "?status=" + status}
            >
              {t(`admin.overview.tile.${status}`)}
              <strong className="text-title tabular-nums">{status === "reported" ? reported.length : count(status)}</strong>
            </Link>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between gap-2">
          <h3 className="font-semibold">{t("admin.nav.applications")}</h3>
          <Link className="tap-44 text-sm font-medium text-primary underline" to={ADMIN.applications}>
            {t("ops.viewAll")}
          </Link>
        </div>
        {queue.length > 0 && (
          <Button asChild className="my-3">
            <Link state={{ list: "" }} to={ADMIN.applications + "/" + queue[0].app.id}>
              {t("desk.oldest")}
            </Link>
          </Button>
        )}
        {!queue.length && <p className="text-muted-foreground">{t("admin.overview.nothingWaiting")}</p>}
        {queue.map((row) => (
          <Link
            key={row.app.id}
            state={{ list: "" }}
            to={ADMIN.applications + "/" + row.app.id}
            className="flex min-h-14 flex-wrap items-center gap-2 border-t border-border py-2 text-sm hover:bg-card"
          >
            <PersonPortrait lazy className="size-10 shrink-0" name={row.name} photoUrl={row.profile?.photoUrl} />
            <bdi className="me-auto font-semibold">{row.name}</bdi>
            <Assignee app={row.app} />
            {row.submittedAt && <Waiting at={row.submittedAt} />}
            <StatusPill app={row.app} />
            <ChevronForward className="size-4 rtl:-scale-x-100" />
          </Link>
        ))}
      </section>

      <section aria-labelledby="totals" className="mt-10">
        <h2 id="totals" className="text-title font-semibold text-foreground">
          {t("admin.overview.totals")}
        </h2>
        <ul className="mt-3 grid grid-cols-2 border-y border-border md:grid-cols-3">
          {totals.map((tile, i) => (
            <li
              key={tile.key}
              className={cn("min-w-0 border-border", i % 2 === 1 && "border-s", i >= 2 && "max-md:border-t", i === 2 && "md:border-s")}
            >
              <Link
                to={tile.to}
                className="flex h-full flex-col gap-1 px-4 py-3.5 transition-colors duration-150 hover:bg-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="text-sm text-muted-foreground underline decoration-border underline-offset-4">
                  {t(`admin.overview.tile.${tile.key}`)}
                </span>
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
                  <Link
                    to={`${ADMIN.applications}/${row.app.id}`}
                    className="tap-44 inline-block font-medium text-foreground underline-offset-4 hover:underline"
                  >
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
  const rows = useMemo(() => rowsOf(state), [state]);
  const { q, status, sort, asc, wilaya, service, shown } = applicationQueue(rows, params, lng, t);
  const filtered = Boolean(q || status !== "process" || wilaya || service);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (key !== "page") next.delete("page");
    if (key === "status") {
      next.delete("sort");
      next.delete("dir");
      next.set("view", value === "process" ? "process" : "all");
    }
    if (key === "sort") next.set("dir", sort === value && asc ? "desc" : "asc");
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const clear = () => setParams(new URLSearchParams(), { replace: true });

  const wilayas = useMemo(() => [...new Set(rows.map((r) => r.wilaya).filter((w): w is string => Boolean(w)))].sort(), [rows]);
  const page = Math.max(0, Math.min(Math.ceil(shown.length / 25) - 1, parseInt(params.get("page") ?? "0") || 0));

  const cols = {
    name: t("admin.applications.colName"),
    wilaya: t("admin.applications.wilaya"),
    services: t("admin.applications.service"),
    assessment: t("admin.applications.colAssessment"),
    status: t("admin.applications.status"),
    sent: t("admin.applications.colSent"),
  };
  /* Below 1280 px the table becomes labelled cards (each cell says what it
     is): with the sidebar, a narrower screen cannot hold seven columns. */
  const cell =
    "px-2 py-2 align-middle max-lg:col-span-2 max-lg:flex max-lg:items-baseline max-lg:justify-items-start max-lg:gap-x-2 max-lg:p-0 max-lg:text-sm ";

  return (
    <>
      <PageTitle title={t("admin.nav.applications")} intro={t("admin.applications.intro")} />
      <form className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-[2fr_1fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <SearchField
          on="ground"
          className="md:col-span-3 xl:col-span-1"
          value={q}
          onChange={(value) => set("q", value)}
          label={t("admin.applications.search")}
        />
        <label>
          <span className="sr-only">{t("admin.applications.status")}</span>
          <NativeSelect variant="soft" data-on="ground" value={status} onChange={(e) => set("status", e.target.value)}>
            <option value="process">{t("ops.process")}</option>
            <option value="">{t("ops.all")}</option>
            {[...STATUSES, "suspended"].map((s) => (
              <option key={s} value={s}>
                {t(`admission.status.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span className="sr-only">{t("admin.applications.wilaya")}</span>
          <NativeSelect variant="soft" data-on="ground" value={wilaya} onChange={(e) => set("wilaya", e.target.value)}>
            <option value="">{t("admin.applications.allWilayas")}</option>
            {wilayas.map((w) => (
              <option key={w} value={w}>
                {wilayaName(w, lng)}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span className="sr-only">{t("admin.applications.service")}</span>
          <NativeSelect variant="soft" data-on="ground" value={service} onChange={(e) => set("service", e.target.value)}>
            <option value="">{t("admin.applications.allServices")}</option>
            {CARE_TYPES.map((c) => (
              <option key={c} value={c}>
                {t(serviceLabel(c))}
              </option>
            ))}
          </NativeSelect>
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
          <table className="w-full border-collapse text-ui max-lg:block">
            <caption className="sr-only">{t("admin.nav.applications")}</caption>
            <thead className="max-lg:hidden">
              <tr className="border-b border-border">
                {Object.entries(cols).map(([key, h]) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={sort === key ? (asc ? "ascending" : "descending") : undefined}
                    className="sticky top-0 z-10 bg-card px-2 text-start text-sm font-semibold"
                  >
                    <button className="min-h-11 text-start" onClick={() => set("sort", key)}>
                      {h} {sort === key && (asc ? "↑" : "↓")}
                    </button>
                  </th>
                ))}
                <th scope="col" className="w-8">
                  <span className="sr-only">{t("admin.applications.open")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="max-lg:block">
              {shown.slice(page * 25, page * 25 + 25).map((r) => (
                <tr
                  key={r.app.id}
                  className="relative border-b border-border last:border-b-0 has-[a:focus-visible]:outline has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-ring max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:gap-x-3 max-lg:gap-y-1 max-lg:py-2 xl:[@media(hover:hover)]:hover:bg-secondary/60"
                >
                  <td className="px-2 py-2 align-middle max-lg:col-start-1 max-lg:p-0 lg:min-w-[7rem]">
                    <Link
                      state={{ list: params.toString() }}
                      to={`${ADMIN.applications}/${r.app.id}`}
                      className="block break-words font-semibold text-foreground after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-4 focus-visible:outline-none"
                    >
                      <span className="flex items-center gap-2">
                        <PersonPortrait lazy className="size-9 shrink-0" name={r.name} photoUrl={r.profile?.photoUrl} />
                        <bdi>{r.name}</bdi>
                      </span>
                    </Link>
                    <span className="block text-sm text-muted-foreground">
                      {r.app.isDemoFixture ? t("admin.applications.fictional") : t("admin.applications.thisDevice")}
                    </span>
                  </td>
                  <td data-label={cols.wilaya} className={cell}>
                    <span className="min-w-0 break-words">{wilayaName(r.wilaya, lng) ?? "—"}</span>
                  </td>
                  <td data-label={cols.services} className={cn(cell, "max-lg:!hidden")}>
                    <span className="min-w-0 break-words">
                      {formatList(
                        r.services.map((s) => t(serviceLabel(s))),
                        lng,
                      ) || "—"}
                    </span>
                  </td>
                  <td data-label={cols.assessment} className={cn(cell, "max-lg:!hidden")}>
                    <AssessmentSummary app={r.app} />
                  </td>
                  <td data-label={cols.status} className={cell}>
                    <StatusPill app={r.app} />
                    <Assignee app={r.app} />
                  </td>
                  <td data-label={cols.sent} className={cn(cell, "tabular-nums text-muted-foreground max-lg:text-foreground")}>
                    {r.submittedAt ? (
                      matchesStatus(r.app, "process") ? (
                        <Waiting at={r.submittedAt} />
                      ) : (
                        formatDate(r.submittedAt.slice(0, 10), lng)
                      )
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="w-8 pe-3 align-middle max-lg:col-start-2 max-lg:row-start-1 max-lg:self-center max-lg:p-0">
                    <ChevronForward className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager total={shown.length} page={page} size={25} change={(p) => set("page", String(p))} />
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ sitters */

export function SitterRow({ row, lng }: { row: Row; lng: ReturnType<typeof useAppLocale> }) {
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
          <Link
            to={`${ADMIN.applications}/${app.id}`}
            className="tap-44 inline-block font-semibold text-foreground underline-offset-4 hover:underline"
          >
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
      >
        <p>{t(suspended ? "admin.sitters.reinstateBody" : "admin.sitters.suspendBody")}</p>
      </AdminConfirm>
    </li>
  );
}

/* ------------------------------------------------------------ reviews */

export function AdminReviews() {
  const lng = useAppLocale();
  const { t } = useTranslation();
  const { state } = useDemo();
  const [params, update] = useSearchParams();
  const view = params.get("view") ?? "pending";
  const people = useMemo(() => directory(state), [state]);
  const query = params.get("q") ?? "";
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (key !== "page" && key !== "record") next.delete("page");
    next.delete("record");
    next.set(key, value);
    update(next, { replace: true });
  };
  const reviews = useMemo(() => reviewIndex(state), [state]);
  const rows = reviews
    .flatMap((review) => {
      const mod = state.reviewModeration[review.id];
      const reports = view === "pending" ? pendingReports(mod) : (mod?.reports ?? []);
      const records: { id: string; at: string; reportId?: string; details: string }[] =
        view === "reviews"
          ? [{ id: review.id, at: review.createdAt, details: "" }]
          : view === "decisions"
            ? (mod?.decisions ?? []).map((d) => ({
                ...d,
                details:
                  (getDemoAdmin(d.by)?.name ?? t("ops.unknown")) +
                  " · " +
                  t(d.hide ? "admin.reviews.hide" : "admin.reviews.keep") +
                  " · " +
                  d.reason,
              }))
            : reports.map((r) => ({
                ...r,
                reportId: r.id,
                details: (people.get(r.reporterId)?.name ?? t("ops.unknown")) + " · " + r.reason,
              }));
      return records.map((r) => ({ ...r, review, sitter: sitterNameFor(state, review.sitterId) }));
    })
    .filter((r) =>
      foldText([r.id, r.review.id, r.review.authorName, r.review.body, r.sitter, r.details].join(" ")).includes(foldText(query)),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  const page = Math.max(0, Math.min(Number(params.get("page")) || 0, Math.ceil(rows.length / 25) - 1));
  const selected = rows.find((r) => r.id === params.get("record"));
  const review = selected?.review;
  const mod = review && state.reviewModeration[review.id];
  return (
    <>
      <PageTitle title={t("admin.nav.reviews")} intro={t("admin.reviews.intro")} />
      <div className="my-4 flex flex-wrap gap-2">
        {["reviews", "reports", "pending", "decisions"].map((key) => (
          <Button key={key} variant={view === key ? "default" : "outline"} aria-pressed={view === key} onClick={() => set("view", key)}>
            {t(`ops.${key}`)}
          </Button>
        ))}
      </div>
      <SearchField label={t("ops.search")} value={query} onChange={(q) => set("q", q)} />
      <div className={cn("mt-4 grid items-start gap-4", review && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
        <div className={cn("min-w-0 divide-y divide-border rounded-2xl bg-card px-4", review && "max-lg:hidden")}>
          {!rows.length && <p className="py-4">{t("ops.none")}</p>}
          {rows.slice(page * 25, page * 25 + 25).map((r) => (
            <button
              key={r.id}
              className="flex w-full items-center gap-3 py-3 text-start text-sm hover:bg-secondary aria-pressed:text-primary"
              aria-pressed={r === selected}
              onClick={() => set("record", r.id)}
            >
              <PersonPortrait lazy name={r.review.authorName} className="size-10 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {t("admin.reviews.about", { author: isolate(r.review.authorName), sitter: isolate(r.sitter) })} · {r.review.rating}/5
                </span>
                <span className="block truncate text-muted-foreground">
                  {formatDate(r.at.slice(0, 10), lng)} · <bdi>{r.details || r.review.body}</bdi>
                </span>
              </span>
            </button>
          ))}
          <Pager page={page} total={rows.length} size={25} change={(p) => set("page", String(p))} />
        </div>
        {review && selected && (
          <section className="min-w-0 space-y-3 rounded-2xl bg-card p-4 text-sm [overflow-wrap:anywhere] lg:sticky lg:top-0 lg:max-h-[90dvh] lg:overflow-auto">
            <Button variant="ghost" onClick={() => set("record", "")}>
              {t("common.back")}
            </Button>
            <h2 className="font-semibold">
              {review.id} · {review.createdAt} · {t("admin.reviews.rating", { rating: review.rating })}
            </h2>
            <p>
              {t("ops.care")} · {review.careId ?? t("ops.unknown")} · {t(serviceLabel(review.careType))}
            </p>
            <blockquote dir="auto" className="whitespace-pre-wrap rounded-xl bg-secondary p-3">
              {review.body || t("admin.reviews.noComment")}
            </blockquote>
            <p>
              {t("ops.author")} · <bdi>{review.authorName}</bdi>{" "}
              <Contact inspect id={review.authorId} context={{ kind: "review", id: review.id }} />
            </p>
            <p>
              {t("ops.sitter")} · <bdi>{selected.sitter}</bdi>{" "}
              <Contact inspect id={selected.review.sitterAccountId} context={{ kind: "review", id: review.id }} />
            </p>
            {mod?.reports
              .filter((r) => !selected.reportId || r.id === selected.reportId)
              .map((report) => (
                <article className="space-y-2 border-t border-border pt-3" key={report.id}>
                  <h3 className="font-semibold">
                    {report.id} · {pendingReports(mod).includes(report) ? t("admin.reviews.awaiting") : t("admin.reviews.decided")}
                  </h3>
                  <p>
                    {report.at} · <bdi>{people.get(report.reporterId)?.name ?? t("ops.unknown")}</bdi>
                  </p>
                  <Contact id={report.reporterId} inspect context={{ kind: "report", id: report.id }} />
                  <p dir="auto">{report.reason || t("ops.unknown")}</p>
                  {mod.decisions
                    .filter((d) => d.reportId === report.id)
                    .map((d) => (
                      <div key={d.id} className="rounded-xl bg-secondary p-3">
                        <p>
                          {d.id} · {t(d.hide ? "admin.reviews.hidden" : "admin.reviews.kept", { admin: getDemoAdmin(d.by)?.name ?? d.by })}{" "}
                          · {d.at}
                        </p>
                        <p dir="auto">{d.reason}</p>
                      </div>
                    ))}
                  <Moderate id={review.id} reportId={report.id} />
                </article>
              ))}
          </section>
        )}
      </div>
    </>
  );
}

function Moderate({ id, reportId }: { id: string; reportId: string }) {
  const { t } = useTranslation();
  const admin = useAdminSession();
  const [hide, confirm] = useState<boolean | null>(null);
  const action = useAction((s) => s.reviewModeration[id]);
  const label = t(hide ? "admin.reviews.hide" : "admin.reviews.keep");
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => confirm(false)}>
          {t("admin.reviews.keep")}
        </Button>
        <Button variant="outline" onClick={() => confirm(true)}>
          {t("admin.reviews.hide")}
        </Button>
      </div>
      <AdminConfirm
        open={hide !== null}
        onOpenChange={(v) => {
          if (!v) confirm(null);
        }}
        title={label}
        confirm={label}
        subject={reportId}
        save={action.save}
        reason={{ label: t("admin.decision.reason"), min: REASON_MIN }}
        onConfirm={(reason) =>
          Boolean(
            admin &&
              hide !== null &&
              action.run({ type: "moderateReview", reviewId: id, reportId, adminId: admin.id, hide, reason, at: new Date().toISOString() }),
          )
        }
      >
        <p>{t("admin.reviews.ratingStays")}</p>
      </AdminConfirm>
    </>
  );
}
