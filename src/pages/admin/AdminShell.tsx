import { useLayoutEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ClipboardList, Flag, LayoutDashboard, LogOut, Settings2, ShieldAlert, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import BrandMark from "@/components/shared/BrandMark";
import OptionGroup from "@/components/shared/OptionGroup";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { adminSignIn, adminSignOut, useAdminSession } from "@/data/admin-session";
import { DEMO_ADMINS } from "@/data/admins";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

import { rowsOf } from "./admin-rows";

/* ---------------------------------------------------------------------------
   THE ADMIN DEMO (ETHALA 1.2) — the review desk, simulated in the browser.

   A separate session (`admin-session.ts`) as one of two fictional
   administrators; no password, no authentication, no security, and the
   screens say so. Desktop-first (a reviewer compares documents side by side),
   still usable on a phone. Every entry in the menu leads to a working screen.
   ------------------------------------------------------------------------ */

export const ADMIN = {
  home: "/admin",
  login: "/admin/login",
  applications: "/admin/applications",
  sitters: "/admin/sitters",
  reviews: "/admin/reviews",
  settings: "/admin/settings",
} as const;

const NAV: { to: string; key: string; icon: LucideIcon; end?: boolean }[] = [
  { to: ADMIN.home, key: "overview", icon: LayoutDashboard, end: true },
  { to: ADMIN.applications, key: "applications", icon: ClipboardList },
  { to: ADMIN.sitters, key: "sitters", icon: Users },
  { to: ADMIN.reviews, key: "reviews", icon: Flag },
  { to: ADMIN.settings, key: "settings", icon: Settings2 },
];

/** Every admin route but the sign-in sits behind this. */
export function AdminLayout() {
  const admin = useAdminSession();
  const location = useLocation();

  if (!admin) {
    return <Navigate to={`${ADMIN.login}?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return <AdminFrame name={admin.name} />;
}

/* ETHALA 1.5 (ADM-R01): a sidebar from 1024 px; below, a scrolling row of
   sections under a top line that keeps the fictional identity and the exit
   in reach. The current section is an ink outline and `aria-current`, never
   a filled teal pill — teal is for actions. */
function AdminFrame({ name }: { name: string }) {
  const { t } = useTranslation();
  const location = useLocation();
  const { state } = useDemo();
  const row = useRef<HTMLUListElement>(null);
  const workload = rowsOf(state).filter((r) => r.app.status === "submitted" || r.app.status === "inReview").length;

  /* The phone row keeps the current section in view, without moving the page. */
  useLayoutEffect(() => {
    const list = row.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    const l = list.getBoundingClientRect();
    const c = current.getBoundingClientRect();
    if (c.left < l.left + 16 || c.right > l.right - 16) list.scrollLeft += c.left + c.width / 2 - (l.left + l.width / 2);
  }, [location.pathname]);

  const link = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex min-h-11 items-center gap-3 whitespace-nowrap rounded-full px-4 text-ui transition-colors duration-150",
      "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px] focus-visible:ring-offset-card",
      isActive
        ? "bg-card font-semibold text-foreground shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))]"
        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
    );

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <Helmet>
        <meta name="robots" content="noindex" />
      </Helmet>
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2"
      >
        {t("admin.skip")}
      </a>
      <aside className="border-b border-border bg-card lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-e">
        <div className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] lg:block lg:px-5 lg:pt-6">
          <div className="min-w-0">
            <BrandMark />
            <p className="mt-1 text-sm font-medium text-muted-foreground">{t("admin.area")}</p>
          </div>
          <div className="flex min-w-0 flex-col items-end lg:hidden">
            <p className="max-w-full truncate text-sm font-medium text-foreground">
              <span className="sr-only">{t("admin.signedInAs")} </span>
              <bdi>{name}</bdi>
            </p>
            <button
              type="button"
              onClick={adminSignOut}
              className="-me-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-current focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <LogOut className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
              {t("admin.signOutShort")}
            </button>
          </div>
        </div>
        <nav aria-label={t("admin.navLabel")} className="pb-2 lg:mt-6 lg:flex-1 lg:px-3 lg:pb-3">
          <ul
            ref={row}
            className="relative flex gap-1 overflow-x-auto px-3 py-1 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {NAV.map(({ to, key, icon: Icon, end }) => (
              <li key={key} className="shrink-0">
                <NavLink to={to} end={end} className={link}>
                  <Icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
                  {t(`admin.nav.${key}`)}
                  {key === "applications" && workload > 0 && (
                    <span className="ms-auto inline-flex min-w-6 justify-center rounded-full bg-secondary px-1.5 text-sm font-semibold tabular-nums text-foreground ring-1 ring-inset ring-border">
                      <span className="sr-only">{t("admin.nav.toReview", { n: workload })}</span>
                      <span aria-hidden="true">{workload}</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden border-t border-border px-5 py-4 lg:block">
          <p className="text-sm text-muted-foreground">{t("admin.signedInAs")}</p>
          <p className="font-medium text-foreground">
            <bdi>{name}</bdi>
          </p>
          <p className="text-sm text-muted-foreground">{t("admin.login.fictional")}</p>
          <Button variant="ghost" size="sm" className="-ms-3 mt-2" onClick={adminSignOut}>
            <LogOut className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            {t("admin.signOut")}
          </Button>
        </div>
      </aside>
      <main id="admin-main" className="min-w-0 px-4 pb-16 pt-5 md:px-8 md:pt-8 lg:px-8 lg:pt-8 xl:px-10">
        <div className="mx-auto max-w-6xl">
          <p role="note" className="mb-6 flex items-start gap-2.5 rounded-2xl bg-card px-4 py-2.5 text-sm text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>{t("admin.banner")}</span>
          </p>
          <div key={location.pathname} className="page-in">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

export function AdminLogin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const admin = useAdminSession();
  const [choice, setChoice] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const raw = new URLSearchParams(location.search).get("next");
  /* Only an admin address may follow: `next` is untrusted input. */
  const next = raw && /^\/admin(\/[\w\-/]*)?(\?[\w=&%-]*)?$/.test(raw) && !raw.startsWith(ADMIN.login) ? raw : ADMIN.home;

  if (admin) return <Navigate to={next} replace />;

  const enter = () => {
    if (!choice) return;
    if (adminSignIn(choice)) navigate(next, { replace: true });
    else setFailed(true);
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <Helmet>
        <title>
          {t("common.appName")} — {t("admin.login.title")}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <main className="w-full max-w-md">
        <BrandMark size="lg" />
        <h1 className="mt-8 text-h1 font-semibold text-foreground">{t("admin.login.title")}</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">{t("admin.login.intro")}</p>
        <DemoNotice className="mt-6" compact title={t("admin.login.demoTitle")} body={t("admin.login.demoBody")} />
        <form
          className="mt-6 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            enter();
          }}
        >
          <p id="admin-choice" className="text-ui font-medium text-foreground">
            {t("admin.login.choose")}
          </p>
          <OptionGroup
            labelledBy="admin-choice"
            value={choice}
            onChange={(v) => {
              setChoice(v);
              setFailed(false);
            }}
            options={DEMO_ADMINS.map((a) => ({ value: a.id, label: a.name, description: t("admin.login.fictional") }))}
          />
          {failed && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {t("admin.login.failed")}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={!choice}>
            {t("admin.login.enter")}
          </Button>
        </form>
      </main>
    </div>
  );
}

export function AdminSettings() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const admin = useAdminSession();
  if (!admin) return null;
  const since = admin.since ? new Date(admin.since) : null;
  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("admin.nav.settings")}
        </title>
      </Helmet>
      <h1 className="text-h1 font-semibold text-foreground">{t("admin.nav.settings")}</h1>
      <section className="mt-6 max-w-xl rounded-3xl bg-card p-6 shadow-card">
        <dl className="space-y-4">
          <div>
            <dt className="text-sm text-muted-foreground">{t("admin.settings.identity")}</dt>
            <dd className="text-base font-medium text-foreground">
              <bdi>{admin.name}</bdi>
            </dd>
          </div>
          {since && !Number.isNaN(since.getTime()) && (
            <div>
              <dt className="text-sm text-muted-foreground">{t("admin.settings.since")}</dt>
              <dd className="text-base text-foreground">
                {new Intl.DateTimeFormat(lng, { dateStyle: "long", timeStyle: "short" }).format(since)}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-muted-foreground">{t("admin.settings.storage")}</dt>
            <dd className="text-base text-foreground">{t("admin.settings.storageValue")}</dd>
          </div>
        </dl>
        <p className="mt-6 text-base leading-relaxed text-muted-foreground">{t("admin.settings.security")}</p>
        <Button variant="outline" className="mt-6" onClick={adminSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          {t("admin.signOut")}
        </Button>
      </section>
    </>
  );
}
