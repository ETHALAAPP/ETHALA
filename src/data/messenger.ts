/* ---------------------------------------------------------------------------
   MESSENGER 2.0 — what a conversation can be about.

   A conversation is between one owner and one sitter. The requests those two
   REALLY share are:

     - a direct request the owner addressed to that sitter;
     - a published request of the owner on which that sitter made a proposal.

   Only these may be associated with the conversation or shared into it, and
   only by a person's choice: nothing here picks one on its own, even when
   there is a single candidate (an association made by the app could be
   wrong, and a wrong one would put the wrong animal at the top of a thread).

   The link between a conversation and a request is the pair the two carry —
   the sitter's id and the owner's public name — exactly what a server would
   join on through real account ids (`GET /conversations/:id/care`).
   ------------------------------------------------------------------------ */

import type { DemoState } from "@/state/demo/reducer";
import type { CareRef, Conversation } from "./conversations";
import type { CarePost, Proposal } from "./publications";
import { findPost } from "./repository";
import type { CareRequest } from "./types";

export type SharedCare =
  | { ref: CareRef; kind: "request"; request: CareRequest; createdAt: string }
  | { ref: CareRef; kind: "post"; post: CarePost; proposal: Proposal; createdAt: string };

/** Every request the two parties of a conversation share, newest first. */
export function sharedCare(state: DemoState, conversation: Pick<Conversation, "sitterId" | "ownerName">): SharedCare[] {
  const items: SharedCare[] = [];
  for (const request of state.requests) {
    if (request.sitterId === conversation.sitterId && request.ownerName === conversation.ownerName) {
      items.push({ ref: { kind: "request", id: request.id }, kind: "request", request, createdAt: request.createdAt });
    }
  }
  const seenPosts = new Set<string>();
  for (const proposal of state.proposals) {
    if (proposal.sitterId !== conversation.sitterId || seenPosts.has(proposal.postId)) continue;
    const post = findPost(state, proposal.postId);
    if (!post || post.ownerName !== conversation.ownerName) continue;
    seenPosts.add(post.id);
    /* The standing proposal of that sitter on that post: the latest one. */
    const latest = state.proposals
      .filter((p) => p.postId === post.id && p.sitterId === conversation.sitterId)
      .reduce((a, b) => (a.createdAt >= b.createdAt ? a : b));
    items.push({ ref: { kind: "post", id: post.id }, kind: "post", post, proposal: latest, createdAt: latest.createdAt });
  }
  return items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export const sameRef = (a: CareRef | null | undefined, b: CareRef | null | undefined) =>
  Boolean(a && b && a.kind === b.kind && a.id === b.id);

/** The conversation's associated care, if it is still one the two share —
    a reference to something gone or no longer shared reads as none. */
export function associatedCare(state: DemoState, conversation: Conversation): SharedCare | null {
  if (!conversation.care) return null;
  return sharedCare(state, conversation).find((item) => sameRef(item.ref, conversation.care)) ?? null;
}

/** What a request shared into a message points at, if it is still shared. */
export function resolveShare(state: DemoState, conversation: Conversation, ref: CareRef): SharedCare | null {
  return sharedCare(state, conversation).find((item) => sameRef(item.ref, ref)) ?? null;
}
