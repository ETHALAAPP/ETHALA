import { ThemeChoices } from "@/components/shared/ThemeControls";
import Find from "./Find";
import { Shortcuts, ShortcutEntry } from "./Shortcuts";
import { useLayoutEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Navigate, Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Flag, LogOut, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { RectangleSplit2x1, PersonCropCircle, ListBulletClipboard, SquareGrid2x2 } from "@/components/icons/symbols";
import BrandMark from "@/components/shared/BrandMark";
import OptionGroup from "@/components/shared/OptionGroup";
import { Button } from "@/components/ui/button";
import { adminSignIn, adminSignOut, useAdminSession } from "@/data/admin-session";
import { DEMO_ADMINS } from "@/data/admins";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

import { Desk, remember } from "./desk";
import { useMediaQuery } from "@/hooks/use-mobile";
import { InspectorHost } from "./Directory";
import { MessageDrafts } from "@/components/messages/office-drafts";
import { releaseMedia } from "@/utils/media";
import { localId, unread } from "@/data/office";
import { Gearshape2, BubbleLeft } from "@/components/icons/symbols";
import { pendingReports } from "@/data/review-moderation";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { rowsOf, matchesStatus } from "./admin-rows";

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
  users: "/admin/users",
  messages: "/admin/messages",
  reviews: "/admin/reviews",
  settings: "/admin/settings",
} as const;

const NAV: { to: string; key: string; icon: LucideIcon; end?: boolean }[] = [
  { to: ADMIN.home, key: "overview", icon: SquareGrid2x2, end: true },
  { to: ADMIN.applications, key: "applications", icon: ListBulletClipboard },
  { to: ADMIN.users, key: "users", icon: Users },
  { to: ADMIN.reviews, key: "reviews", icon: Flag },
  { to: ADMIN.messages, key: "messages", icon: BubbleLeft },
];

/** Every admin route but the sign-in sits behind this. */
export function AdminLayout() {
  const admin = useAdminSession();
  const { state } = useDemo();
  const location = useLocation();

  if (!admin) {
    return <Navigate to={`${ADMIN.login}?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return <AdminFrame key={admin.id + admin.since + localId(state.account)} id={admin.id} name={admin.name} />;
}

function AdminFrame({ name, id }: { name: string; id: string }) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { state } = useDemo();
  const main = useRef<HTMLElement>(null);
  const [drafts] = useState(() => new Map<string, string>());
  const [cache] = useState(() => new Map<string, unknown>());
  useLayoutEffect(() => () => releaseMedia(), []);
  const preference = "ethala.rail." + id;
  const [rail, setRail] = useState(() => {
    try {
      return localStorage.getItem(preference) === "1";
    } catch {
      return false;
    }
  });
  const tablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");
  const desktop = useMediaQuery("(min-width: 1024px)");
  const collapsed = tablet || (rail && desktop);
  const counts: Record<string, number> = {
    applications: rowsOf(state).filter((r) => matchesStatus(r.app, "process")).length,
    reviews: Object.values(state.reviewModeration).flatMap(pendingReports).length,
    messages: Object.values(state.office).filter((thread) => unread(thread, id) > 0).length,
  };
  const section = "/" + pathname.split("/").slice(1, 3).join("/");
  useLayoutEffect(() => {
    remember(cache, "route:" + section, pathname + search);
    if (pathname === ADMIN.applications) remember(cache, "applications:list", search.slice(1));
    const node = main.current!;
    const key = "scroll:" + pathname + search;
    const y = Number(cache.get(key) ?? 0);
    node.scrollTop = y;
    const frame = requestAnimationFrame(() => {
      node.scrollTop = y;
    });
    return () => cancelAnimationFrame(frame);
  }, [cache, pathname, section, search]);

  return (
    <Shortcuts id={id}>
      <Desk.Provider value={cache}>
        <MessageDrafts.Provider value={drafts}>
          <InspectorHost>
            <Find />
            <div className="flex h-dvh flex-col bg-background md:flex-row">
              <Helmet>
                <meta name="robots" content="noindex" />
              </Helmet>
              <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:bg-card">
                {t("admin.skip")}
              </a>
              <aside
                className={cn(
                  "flex shrink-0 items-center justify-between gap-2 border-border bg-card px-3 pt-[max(.5rem,env(safe-area-inset-top))] md:flex-col md:items-stretch md:overflow-y-auto md:border-e md:py-4",
                  collapsed ? "md:w-20" : "md:w-60",
                )}
              >
                <div className="flex items-center justify-between">
                  {!collapsed && <BrandMark />}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="hidden lg:inline-flex"
                    aria-expanded={!rail}
                    aria-label={t("ops.sidebar")}
                    onClick={() => {
                      try {
                        localStorage.setItem(preference, rail ? "0" : "1");
                      } catch {
                        /* session only */
                      }
                      setRail(!rail);
                    }}
                  >
                    <RectangleSplit2x1 />
                  </Button>
                </div>
                <nav
                  aria-label={t("admin.navLabel")}
                  className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:static md:mt-5 md:flex-1 md:border-0 md:pb-0 max-md:[body:has(textarea:focus)_&]:hidden max-md:[body:has(input:focus)_&]:hidden"
                >
                  <ul className="flex overflow-x-auto md:flex-col md:gap-1">
                    {NAV.map(({ to, key, icon: Icon }) => {
                      const active = section === to;
                      const target = active ? to : String(cache.get("route:" + to) ?? to);
                      const label = t(`admin.nav.${key}`);
                      return (
                        <li key={key} className="min-w-0 flex-1 md:flex-none">
                          <Link
                            to={target}
                            title={label}
                            aria-label={label}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-caption focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:min-h-12 md:text-sm",
                              !collapsed && "md:flex-row md:justify-start md:gap-3 md:px-3 md:text-start",
                              active ? "bg-primary-soft font-semibold text-primary" : "text-muted-foreground hover:bg-secondary",
                            )}
                          >
                            <Icon className="size-5 shrink-0" aria-hidden="true" />
                            <span className={cn("[overflow-wrap:anywhere]", collapsed && "md:sr-only")}>
                              <span className="md:hidden">{t(`ops.tab.${key}`)}</span>
                              <span className="hidden md:inline">{label}</span>
                            </span>
                            {counts[key] > 0 && (
                              <span
                                className={cn(
                                  "rounded-full bg-secondary px-1.5 text-caption font-semibold tabular-nums text-foreground",
                                  collapsed ? "absolute end-0 top-0" : "absolute end-0 top-0 md:static md:ms-auto",
                                )}
                              >
                                {counts[key]}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" aria-label={name} className="gap-2">
                      <PersonCropCircle className="size-5" />
                      {!collapsed && <bdi>{name}</bdi>}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>
                      {name} · {t("admin.login.fictional")}
                    </DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link to={ADMIN.settings}>
                        <Gearshape2 className="me-2 size-4" />
                        {t("admin.nav.settings")}
                      </Link>
                    </DropdownMenuItem>
                    <ShortcutEntry menu />
                    <DropdownMenuItem onSelect={adminSignOut}>{t("admin.signOut")}</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </aside>
              <main
                id="admin-main"
                ref={main}
                onScroll={(e) => remember(cache, "scroll:" + pathname + search, e.currentTarget.scrollTop)}
                tabIndex={-1}
                className="min-h-0 min-w-0 flex-1 overflow-auto px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-4 outline-none md:px-6 md:py-6 xl:px-10"
              >
                <div className="mx-auto max-w-[92rem]">
                  <Outlet />
                </div>
              </main>
            </div>
          </InspectorHost>
        </MessageDrafts.Provider>
      </Desk.Provider>
    </Shortcuts>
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
      <section className="mt-6 max-w-xl rounded-2xl bg-card p-6 shadow-card">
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
        <h2 className="mt-6 mb-2 font-medium" id="admin-theme">
          {t("theme.title")}
        </h2>
        <ThemeChoices labelledBy="admin-theme" />
        <ShortcutEntry />
        <Button variant="outline" className="mt-6" onClick={adminSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          {t("admin.signOut")}
        </Button>
      </section>
    </>
  );
}
