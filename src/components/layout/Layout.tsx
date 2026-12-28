import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigationType, useOutlet, type Location } from "react-router-dom";

import { hasSession, isConversationPath, isFocusScreen, isSitterProfilePath, splitPageKey } from "@/data/navigation";
import { SITTER_DASHBOARD } from "@/data/sitter-sections";
import { useIsWide, useMediaQuery } from "@/hooks/use-mobile";
import { resolveWorkspace, type Workspace } from "@/data/workspace";
import { isAnimalVisit } from "@/data/booking-animal";
import { findOnScreen } from "@/lib/on-screen";
import { cn } from "@/lib/utils";
import { isReturn } from "@/lib/view-memory";
import { useDemo } from "@/state/demo/context";

import RouteLoading from "@/components/shared/RouteLoading";
import Header from "./Header";
import PageFrame, { useInertWhile } from "./PageFrame";
import WorkspaceNav from "./WorkspaceNav";
import { Cover, coverAt, useCoverAhead } from "./Cover";
import Deck from "./deck/Deck";
import { deckSlots, opensOver, slotAt } from "./deck/deck-slots";
import { isNavigable, workspaceDestinations, type NavContext } from "./workspace-nav";

/**
 * The browsable shell: header, page and the navigation bar. No footer: what
 * it linked to (Politiques, Aide, Compte) is in Compte and Paramètres.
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
function RouteReady() {
  useLayoutEffect(() => {
    if (document.documentElement.matches("[data-profile-motion], [data-tab-motion]")) {
      document.dispatchEvent(new Event("profile-route-ready"));
    }
  }, []);
  return null;
}

/** The page of an address: its routes read nothing but the path, so one that
    only changes its search, or is come back to, is not made of new ones. */
type Page = { key: string; visit: number; location: Location; content: ReactNode; covered: boolean };

/** `waiting`: under the screen one of its cards opened, as it was. */
function ShellPage({ page: { key, location, content }, waiting, backSlot }: { page: Page; waiting: boolean; backSlot: HTMLElement | null }) {
  const box = useRef<HTMLDivElement>(null);
  const beside = waiting ? "under" : null;
  useInertWhile(beside, box);
  /* Shown by a transition: no entrance of its own, then or later. */
  const [still] = useState(() => document.documentElement.matches("[data-profile-motion], [data-tab-motion], [data-welcome-motion], [data-space-motion], [data-already-shown]"));
  return (
    <div ref={box} className="page-in" data-beside={beside ?? undefined} style={still ? { animation: "none" } : undefined}>
      <PageFrame id={`under ${key}`} location={location} waiting={waiting} backSlot={backSlot}>
        {content}
        <RouteReady />
      </PageFrame>
    </div>
  );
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
  const pageKey = bare ? "/messages/:conversation" : splitPageKey(pathname, wide) ?? pathname;
  const { state } = useDemo();
  /* The header's back slot, as state so screens re-render into it once the
     header has mounted. */
  const [backSlot, setBackSlot] = useState<HTMLElement | null>(null);

  /* Where a screen stands on arrival — its top, or where it was left — is
     the router's (`placeScreen`). Here: the focus. Only for a NEW screen: one
     that rewrites its own address (filters, List/Map) right after a Back or a
     reload changes `navigationType` alone, mid-task. */
  /* Null until the first run: arriving in the shell from a flow screen is a new screen too. */
  const shownPath = useRef<string | null>(null);
  useEffect(() => {
    const from = shownPath.current;
    if (from === pathname) return;
    shownPath.current = pathname;
    if (navigationType === "POP" || inPlace) return;
    /* A section of the sitter's profile takes the focus itself, and gives it
       back to its row. */
    if (isSitterProfilePath(pathname) && (pathname !== SITTER_DASHBOARD || (from && isSitterProfilePath(from)))) return;
    /* The focus moves to its heading, as FlowScreen does for every step: a
       screen-reader user hears where they arrived instead of nothing, and a
       keyboard user's next Tab starts in the new screen. Screens load on
       demand now, so the heading may need a few frames to exist. No visible
       ring on programmatic focus. */
    const deadline = performance.now() + 5000;
    let handle = 0;
    const focusHeading = () => {
      /* A panel opened since (the bell, at its own address or while the screen
         was loading) has the focus: taken from it, the panel would close. */
      if (document.activeElement?.closest('[role="dialog"][data-state="open"]')) return;
      /* VISIBLE heading only: while the new screen's code loads, React keeps
         the previous screen mounted but hidden, and focusing its heading
         silently fails. */
      const heading = findOnScreen("main h1, h1[data-screen-heading]");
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
  const workspace: Workspace = isAnimalVisit(location) ? "owner" : resolveWorkspace(pathname, state.activeWorkspace);

  const navContext: NavContext = {
    /* Nidz 1.7: navigation is for someone inside their account. A shared
       profile link opened without one shows the page, not a bar of tabs
       that would all lead back to the welcome screen. */
    entered: hasSession(state),
    sitterSpace: Boolean(state.sitter),
    /* A phone opens a received request inside Demandes (`?open=`): the same
       focused screen as a request with an address of its own. */
    focus: isFocusScreen(pathname) || (!wide && /\/requests\/?$/.test(pathname) && new URLSearchParams(location.search).has("open")),
  };
  const hasBar = isNavigable(workspaceDestinations(workspace, navContext));

  /* Under a finger, the pages of the bar lie side by side (`Deck`). A screen
     under a tab — a profile, a request, Paramètres — is not one of them, and
     neither is a space the account is not in. */
  const touch = useMediaQuery("(pointer: coarse) and (max-width: 1023.98px)");
  const phone = useMediaQuery("(max-width: 767.98px)");
  const { i18n } = useTranslation();
  const { entered, sitterSpace } = navContext;
  const mine = touch && workspace === state.activeWorkspace && !isAnimalVisit(location);
  const slots = useMemo(() => {
    const destinations = mine ? workspaceDestinations(workspace, { entered, sitterSpace }) : [];
    return isNavigable(destinations) ? deckSlots(workspace, destinations, phone) : [];
  }, [mine, workspace, entered, sitterSpace, phone]);
  const at = slotAt(slots, location, state);
  /* A screen opened from a page of the bar covers it: the deck stays under a
     profile or a request, as it was, for the way back. Reached any other way
     (a shared link, a conversation) there is nothing under it to keep. */
  const deck = useRef<Workspace | null>(null);
  deck.current = at >= 0 || (deck.current === workspace && slots.length > 0 && navContext.focus) ? workspace : null;

  /* What a card opens: the screen of this address, or one being made ready
     under the page still on screen (`Cover`). */
  const ahead = useCoverAhead();
  const covers = coverAt(pathname) !== null;
  const cover = covers ? location : ahead;

  /* Off the deck — any page on a computer, the results of a search on a phone —
     the same holds: what a card opens covers its page, which waits under it,
     and is there again when it closes. For the way back only: a link to the
     same page is a new visit, and starts one. Nor does it wait with a sheet of
     its own still open, which would stand over the screen that covers it. */
  const outlet = useOutlet();
  const kept = useRef<Page | null>(null);
  if (at >= 0) kept.current = null;
  else if (!covers) {
    const left = kept.current;
    kept.current = {
      key: pageKey,
      visit: (left?.visit ?? 0) + (left?.covered && navigationType !== "POP" && !isReturn(location.state) ? 1 : 0),
      location,
      content: left?.location.pathname === pathname ? left.content : outlet,
      covered: false,
    };
  } else if (kept.current && opensOver(kept.current.location.search)) kept.current = null;
  else if (kept.current) kept.current.covered = true;
  const page = kept.current;

  if (bare) {
    return (
      <div key={pageKey} className="page-in">
        <Suspense fallback={<RouteLoading />}>{outlet}</Suspense>
      </div>
    );
  }

  return (
    <div className={cn("workspace-shell flex min-h-dvh flex-col", hasBar && "has-workspace-nav")}>
      {/* The language lives in Paramètres (and on the welcome screen); Messages
          is a tab, not a header icon: one way to each, in the same place on
          both sides (Nidz 1.7 §15.1). */}
      <Header
        workspace={workspace}
        navContext={navContext}
        backSlot={setBackSlot}
      />
      <main className="flex-1 pb-[var(--nav-space)]">
        {/* Inside the shell, so the header and the bar stay put while a
            screen's code loads — only the page area waits. Keyed on the path
            so each arrival plays the one entrance (`page-in`: 6px rise, 220ms
            ease-out, from an almost-visible first frame). */}
        {deck.current && (
          <Deck key={workspace} slots={slots} at={at} location={location} enabled={!navContext.focus} rtl={i18n.dir() === "rtl"} backSlot={backSlot} />
        )}
        {page && <ShellPage key={`${page.visit} ${page.key}`} page={page} waiting={covers} backSlot={backSlot} />}
        {cover && <Cover key={cover.pathname} location={cover} waiting={!covers} backSlot={backSlot} />}
      </main>
      <WorkspaceNav workspace={workspace} context={navContext} />
    </div>
  );
}
