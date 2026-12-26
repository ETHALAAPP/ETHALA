/* ---------------------------------------------------------------------------
   NAVIGATION DECISIONS — one place for "where does this go?" (Nidz 1.6).

   The 1.5 navigation audit found the same intention landing in different
   places depending on the door used: "my sitter space" opened the empty inbox
   from Home and the logo, the dashboard from Compte, and the sitter
   introduction from the inbox's own empty state (NAV-01). A confirmation said
   "published" while the search said "not found" (NAV-02). Each screen had
   carried its own copy of the rule.

   Every such decision now lives here, as a pure function of the stored state:
   the logo, Home, Compte, the tab bar, the inbox and the confirmations all ask
   the same question and get the same answer. No React, no storage — so each
   rule is unit-tested in tests/unit/navigation.test.ts.
   ------------------------------------------------------------------------ */

import type { DemoState } from "@/state/demo/reducer";
import type { CareRequest } from "./types";
import type { Workspace } from "./workspace";
import { awaitingReplyFrom } from "./clarification";
import { notificationsFor, unreadThreads } from "./notifications";
import { unseenCount } from "@/lib/notifications-seen";
import { proposalAwaitsOwner, requestAwaitsSitter } from "./publications";
import { findPost, isPubliclyListed, postsPublished, proposalsReceived, requestsReceived, requestsSent } from "./repository";
import { toISODate, today } from "@/utils/dates";

const todayISO = () => toISODate(today());
import { SITTER_DASHBOARD } from "./sitter-sections";

/* ------------------------------------------------------- sitter side */

/**
 * Where the visitor's sitter profile stands, as an owner would experience it.
 *
 *   none    no sitter profile has been started on this device;
 *   draft   started, never published;
 *   listed  published AND still publishable — owners find it;
 *   hidden  published, then an essential was removed — owners do NOT find it.
 *
 * `hidden` is the state the old confirmation screen could not see: the
 * `published` flag alone says yes, the search says no. `isPubliclyListed` is
 * the search's own rule, so the two can no longer disagree.
 */
export type SitterVisibility = "none" | "draft" | "listed" | "hidden";

export function sitterVisibility(state: DemoState): SitterVisibility {
  const sitter = state.sitter;
  if (!sitter) return "none";
  /* ETHALA 1.2: nothing is public before an approval. An approved profile
     that owners cannot find (not activated, hidden, suspended, a change to
     review, an out-of-range rate) is `hidden`; everything before approval is
     a `draft` of the application. */
  if (isPubliclyListed(state, sitter.profile)) return "listed";
  return sitter.application.status === "approved" ? "hidden" : "draft";
}

/**
 * The next thing a sitter has to do, as an address.
 *
 * A returning sitter resumes from the dashboard. It points to the next
 * application or profile step and shows the status of a submitted application.
 */
export function sitterResumePath(state: DemoState): string {
  const sitter = state.sitter;
  if (!sitter) return "/sitter/start";
  return SITTER_DASHBOARD;
}

/**
 * Where a space begins — for the logo, for `/`, for the space switch in
 * Compte and on Home. ONE answer per state (NAV-01).
 *
 * The sitter side begins at its requests only once owners can actually find
 * the profile; until then — and again if it falls out of the results — it
 * begins where the work is.
 */
export function workspaceHome(state: DemoState, workspace: Workspace): string {
  if (workspace === "owner") return "/";
  return sitterVisibility(state) === "listed" ? SITTER_HOME : sitterResumePath(state);
}

/** The sitter's Accueil since 1.7: the feed of published requests. */
export const SITTER_HOME = "/sitter/feed";

/** A space's Accueil — the first tab of its bar, whatever the state of the
    sitter profile. Where a change of space always lands. */
export function workspaceAccueil(workspace: Workspace): string {
  return workspace === "owner" ? "/" : SITTER_HOME;
}

/* ------------------------------------------------------------- session */

/**
 * Whether this device has an account and is « signed in » to it (Nidz 1.7).
 * A local session — see `DemoState.signedIn` — never an authentication.
 */
export function hasSession(state: DemoState): boolean {
  return Boolean(state.account && state.signedIn);
}

/* Addresses anyone may read without being signed in: the way in, the public
   directory and profiles, and the help and policies. Everything else holds
   the account's own data — its animals, requests, messages, profile and
   settings. An ALLOW-list: a route added later is private by default. */
const PUBLIC_PATHS: readonly RegExp[] = [
  /^\/$/,
  /^\/welcome$/,
  /^\/register(\/[^/]+)?$/,
  /^\/login$/,
  /^\/auth$/,
  /^\/start$/,
  /^\/search$/,
  /^\/sitters\/[^/]+$/,
  /^\/help$/,
  /^\/policies$/,
  /* The admin demo (ETHALA 1.2) is gated by its OWN, separate session
     (`AdminGate`), never by the user's — a user account grants nothing there. */
  /^\/admin(\/.*)?$/,
];
/* `/sitter/:id` is the pre-1.3 address of a public profile (it redirects);
   these first segments are the sitter's own area, not profile ids. */
const SITTER_AREA = new Set(["feed", "posts", "requests", "profile", "join", "preview", "published", "trust", "start", "register", "dashboard", "apply"]);

/* Profiles and individual request sheets keep the wordmark and Back. */
const FOCUS_PATHS: readonly RegExp[] = [/^\/sitters\/[^/]+$/, /^\/(?:owner\/requests|owner\/posts|sitter\/posts)\/[^/]+$/];

export function isFocusScreen(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return FOCUS_PATHS.some((re) => re.test(path));
}

export function isPublicPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (PUBLIC_PATHS.some((re) => re.test(path))) return true;
  const legacy = /^\/sitter\/([^/]+)$/.exec(path);
  return Boolean(legacy && !SITTER_AREA.has(legacy[1]));
}

/**
 * Where a signed-out device is sent instead of a private address: « Se
 * connecter », carrying the address so signing in returns to it. Null when
 * the address may be shown — a session, no account at all (those screens
 * explain what an account allows), or a public address.
 */
export function signedOutRedirect(state: DemoState, pathname: string, search = ""): string | null {
  if (!state.account || state.signedIn || isPublicPath(pathname)) return null;
  return `${LOGIN_PATH}?next=${encodeURIComponent(pathname + search)}`;
}

/**
 * Where an account goes once it exists: a brand-new account chooses its first
 * activity (`/start`); a returning one goes back to where it left off — the
 * home of the last active space (§2.2).
 */
export function afterSignInPath(state: DemoState, { isNew = false } = {}): string {
  if (isNew) return START_PATH;
  return workspaceHome(state, state.activeWorkspace === "sitter" && state.sitter ? "sitter" : "owner");
}

export const WELCOME_PATH = "/welcome";
export const START_PATH = "/start";
export const REGISTER_PATH = "/register";
export const LOGIN_PATH = "/login";

/** Where each journey starts once there is a session (ETHALA 1.5). */
export const JOURNEY_START: Readonly<Record<"owner" | "sitter", string>> = {
  /* The owner starts on the Accueil (Mes animaux), where animals are added:
     the full-screen « Votre animal » step was removed. */
  owner: "/",
  sitter: "/sitter/start",
};

/**
 * Where a journey arrow on `/welcome` leads (ETHALA 1.5, D01–D03): the role is
 * chosen before any account, and the choice travels in `next`, the same
 * parameter every detour already uses. A device that already holds an account
 * signs in to it rather than opening a second one. Choosing creates nothing
 * and switches no space.
 */
export function entryChoicePath(state: DemoState, choice: "owner" | "sitter"): string {
  const door = state.account ? LOGIN_PATH : REGISTER_PATH;
  return `${door}?next=${encodeURIComponent(JOURNEY_START[choice])}`;
}

/* ------------------------------------------------------------ badges */

/**
 * The number on a tab: things that are waiting for THIS person, from their own
 * data — never activity invented to pull them back.
 *
 *   owner Demandes   a sitter asked a question and waits for the owner;
 *   sitter Demandes  a request still needs the sitter's decision (and is not
 *                    waiting on an answer from the owner);
 *   Messages         conversations this space has not opened since the other
 *                    side wrote (the count the header used to carry).
 *
 * Zero means no badge.
 */
export function navBadge(
  state: DemoState,
  workspace: Workspace,
  to: string,
  seen: Record<string, string[]> = {},
): number {
  switch (to) {
    case "/owner/requests":
      /* A sitter's question waiting on the owner, and proposals on the
         owner's published requests still waiting for a decision. */
      /* Only what can still be decided: a past stay or a closed post is
         history, and a badge that can never clear teaches people to ignore
         it. */
      return (
        requestsSent(state).filter((r) => awaitingReplyFrom(r) === "owner" && requestAwaitsSitter(r, todayISO())).length +
        proposalsReceived(state).filter((p) => proposalAwaitsOwner(p, findPost(state, p.postId), todayISO())).length
      );
    case "/sitter/requests":
      return requestsReceived(state).filter((r) => requestAwaitsSitter(r, todayISO()) && awaitingReplyFrom(r) !== "owner")
        .length;
    case MESSAGES_PATH:
      /* Unread conversations only: notifications have their own door
         (navigation 2026 — the bell, and the phone's Notifications tab). */
      return unreadThreads(state, workspace);
    case NOTIFICATIONS_PATH:
      return unseenNotifications(state, workspace, seen);
    default:
      return 0;
  }
}

/** Notifications of this space not yet seen (the bell's panel, or the
    phone's Notifications screen). Conversations are counted by Messages. */
export function unseenNotifications(state: DemoState, workspace: Workspace, seen: Record<string, string[]>): number {
  return unseenCount(seen, workspace, notificationsFor(state, workspace).filter((n) => n.kind !== "message"));
}

/* ---------------------------------------------------------- messages */

export const MESSAGES_PATH = "/messages";

/** Notifications as a screen of their own: the phone's tab (navigation
    2026). From md the header's bell opens the same list in a panel. The old
    `/messages?tab=notifications` lands here, or on the panel. */
export const NOTIFICATIONS_PATH = "/notifications";

/** A conversation's own address: `/messages/:id` or the owner's door from a
    profile, `/messages/to/:sitterId`. Below 1024 px it is a screen of its own,
    drawn without the shell's header or bar (ETHALA 1.5, D05). */
export function isConversationPath(pathname: string): boolean {
  return /^\/messages\/(to\/)?[^/]+\/?$/.test(pathname);
}

/**
 * The addresses that are one master–detail page on a wide screen — the list
 * or rail stays mounted while the pane beside it changes (ETHALA 1.5, D05 and
 * D06). The shell keys the page on this rather than on the path, so choosing
 * a row neither remounts the page nor replays its entrance. Null elsewhere.
 */
export function splitPageKey(pathname: string): string | null {
  if (/^\/settings(\/[^/]+)?\/?$/.test(pathname)) return "/settings";
  if (pathname === MESSAGES_PATH || isConversationPath(pathname)) return MESSAGES_PATH;
  return null;
}

/* ---------------------------------------------------------- requests */

/**
 * The one address of a request's confirmation. The sitter in the path is the
 * request's own sitter — the screen redirects any other combination here
 * (NAV-04), so a hand-assembled link can never show one name in the address
 * and another on the screen.
 */
export function requestSentPath(request: Pick<CareRequest, "id" | "sitterId">): string {
  return `/owner/request/${encodeURIComponent(request.sitterId)}/sent?id=${encodeURIComponent(request.id)}`;
}

/* ---------------------------------------------------- Demandes (1.7) */

/** The three sections of Demandes, the same words on both sides; what each
    holds depends on the space (§20). In the address, like Messages. */
export const REQUEST_TABS = ["received", "sent", "validated"] as const;
export type RequestsTab = (typeof REQUEST_TABS)[number];

export function requestsTabFrom(params: URLSearchParams, fallback: RequestsTab = "received"): RequestsTab {
  const value = params.get("tab");
  return (REQUEST_TABS as readonly string[]).includes(value ?? "") ? (value as RequestsTab) : fallback;
}

/** The section the owner's Demandes opens on when its address names none: what
    waits for an answer, else what they sent. */
export function ownerRequestsOpening(state: DemoState): RequestsTab {
  const todayISO = toISODate(today());
  const proposals = proposalsReceived(state);
  if (proposals.some((p) => proposalAwaitsOwner(p, findPost(state, p.postId), todayISO))) return "received";
  return requestsSent(state).length === 0 && postsPublished(state).length === 0 ? "received" : "sent";
}

export function requestsPath(workspace: Workspace, tab?: RequestsTab): string {
  const base = workspace === "owner" ? "/owner/requests" : "/sitter/requests";
  return tab ? `${base}?tab=${tab}` : base;
}

/** A published request, from the side looking at it. */
export function postPath(workspace: Workspace, postId: string): string {
  return `${workspace === "owner" ? "/owner/posts" : "/sitter/posts"}/${encodeURIComponent(postId)}`;
}

/** The owner's Accueil views, in the address (`?view=explore`). */
export const HOME_VIEWS = ["animals", "explore"] as const;
export type HomeView = (typeof HOME_VIEWS)[number];

export function homeViewFrom(params: URLSearchParams): HomeView {
  return params.get("view") === "explore" ? "explore" : "animals";
}
