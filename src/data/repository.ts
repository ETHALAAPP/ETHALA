/* ---------------------------------------------------------------------------
   THE DATA DOOR (Audit 1.3 LOT 10).

   Every screen that needs a sitter, a request, a review or a care moment asks
   here — and nothing outside this module imports a fixture file. That is the
   seam a backend replaces: the functions below keep their names and their
   result shapes, and their bodies become server queries.

   TODAY — two sources, both in this browser:
     - the fixtures in `demo-sitters.ts`, `demo-reviews.ts`, `demo-portfolio.ts`
       (examples, `isDemoFixture: true`, never real people);
     - the demo state (`src/state/demo/`): the visitor's own sitter profile,
       animals and requests, mirrored into localStorage.

   TOMORROW — see docs/NIDZ-1.3-BACKEND-HANDOFF.md for the endpoint each
   function becomes, who may call it, and what the server must check. The
   signatures here are synchronous because the data is; making them async is
   a change of transport that the screens will have to absorb (loading and
   error states), and the handoff document lists those screens.

   No fake API is written here: nothing pretends to fetch.
   ------------------------------------------------------------------------ */

import { DEMO_PORTFOLIO } from "./demo-portfolio";
import { DEMO_REVIEWS } from "./demo-reviews";
import { DEMO_SITTERS, getDemoSitter } from "./demo-sitters";
import { publicItemsFor } from "./portfolio";
import { reviewsFor } from "./reviews";
import type { CareRequest, SitterProfile } from "./types";
import { applicationOf, sitterDiscoverable } from "./eligibility";
import { DEMO_APPLICATIONS, demoApplicationProfile } from "./demo-applications";
import type { SitterApplication } from "./admission";
import { localId } from "./office";
import { commentHidden } from "./review-moderation";
import type { Review } from "./reviews";
import { DEMO_POSTS } from "./demo-posts";
import type { CarePost, Proposal } from "./publications";
import type { DemoState } from "@/state/demo/reducer";
import { conversationsFor, type Conversation, type ConversationSide } from "./conversations";

/* -------------------------------------------------------------- sitters */

/**
 * The sitters an owner can find: the example directory, plus the visitor's
 * own profile once it is published AND still has what publication requires
 * (a published profile that lost an essential is not offered — LOT 05).
 *
 * Server: `GET /sitters?criteria…` returning published, publishable profiles.
 */
export function publicSitters(state: DemoState, { excludeOwn = false } = {}): SitterProfile[] {
  const own = state.sitter;
  const ownListed = !excludeOwn && own && isPubliclyListed(state, own.profile) ? [own.profile] : [];
  /* A sitter this person blocked is not offered to them again (Nidz 1.7
     §24). Local to this device, like the block itself. An example sitter the
     demo admin suspended is not offered to anybody (ETHALA 1.2). */
  const blocked = new Set(state.blockedSitters);
  return [...DEMO_SITTERS.filter((s) => sitterDiscoverable(state, s.id)), ...ownListed].filter((s) => !blocked.has(s.id));
}

/**
 * Whether a profile may be shown to owners and asked for care: every example,
 * and the visitor's own only while published AND publishable. ONE rule for the
 * search, the public profile page, the request flow and the test tool — a
 * profile that lost an essential after publication (boarding without a home
 * description) must not be reachable by link either (LOT 05 review).
 */
export function isPubliclyListed(state: DemoState, sitter: SitterProfile): boolean {
  /* ETHALA 1.2: one rule for every sitter, example or own — approved, demo
     identity, visible (authorised, not hidden, not suspended), valid rates,
     its essentials and no critical change awaiting review
     (`eligibility.ts` → `admission.discoverable`). */
  return sitterDiscoverable(state, sitter.id);
}

/**
 * One profile by id, and whether it is the visitor's own. The visitor's own
 * profile resolves even unpublished, because their preview renders through
 * the same path; screens that serve the PUBLIC check `published` themselves.
 *
 * Server: `GET /sitters/:id` (public) and `GET /me/sitter-profile` (own).
 */
export function findSitter(
  state: DemoState,
  id: string | undefined,
): { sitter: SitterProfile | null; isOwnProfile: boolean } {
  const fixture = getDemoSitter(id);
  if (fixture) return { sitter: fixture, isOwnProfile: false };
  const own = state.sitter;
  if (id && own && own.profile.id === id) return { sitter: own.profile, isOwnProfile: true };
  return { sitter: null, isOwnProfile: false };
}

/**
 * The public name of the sitter a request points at. One implementation:
 * three hand-written copies had drifted on their fallback, and none checked
 * that an own profile was actually the sitter in question.
 */
export function sitterNameFor(state: DemoState, sitterId: string): string {
  const fixture = getDemoSitter(sitterId);
  if (fixture) return fixture.publicName;
  const own = state.sitter?.profile;
  if (own && own.id === sitterId && own.publicName) return own.publicName;
  return sitterId;
}

/* ------------------------------------------------------------- evidence */

/** Link accepted proposals to their posts without exposing a private care plan.
 * The kind prefix disambiguates a request and a post with the same local id. */
export function careIndex(state: DemoState) {
  const ownerId = localId(state.account);
  const accepted = new Map(state.proposals.filter((q) => q.status === "accepted").map((q) => [q.id, q]));
  const link = (care: CareRequest | CarePost, kind: "request" | "post", sitterId: string | null) => ({
    id: kind + "-" + care.id,
    ownerId,
    sitterId,
    animalId: "petId" in care ? care.petId : care.pet.id,
    careType: care.careType,
    animalName: care.pet.name,
    review:
      (kind === "post" || care.status === "accepted") && sitterId && sitterId !== state.sitter?.profile.id
        ? care.completion?.review
        : undefined,
  });
  return [
    ...state.requests.map((r) => link(r, "request", r.sitterId)),
    ...state.posts.map((p) => {
      const q = p.acceptedProposalId && accepted.get(p.acceptedProposalId);
      return link(p, "post", q && q.postId === p.id ? q.sitterId : null);
    }),
  ];
}

// One join per read, including reviews of sitters no longer listed in search.
// The public projection carries neither the reporter's identity nor their reason.
export function allReviews(state: DemoState): Review[] {
  const local: Review[] = careIndex(state).flatMap((care) => {
    const { review, sitterId } = care;
    if (!review || !sitterId) return [];
    return [
      {
        id: "local-" + care.id,
        sitterId,
        authorName: review.authorName,
        rating: review.rating,
        body: review.body,
        createdAt: review.createdAt.slice(0, 10),
        careType: care.careType,
        isDemoFixture: false,
        isLocal: true,
      },
    ];
  });
  const reporter = state.signedIn ? localId(state.account) : null;
  return [...DEMO_REVIEWS, ...local].map((review) => {
    const moderation = state.reviewModeration[review.id];
    return {
      ...review,
      commentHidden: commentHidden(moderation),
      reported: moderation?.reports.some((r) => r.reporterId === reporter) ?? false,
    };
  });
}

export function sitterReviews(state: DemoState, sitterId: string): Review[] {
  return reviewsFor(allReviews(state), sitterId);
}

export function reportedReviews(state: DemoState): Review[] {
  return allReviews(state).filter((r) => state.reviewModeration[r.id]?.reports.length);
}

/* --------------------------------------------------------- applications */

/** Every application the admin demo can see: the visitor's own (when one
    exists and has ever been submitted) and the fictional ones, with what the
    demo admin did to them on this device.
    Server: `GET /admin/applications` — administrators only. */
export function allApplications(state: DemoState): SitterApplication[] {
  const own = state.sitter?.application;
  const fixtures = DEMO_APPLICATIONS.map((a) => state.fixtureApplications[a.id] ?? a);
  return own && own.history.length > 0 ? [own, ...fixtures] : fixtures;
}

export function findApplication(state: DemoState, id: string | undefined): SitterApplication | null {
  return allApplications(state).find((a) => a.id === id) ?? null;
}

/** The live profile an application describes (admin demo). */
export function applicationProfile(state: DemoState, app: SitterApplication): SitterProfile | null {
  if (state.sitter && state.sitter.application.id === app.id) return state.sitter.profile;
  return demoApplicationProfile(app.sitterId);
}

/** The publication flags behind an application: the visitor's own, or an
    example sitter's (published by construction). */
export function publicationFlags(state: DemoState, app: SitterApplication): { published: boolean; hidden: boolean } {
  if (state.sitter && state.sitter.application.id === app.id) return state.sitter;
  return { published: Boolean(getDemoSitter(app.sitterId)), hidden: false };
}

export { applicationOf };

/** Care moments a sitter chose to publish. Today fixture examples only.
    Server: `GET /sitters/:id/portfolio` (public items only). */
export function sitterPortfolio(sitterId: string) {
  return publicItemsFor(DEMO_PORTFOLIO, sitterId);
}

/* ------------------------------------------------------------ requests */

/**
 * Requests this account SENT, as an owner. In a single browser every request
 * was sent from here, so today this is all of them.
 *
 * Server: `GET /me/requests?role=owner`.
 */
export function requestsSent(state: DemoState): CareRequest[] {
  return state.requests;
}

/**
 * Requests addressed to THIS account's sitter profile — never the ones sent
 * to example sitters, which nobody answers: offering Accept and Decline on
 * somebody else's behalf would be a fabricated role.
 *
 * Server: `GET /me/requests?role=sitter`.
 */
export function requestsReceived(state: DemoState): CareRequest[] {
  const myId = state.sitter?.profile.id;
  return myId ? state.requests.filter((r) => r.sitterId === myId) : [];
}

/** Server: `GET /requests/:id` — for its owner or its sitter only. */
export function findRequest(state: DemoState, id: string | null | undefined): CareRequest | null {
  return id ? (state.requests.find((r) => r.id === id) ?? null) : null;
}

/* -------------------------------------------------------- conversations */

/**
 * Server: `GET /conversations` — the caller's side only. The owner sees the
 * conversations they started; the sitter, only those addressed to their own
 * profile (an example sitter has nobody to read anything).
 */
export function conversationsOf(state: DemoState, side: ConversationSide): Conversation[] {
  return conversationsFor(state.conversations, side, state.sitter?.profile.id ?? null);
}

/** Server: `GET /conversations/:id` — for its owner or its sitter only. */
export function findConversation(state: DemoState, id: string | null | undefined): Conversation | null {
  return state.conversations.find((c) => c.id === id) ?? null;
}

/** The owner's existing conversation with a sitter, if any: one thread per
    pair, so "Poser une question" twice opens the same one. */
export function conversationWith(state: DemoState, sitterId: string): Conversation | null {
  return state.conversations.find((c) => c.sitterId === sitterId) ?? null;
}

/* ------------------------------------------------ published requests (1.7) */

/**
 * Every published request a sitter can see: the examples, and the ones the
 * visitor published from their owner space on this device.
 *
 * Server: `GET /posts?near=…` — open posts in the sitter's area, without any
 * owner contact detail.
 */
export function feedPosts(state: DemoState): CarePost[] {
  return [...state.posts, ...DEMO_POSTS];
}

/** The posts this account published, as an owner. Server: `GET /me/posts`. */
export function postsPublished(state: DemoState): CarePost[] {
  return state.posts;
}

/** Server: `GET /posts/:id`. */
export function findPost(state: DemoState, id: string | null | undefined): CarePost | null {
  if (!id) return null;
  return state.posts.find((p) => p.id === id) ?? DEMO_POSTS.find((p) => p.id === id) ?? null;
}

/** Proposals on the visitor's own posts — what the owner received.
    Server: `GET /me/posts/proposals`. */
export function proposalsReceived(state: DemoState): Proposal[] {
  const mine = new Set(state.posts.map((p) => p.id));
  return state.proposals.filter((p) => mine.has(p.postId));
}

/** Proposals the visitor's sitter profile sent. Simulated proposals are
    written on behalf of example sitters and are never « sent » by anybody
    here. Server: `GET /me/proposals`. */
export function proposalsSent(state: DemoState): Proposal[] {
  const myId = state.sitter?.profile.id;
  return myId ? state.proposals.filter((p) => p.sitterId === myId && !p.simulated) : [];
}
