import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";

import { hasSession, isConversationPath, isFocusScreen, splitPageKey } from "@/data/navigation";
import { useIsWide } from "@/hooks/use-mobile";
import { resolveWorkspace, type Workspace } from "@/data/workspace";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";

import { BackSlotContext } from "@/components/shared/top-bar";
import RouteLoading from "@/components/shared/RouteLoading";
import Header from "./Header";
import Footer from "./Footer";
import WorkspaceNav from "./WorkspaceNav";
import { isNavigable, workspaceDestinations, type NavContext } from "./workspace-nav";

/**
 * The browsable shell: header, page, footer, and the mobile navigation.
 *
 * Applied through a layout route rather than wrapped around every screen, so
 * flow routes can opt out of the chrome entirely. A wizard step that carries
 * its own back control and its own action bar must not also carry a site
 * header — two competing navigations on one screen is exactly the ambiguity
 * §4.2 warns about, and the bottom bar would compete with the step's action.
 *
 * The shell deliberately does NOT decide a back control. Only the page knows
 * what its parent is, which is why `useBack` makes the fallback a required
 * argument; a shell-level guess would send a visitor somewhere plausible and
 * wrong. Browsable screens render `BackButton` themselves; the shell only
 * provides WHERE it lands — a slot at the inline start of the sticky header
 * (`BackSlotContext`), so the control has the same place as on a flow step and
 * stays in view while the page scrolls (Nidz 1.4 corrections).
 */
/** Rendered beside the routed screen, inside its Suspense boundary: it mounts
    only once the screen's code has loaded, and says so before paint. */
function RouteReady({ onReady }: { onReady: (ready: true) => void }) {
  useLayoutEffect(() => onReady(true), [onReady]);
  return null;
}

export default function Layout() {
  const location = useLocation();
  const { pathname } = location;
  const navigationType = useNavigationType();
  /* A master–detail screen swapping its pane beside a list that stays put
     (Paramètres' rail, Messages from 1024 px) marks the navigation `inPlace`:
     neither the scroll nor the focus moves — the person is still where they
     chose. The page decides whether its pane needs to come into view. */
  const inPlace = Boolean((location.state as { inPlace?: unknown } | null)?.inPlace);
  const wide = useIsWide();
  /* ETHALA 1.5 (D05): below 1024 px a conversation is a screen of its own. */
  const bare = !wide && isConversationPath(pathname);
  /* One key per screen as the person sees it: a wide master–detail page is
     one screen whichever row is open; so is a phone's conversation when its
     address settles from the profile's door (`/messages/to/…`) to its own. */
  const pageKey = bare ? "/messages/:conversation" : (wide && splitPageKey(pathname)) || pathname;
  const { state } = useDemo();
  /* The header's back slot, as state so screens re-render into it once the
     header has mounted. */
  const [backSlot, setBackSlot] = useState<HTMLElement | null>(null);
  const [routeReady, setRouteReady] = useState(false);

  /* A new screen starts at its top. React Router resets nothing, so a tab
     tapped from far down a long list opened its destination part-way down
     (Audit 1.3 LOT 04 review). Back and Forward (POP) keep the browser's own
     scroll restoration.
     ETHALA 1.5: only a NEW screen. A screen that rewrites its own address
     (filters, List/Map — a replace on the same path) right after a Back or a
     reload changed `navigationType` alone, and that jumped the page to its
     top and pulled focus to the heading mid-task. */
  /* Null until the first run: arriving in the shell from a flow screen is a new screen too. */
  const shownPath = useRef<string | null>(null);
  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    if (navigationType === "POP" || inPlace) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    /* …and focus moves to its heading, as FlowScreen does for every step: a
       screen-reader user hears where they arrived instead of nothing, and a
       keyboard user's next Tab starts in the new screen. Screens load on
       demand now, so the heading may need a few frames to exist. No visible
       ring on programmatic focus. */
    const deadline = performance.now() + 5000;
    let handle = 0;
    const focusHeading = () => {
      /* VISIBLE heading only: while the new screen's code loads, React keeps
         the previous screen mounted but hidden, and focusing its heading
         silently fails. */
      const heading = [...document.querySelectorAll<HTMLElement>("main h1, h1[data-screen-heading]")].find(
        (h) => h.getClientRects().length > 0,
      );
      if (heading) {
        if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
        heading.classList.add("focus:outline-none");
        heading.focus({ preventScroll: true });
        if (document.activeElement === heading) return;
      }
      if (performance.now() < deadline) handle = window.requestAnimationFrame(focusHeading);
    };
    handle = window.requestAnimationFrame(focusHeading);
    return () => window.cancelAnimationFrame(handle);
  }, [pathname, navigationType, inPlace]);

  /* Which workspace's chrome to draw. The PATH decides when it belongs to one
     side — so a public sitter profile, an owner-side screen living under
     `/sitters/`, keeps the owner's navigation even for a visitor who is
     themselves a sitter. A shared screen (Settings, Help, Policies) follows the
     workspace the account is actually in.

     Reading the state here never WRITES it. Only an explicit switch changes the
     active workspace; drawing a nav must not decide who you are. */
  const workspace: Workspace = resolveWorkspace(pathname, state.activeWorkspace);

  const navContext: NavContext = {
    /* Nidz 1.7: navigation is for someone inside their account. A shared
       profile link opened without one shows the page, not a bar of tabs
       that would all lead back to the welcome screen. */
    entered: hasSession(state),
    sitterSpace: Boolean(state.sitter),
    focus: isFocusScreen(pathname),
  };
  const hasBar = isNavigable(workspaceDestinations(workspace, navContext));

  if (bare) {
    return (
      <div key={pageKey} className="page-in">
        <Suspense fallback={<RouteLoading />}>
          <Outlet />
        </Suspense>
      </div>
    );
  }

  return (
    /* `has-bottom-nav` reserves scroll padding under the mobile bar, so a
       focused control is never scrolled underneath it (WCAG 2.2 AA 2.4.11).
       Conditional, because the bar is genuinely absent on the whole sitter side
       and before the introduction — applied unconditionally it reserved 5rem of
       phantom padding under screens with nothing pinned to them, and 11rem
       where a pinned action bar stacked with it. */
    <div className={cn("flex min-h-dvh flex-col", hasBar && "has-bottom-nav")}>
      {/* The language lives in Paramètres (and on the welcome screen); Messages
          is a tab, not a header icon: one way to each, in the same place on
          both sides (Nidz 1.7 §15.1). */}
      <Header
        workspace={workspace}
        navContext={navContext}
        backSlot={setBackSlot}
      />
      {/* `pb-28` below md keeps the last content clear of the floating tab
          bar, which overlays the page rather than taking a row of its own. */}
      <main className={cn("flex-1", hasBar && "pb-28 md:pb-0")}>
        {/* Inside the shell, so the header and the bar stay put while a
            screen's code loads — only the page area waits. Keyed on the path
            so each arrival plays the one entrance (`page-in`: 6px rise, 220ms
            ease-out, from an almost-visible first frame). */}
        <div key={pageKey} className="page-in">
          <BackSlotContext.Provider value={backSlot}>
            <Suspense fallback={<RouteLoading />}>
              <Outlet />
              <RouteReady onReady={setRouteReady} />
            </Suspense>
          </BackSlotContext.Provider>
        </div>
      </main>
      {/* Below md, when the bottom bar is there, the footer would be a second
          navigation under the first (Audit 1.3 LOT 09). Help and Policies
          stay one tap away in Compte, which is in the bar. */}
      {/* Not before the first screen's code has arrived: drawn under the
          loading state, the footer sat in view and was then pushed out by the
          page (CLS 0.105 on desktop Explorer, ETHALA 1.5 Phase 12). */}
      {routeReady && <Footer hideOnMobile={hasBar || navContext.focus} />}
      <WorkspaceNav workspace={workspace} context={navContext} />
    </div>
  );
}
