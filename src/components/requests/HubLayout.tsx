import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import type { RequestsTab } from "@/data/navigation";
import { parseRef, refKey, type HubRef } from "@/data/requests-hub";
import { useIsWide } from "@/hooks/use-mobile";
import { restoreScroll } from "@/lib/scroll";
import { lastScroll, lastView } from "@/lib/view-memory";
import "./requests-hub.css";

/**
 * The Demandes workspace (desktop): a request opens INSIDE the page — the
 * header and the views bar stay where they are, the list and the calendar
 * give way to the request's sheet and its tracking, and Back returns to the
 * list where it was left. The opened request is in the address (`?open=`),
 * so Back, a reload and a shared link behave like any other view. A phone
 * keeps each request's own screen (`phoneHref`), except where there is none.
 */
export function useHubWorkspace(tab: RequestsTab) {
  const wide = useIsWide();
  const [params] = useSearchParams();
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const open = parseRef(params.get("open"));
  const openKey = open ? refKey(open) : null;

  /* Opening stands at the top of the request; closing finds the list where
     it was (the position the router kept when the request opened). */
  const previous = useRef(openKey);
  useLayoutEffect(() => {
    if (previous.current === openKey) return;
    const was = previous.current;
    previous.current = openKey;
    if (openKey && !was) window.scrollTo({ top: 0, behavior: "instant" });
    else if (!openKey && was) restoreScroll(lastScroll({ pathname, search }));
  }, [openKey, pathname, search]);

  const listSearch = (key: RequestsTab) => {
    const next = new URLSearchParams(lastView(pathname, key) ?? `?tab=${key}`);
    next.delete("open");
    next.set("tab", key);
    return `?${next}`;
  };

  return {
    wide,
    open,
    /** In the workspace: this page with the request open. */
    openHref: (ref: HubRef) => `${pathname}?tab=${tab}&open=${encodeURIComponent(refKey(ref))}`,
    /** The desktop opens in place; a phone goes to the request's screen. */
    hrefFor: (ref: HubRef, phoneHref: string | null) =>
      wide || phoneHref === null ? `${pathname}?tab=${tab}&open=${encodeURIComponent(refKey(ref))}` : phoneHref,
    close: () => {
      if ((state as { listKey?: string } | null)?.listKey) navigate(-1);
      else navigate({ pathname, search: listSearch(tab) }, { replace: true, state: { backward: true } });
    },
    /** A tab of the views bar: always the list, never a request left open. */
    setTab: (next: RequestsTab) => navigate({ pathname, search: listSearch(next) }, { replace: true, preventScrollReset: true }),
  };
}

export function HubLayout({ tabs, calendar, detail, children }: {
  tabs: ReactNode;
  calendar: ReactNode;
  /** The opened request, which takes the whole width. */
  detail: ReactNode;
  children: ReactNode;
}) {
  const wide = useIsWide();
  return (
    <div className="container pb-10 md:pb-16">
      {/* An opened request is one screen: its own Back, no tabs above it. */}
      {!detail && tabs}
      {detail ? (
        <div className="hub-layout" data-open="">
          {detail}
        </div>
      ) : (
        <div className="hub-layout">
          <div className="min-w-0">
            {!wide && calendar}
            {children}
          </div>
          {wide && <aside className="hub-aside">{calendar}</aside>}
        </div>
      )}
    </div>
  );
}
