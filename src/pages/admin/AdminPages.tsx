import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, Star } from "lucide-react";

import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAdminSession } from "@/data/admin-session";
import { getDemoAdmin } from "@/data/admins";
import { reinstateEligible, visibilityOf, type SitterApplication } from "@/data/admission";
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

import { ADMIN } from "./AdminShell";
import { STATUSES, rowsOf, type Row } from "./admin-rows";

/* ------------------------------------------------------------- shared */

export function StatusPill({ app }: { app: SitterApplication }) {
  const { t } = useTranslation();
  const key = app.suspension ? "suspended" : app.status;
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium",
        key === "approved"
          ? "bg-primary-soft text-primary"
          : key === "suspended" || key === "rejected"
            ? "bg-brand-soft text-brand"
            : key === "submitted" || key === "inReview"
              ? "bg-secondary text-foreground ring-1 ring-inset ring-border"
              : "bg-muted text-muted-foreground",
      )}
    >
      {t(`admission.status.${key}`)}
    </span>
  );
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
      <h1 className="text-h1 font-semibold text-foreground md:text-h1-lg">{title}</h1>
      {intro && <p className="mt-2 max-w-[70ch] text-base leading-relaxed text-muted-foreground">{intro}</p>}
    </>
  );
}

const SELECT =
  "h-11 w-full rounded-full border border-input bg-card px-4 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/* ----------------------------------------------------------- overview */

export function AdminOverview() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const rows = rowsOf(state);
  const count = (pred: (a: SitterApplication) => boolean) => rows.filter((r) => pred(r.app)).length;
  const reported = reportedReviews(state).filter((r) => awaitingModeration(state.reviewModeration[r.id]));

  /* Counts derived from the applications this browser holds — nothing more.
     No rate, trend or time-to-review: there is no data that could support
     one. */
  const tiles: { key: string; n: number; to: string }[] = [
    { key: "submitted", n: count((a) => a.status === "submitted"), to: `${ADMIN.applications}?status=submitted` },
    { key: "inReview", n: count((a) => a.status === "inReview"), to: `${ADMIN.applications}?status=inReview` },
    { key: "correction", n: count((a) => a.status === "correction"), to: `${ADMIN.applications}?status=correction` },
    { key: "approved", n: count((a) => a.status === "approved" && !a.suspension), to: ADMIN.sitters },
    { key: "suspended", n: count((a) => Boolean(a.suspension)), to: ADMIN.sitters },
    { key: "reported", n: reported.length, to: ADMIN.reviews },
  ];

  const decisions = rows
    .flatMap((r) => r.app.history.filter((e) => e.actor.kind === "admin").map((e) => ({ e, row: r })))
    .sort((a, b) => b.e.at.localeCompare(a.e.at))
    .slice(0, 8);

  return (
    <>
      <PageTitle title={t("admin.nav.overview")} intro={t("admin.overview.intro")} />
      <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {tiles.map((tile) => (
          <li key={tile.key}>
            <Link
              to={tile.to}
              className="flex h-full flex-col justify-between gap-3 rounded-3xl bg-card p-5 shadow-card transition-transform duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
            >
              <span className="text-sm text-muted-foreground">{t(`admin.overview.tile.${tile.key}`)}</span>
              <span className="text-h1-lg font-semibold leading-none tabular-nums text-foreground">{tile.n}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="recent" className="mt-10">
        <h2 id="recent" className="text-title font-semibold text-foreground">
          {t("admin.overview.recent")}
        </h2>
        {decisions.length === 0 ? (
          <p className="mt-3 text-base text-muted-foreground">{t("admin.overview.noDecisions")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-3xl bg-card shadow-card">
            {decisions.map(({ e, row }) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span className="min-w-0">
                  <Link to={`${ADMIN.applications}/${row.app.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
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

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const wilayas = useMemo(
    () => [...new Set(rows.map((r) => r.wilaya).filter((w): w is string => Boolean(w)))].sort(),
    [rows],
  );
  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => (status === "suspended" ? Boolean(r.app.suspension) : !status || r.app.status === status))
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

  return (
    <>
      <PageTitle title={t("admin.nav.applications")} intro={t("admin.applications.intro")} />
      <form role="search" className="mt-6 grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <label className="relative block">
          <span className="sr-only">{t("admin.applications.search")}</span>
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={q}
            placeholder={t("admin.applications.search")}
            className="ps-10"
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

      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
        {t("admin.applications.shown", { n: shown.length, total: rows.length })}
      </p>

      {shown.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-card p-6 shadow-card">
          <p className="text-base text-foreground">{t("admin.applications.empty")}</p>
          <Button variant="outline" className="mt-3" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
            {t("admin.applications.clear")}
          </Button>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-card">
          {shown.map((r) => {
            const quiz = latestAttempt(r.app.quiz);
            return (
              <li key={r.app.id}>
                <Link
                  to={`${ADMIN.applications}/${r.app.id}`}
                  className="grid gap-x-4 gap-y-1 px-5 py-4 transition-colors duration-150 hover:bg-secondary/60 focus-visible:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1.3fr)_auto] lg:items-center"
                >
                  <span className="min-w-0">
                    <span className="block break-words font-medium text-foreground">
                      <bdi>{r.name}</bdi>
                    </span>
                    <span className="block break-words text-sm text-muted-foreground">
                      <bdi>{r.profile?.publicName}</bdi>
                      {r.app.isDemoFixture ? ` · ${t("admin.applications.fictional")}` : ` · ${t("admin.applications.thisDevice")}`}
                    </span>
                  </span>
                  <span className="min-w-0 break-words text-sm text-foreground">{wilayaName(r.wilaya, lng) ?? "—"}</span>
                  <span className="min-w-0 break-words text-sm text-foreground">{formatList(r.services.map((s) => t(`care.${s}`)), lng) || "—"}</span>
                  <span className="min-w-0 break-words text-sm tabular-nums text-muted-foreground">
                    {quiz
                      ? quiz.criticalOk
                        ? t("admin.applications.assessment", { score: quiz.score })
                        : t("admin.applications.assessmentCritical", { score: quiz.score, count: quiz.criticalMistakes.length })
                      : t("admin.applications.quizNone")}
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusPill app={r.app} />
                    <ArrowRight className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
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
        <p className="mt-6 text-base text-muted-foreground">{t("admin.sitters.empty")}</p>
      ) : (
        <ul className="mt-6 space-y-3">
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
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string>();
  const app = row.app;
  const flags = publicationFlags(state, app);
  const visibility = visibilityOf(app, flags);
  const eligible = row.profile ? reinstateEligible(app, row.profile) : false;
  const suspended = Boolean(app.suspension);

  const decide = () => {
    if (!admin || !row.profile) return;
    if (reason.trim().length < 3) {
      setError(t("admin.decision.reasonRequired"));
      return;
    }
    const at = new Date().toISOString();
    const done = action.run({
      type: "adminDecide",
      applicationId: app.id,
      decision: suspended
        ? { action: "reinstate", at, adminId: admin.id, reason: reason.trim(), profile: row.profile }
        : { action: "suspend", at, adminId: admin.id, reason: reason.trim() },
    });
    if (done) {
      setOpen(false);
      setReason("");
    }
  };

  return (
    <li className="rounded-3xl bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Link to={`${ADMIN.applications}/${app.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
            <bdi>{row.name}</bdi>
          </Link>
          <p className="text-sm text-muted-foreground">
            <bdi>{row.profile?.publicName}</bdi> · {wilayaName(row.wilaya, lng) ?? "—"} · {t(`admin.sitters.visibility.${visibility}`)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill app={app} />
          <Button
            variant={suspended ? "default" : "outline"}
            size="sm"
            className={suspended ? undefined : "text-brand hover:bg-brand-soft hover:text-brand"}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            {suspended ? t("admin.sitters.reinstate") : t("admin.sitters.suspend")}
          </Button>
        </div>
      </div>
      {suspended && app.suspension && (
        <p className="mt-2 text-sm text-foreground">
          {t("admin.sitters.suspendedBecause")} {app.suspension.reason}
        </p>
      )}
      {open && (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          {suspended && !eligible && <p className="text-sm text-brand">{t("admin.sitters.notEligible")}</p>}
          <label className="block">
            <span className="text-sm font-medium text-foreground">{t("admin.decision.reason")}</span>
            <Textarea
              className="mt-1"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(undefined);
              }}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={decide} disabled={suspended && !eligible}>
              {suspended ? t("admin.sitters.confirmReinstate") : t("admin.sitters.confirmSuspend")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
          </div>
          <SaveFeedback save={action.save} onRetry={action.retry} />
        </div>
      )}
      {flags.hidden && <p className="mt-2 text-sm text-muted-foreground">{t("admin.sitters.hiddenBySitter")}</p>}
    </li>
  );
}

/* ------------------------------------------------------------ reviews */

export function AdminReviews() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const reviews = reportedReviews(state);
  return (
    <>
      <PageTitle title={t("admin.nav.reviews")} intro={t("admin.reviews.intro")} />
      {reviews.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-card p-6 text-base text-muted-foreground shadow-card">{t("admin.reviews.empty")}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {reviews.map((r) => (
            <ReviewRow key={r.id} id={r.id} sitter={sitterNameFor(state, r.sitterId)} author={r.authorName} rating={r.rating} body={r.body} />
          ))}
        </ul>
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

  const decide = (hide: boolean) => {
    if (!admin) return;
    if (reason.trim().length < 3) {
      setError(t("admin.decision.reasonRequired"));
      return;
    }
    if (action.run({ type: "moderateReview", reviewId: id, adminId: admin.id, at: new Date().toISOString(), hide, reason: reason.trim() })) {
      setReason("");
    }
  };

  return (
    <li className="rounded-3xl bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-foreground">
          {t("admin.reviews.about", { sitter: isolate(sitter), author: isolate(author) })}
        </p>
        <span className="inline-flex items-center gap-1 text-sm text-foreground">
          <Star className="size-4 fill-current text-foreground" aria-hidden="true" />
          {t("admin.reviews.rating", { rating })}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-line text-base text-foreground">{body || t("admin.reviews.noComment")}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {decided
          ? t(decided.hide ? "admin.reviews.hidden" : "admin.reviews.kept", { admin: isolate(getDemoAdmin(decided.by)?.name ?? "") })
          : t("admin.reviews.awaiting")}
        {decided?.reason ? ` — ${decided.reason}` : ""}
      </p>
      <div className="mt-4 space-y-3 border-t border-border pt-4">
        <label className="block">
          <span className="text-sm font-medium text-foreground">{t("admin.decision.reason")}</span>
          <Textarea
            className="mt-1"
            rows={2}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError(undefined);
            }}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="text-brand hover:bg-brand-soft hover:text-brand" onClick={() => decide(true)}>
            {t("admin.reviews.hide")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => decide(false)}>
            {t("admin.reviews.keep")}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{t("admin.reviews.ratingStays")}</p>
        <SaveFeedback save={action.save} onRetry={action.retry} />
      </div>
    </li>
  );
}
