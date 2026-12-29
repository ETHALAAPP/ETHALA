import { serviceLabel } from "@/data/rates";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FlaskConical } from "lucide-react";

import { QuestionmarkBubble } from "@/components/icons/symbols";
import { postStatusKey, proposalStatusKey, requestStatusKey } from "@/components/posts/post-status";
import { categoryText } from "@/components/request/pet-facts";
import { placeName } from "@/data/algeria";
import { awaitingReplyFrom } from "@/data/clarification";
import { kindLabel } from "@/data/pets";
import { proposalAwaitsOwner, type CarePost, type Proposal } from "@/data/publications";
import { findSitter, sitterNameFor } from "@/data/repository";
import { CARE_UNIT_KEY, type CareRequest, type SharedPet } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import type { DemoState } from "@/state/demo/reducer";
import { toISODate, today } from "@/utils/dates";
import { formatDZD } from "@/utils/format";
import { RelationCard, type Counterpart, type Person } from "./RelationCard";

/* The cards of Demandes, one per kind of record, each built from what is
   stored: the request's own animal copy, the sitter's public identity, the
   owner's public name. */

export function sitterPerson(state: DemoState, sitterId: string): Person {
  const { sitter } = findSitter(state, sitterId);
  return { id: sitterId, name: sitterNameFor(state, sitterId), photoUrl: sitter?.photoUrl ?? null };
}

/** The sitter's area as their card says it (a wilaya alone says so). */
export function useSitterPlace(sitterId: string | null | undefined): string | null {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const { sitter } = findSitter(state, sitterId ?? undefined);
  const place = sitter ? placeName(sitter, lng) : null;
  return sitter && place ? (sitter.communeCode ? place : t("location.wilayaOnly", { name: place })) : null;
}

/** « Chien · Berger allemand » — the animal's category and breed. */
export function usePetCaption(pet: SharedPet | undefined): string {
  const { t } = useTranslation();
  const lng = useAppLocale();
  /* Nothing to describe at an address whose item is not here. */
  return pet ? [categoryText(pet, t), kindLabel(pet, lng)].filter(Boolean).join(" · ") : "";
}

/** The words a search reads on a card. */
export function useSearchWords() {
  const { t } = useTranslation();
  const { state } = useDemo();
  return {
    request: (r: CareRequest, side: "owner" | "sitter") => [r.pet.name, side === "owner" ? sitterNameFor(state, r.sitterId) : r.ownerName, t(serviceLabel(r.careType, state.activeWorkspace))],
    post: (p: CarePost, people: string[] = []) => [p.pet.name, ...people, t(serviceLabel(p.careType, state.activeWorkspace))],
    proposal: (p: Proposal, post: CarePost | null, side: "owner" | "sitter") => [
      post?.pet.name,
      side === "owner" ? sitterNameFor(state, p.sitterId) : post?.ownerName,
      post ? t(serviceLabel(post.careType, state.activeWorkspace)) : null,
    ],
  };
}

export function DirectCard({ request, to, side, removal }: { request: CareRequest; to: string; side: "owner" | "sitter"; removal?: ReactNode }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const other: Counterpart =
    side === "owner"
      ? { type: "person", role: t("requestsHub.card.sitter"), ...sitterPerson(state, request.sitterId) }
      : { type: "person", role: t("requestsHub.card.owner"), name: request.ownerName };
  const questionForMe = request.status === "pending" && awaitingReplyFrom(request) === side;
  return (
    <RelationCard
      card={`request-${request.id}`}
      to={to}
      status={requestStatusKey(request, side)}
      kind="direct"
      pet={{ name: request.pet.name, species: request.pet.species, id: request.pet.id }}
      other={other}
      careType={request.careType}
      dates={request.dates}
      removal={removal}
      note={
        questionForMe && (
          <span className="inline-flex items-center gap-1.5">
            <QuestionmarkBubble className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {t("clarify.questionForYouShort")}
          </span>
        )
      }
    />
  );
}

/** The owner's published request: nobody yet, the sitters who proposed, or
    the one chosen — never an invented person. */
export function postCounterpart(state: DemoState, post: CarePost): Counterpart {
  const accepted = post.acceptedProposalId ? state.proposals.find((p) => p.id === post.acceptedProposalId) : null;
  if ((post.status === "accepted" || post.status === "cancelled") && accepted) {
    return { type: "person", role: "", ...sitterPerson(state, accepted.sitterId) };
  }
  const waiting = state.proposals.filter((p) => p.postId === post.id && proposalAwaitsOwner(p, post, toISODate(today())));
  if (waiting.length > 0) return { type: "crowd", people: waiting.map((p) => sitterPerson(state, p.sitterId)), count: waiting.length };
  return { type: "search" };
}

export function PostCard({ post, to, removal }: { post: CarePost; to: string; removal?: ReactNode }) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const other = postCounterpart(state, post);
  return (
    <RelationCard
      card={`post-${post.id}`}
      to={to}
      status={postStatusKey(post, state.proposals)}
      kind="post"
      pet={{ name: post.pet.name, species: post.pet.species, id: post.petId }}
      other={other.type === "person" ? { ...other, role: t("requestsHub.card.chosen") } : other}
      careType={post.careType}
      dates={post.dates}
      removal={removal}
    />
  );
}

export function ProposalItem({
  proposal,
  post,
  to,
  side,
  removal,
}: {
  proposal: Proposal;
  post: CarePost | null;
  to: string;
  side: "owner" | "sitter";
  removal?: ReactNode;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  if (!post) return null;
  const other: Counterpart =
    side === "owner"
      ? { type: "person", role: t("requestsHub.card.sitter"), ...sitterPerson(state, proposal.sitterId) }
      : { type: "person", role: t("requestsHub.card.owner"), name: post.ownerName };
  const rate = proposal.displayedRate;
  return (
    <RelationCard
      card={`proposal-${proposal.id}`}
      to={to}
      status={proposalStatusKey(proposal, post, side)}
      kind="proposal"
      pet={{ name: post.pet.name, species: post.pet.species, id: post.petId }}
      other={other}
      careType={post.careType}
      dates={post.dates}
      removal={removal}
      note={
        (rate || proposal.simulated) && (
          <>
            {rate && (
              <span className="tabular-nums">
                {formatDZD(rate.amount, lng)} / {t(CARE_UNIT_KEY[rate.careType])}
              </span>
            )}
            {proposal.simulated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-caption text-foreground">
                <FlaskConical className="size-3.5" aria-hidden="true" />
                {t("proposals.simulated")}
              </span>
            )}
          </>
        )
      }
    />
  );
}
