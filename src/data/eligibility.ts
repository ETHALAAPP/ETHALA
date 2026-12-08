/* ---------------------------------------------------------------------------
   ELIGIBILITY OVER THE STORED STATE (ETHALA 1.2).

   The admission rules (`admission.ts`) are about one application. This
   module answers the same questions about a SITTER ID in the demo state —
   the visitor's own profile or an example sitter — so the search, the
   public profile, the request and proposal flows, the reducer's guards and
   the review rules all ask one place:

     sitterDiscoverable      may owners find this sitter at all?
     sitterAcceptsNewRequests may an owner send them a NEW request?
     sitterMaySendProposals  may this sitter propose on a published request?
     reviewEligibility       may the owner review this arrangement?

   Existing arrangements and their history are never affected by any of
   these: a suspended sitter's accepted care stays visible to both sides.
   ------------------------------------------------------------------------ */

import type { DemoState } from "@/state/demo/reducer";
import { discoverable, type SitterApplication } from "./admission";
import { canReview } from "./care-completion";
import { DEMO_APPLICATIONS } from "./demo-applications";
import { getDemoSitter } from "./demo-sitters";

/** The application behind a sitter id: the visitor's own, or an example
    sitter's (with what the demo admin did to it on this device). */
export function applicationOf(state: DemoState, sitterId: string): SitterApplication | null {
  const own = state.sitter;
  if (own && own.profile.id === sitterId) return own.application;
  const fixture = DEMO_APPLICATIONS.find((a) => a.sitterId === sitterId);
  return fixture ? (state.fixtureApplications[fixture.id] ?? fixture) : null;
}

export function sitterDiscoverable(state: DemoState, sitterId: string): boolean {
  const own = state.sitter;
  if (own && own.profile.id === sitterId) {
    return discoverable(own.application, own, own.profile);
  }
  const profile = getDemoSitter(sitterId);
  const app = applicationOf(state, sitterId);
  /* An example sitter is published by construction and never hidden. */
  return Boolean(profile && app && discoverable(app, { published: true, hidden: false }, profile));
}

export function sitterAcceptsNewRequests(state: DemoState, sitterId: string): boolean {
  return sitterDiscoverable(state, sitterId);
}

/** The visitor's own profile may propose only while discoverable; a
    simulated proposal from an example sitter only while that sitter is. */
export function sitterMaySendProposals(state: DemoState, sitterId: string): boolean {
  return sitterDiscoverable(state, sitterId);
}

export type ReviewBlock =
  | "notFound"
  | "notOwner"
  | "notAccepted"
  | "notConfirmed"
  | "alreadyReviewed"
  | "selfReview"
  | "fixture";

/**
 * Whether the OWNER on this device may review one arrangement: a direct
 * request they sent, or a request they published whose proposal they
 * accepted — accepted, ended, confirmed by them, not cancelled, not yet
 * reviewed, and not with their own sitter profile. Null when they may.
 */
export function reviewEligibility(state: DemoState, target: "request" | "post", id: string): ReviewBlock | null {
  const ownSitterId = state.sitter?.profile.id ?? null;
  if (!state.account) return "notOwner";
  if (target === "request") {
    const request = state.requests.find((r) => r.id === id);
    if (!request) return "notFound";
    if (request.sitterId === ownSitterId) return "selfReview";
    if (request.status !== "accepted") return "notAccepted";
    if (!request.completion) return "notConfirmed";
    if (!canReview(request)) return "alreadyReviewed";
    return null;
  }
  const post = state.posts.find((p) => p.id === id);
  if (!post) return "notFound";
  if (post.isDemoFixture) return "fixture";
  const accepted = state.proposals.find(
    (p) => p.id === post.acceptedProposalId && p.postId === post.id && p.status === "accepted",
  );
  if (post.status !== "accepted" || !accepted) return "notAccepted";
  if (accepted.sitterId === ownSitterId) return "selfReview";
  if (!post.completion) return "notConfirmed";
  if (!canReview(post)) return "alreadyReviewed";
  return null;
}
