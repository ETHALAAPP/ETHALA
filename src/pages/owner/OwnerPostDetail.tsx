import AskAgain from "@/components/request/AskAgain";
import { BubbleLeft } from "@/components/icons/symbols";
import { DetailBack, DetailFrame, RequestSheet, SHEET_SECTION, type EmbeddedDetail } from "@/components/requests/RequestDetail";
import { RelationHero } from "@/components/requests/RelationCard";
import { postCounterpart, usePetCaption, useSitterPlace } from "@/components/requests/relation-items";
import Disclosure from "@/components/shared/Disclosure";
import { useRef, useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronDown, CircleCheck, FlaskConical, UserRound } from "lucide-react";

import { CompatLine } from "@/components/posts/post-ui";
import { postStatusKey, proposalStatusKey, useNeedsText } from "@/components/posts/post-status";
import { CareFacts, CareReview, CareTimeline } from "@/components/request/tracking";
import ConfirmAction from "@/components/shared/ConfirmAction";
import { ENDING_ACTION } from "@/components/shared/link-styles";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import StatusBadge from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { placeName } from "@/data/algeria";
import { canCancelArrangement, canConfirmCompletion, careEnded, trackingOf } from "@/data/care-completion";
import { compatibility } from "@/data/compatibility";
import { petRef } from "@/data/criteria";
import { careConfirmable } from "@/data/pets";
import SheetCompletion from "@/components/health/SheetCompletion";
import { ProofShareControl } from "@/components/health/ProofShare";
import { requiresProof } from "@/data/care-access";
import { WELCOME_PATH, hasSession, postPath, requestsPath } from "@/data/navigation";
import { offeredServices, overlapsDeclaredUnavailable, rateFor } from "@/data/offer";
import {
  acceptsProposals,
  canEditPost,
  proposalAwaitsOwner,
  proposalsFor,
  standingProposal,
  type CarePost,
  type Proposal,
} from "@/data/publications";
import { findPost, findSitter, publicSitters, sitterNameFor } from "@/data/repository";
import { reviewEligibility } from "@/data/eligibility";
import { CARE_UNIT_KEY } from "@/data/types";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, formatRelativeTime, toISODate, today } from "@/utils/dates";
import { formatDZD, initialsOf, isolate } from "@/utils/format";

/**
 * One of the owner's PUBLISHED requests, as a tracking space (ETHALA 1.0
 * §5.3; Nidz 1.7 §14.1 for the rules).
 *
 *   - Before an acceptance, the proposals come first, laid out to compare:
 *     the same facts in the same place on every card, the rate range above.
 *     Accepting ONE (confirmed first) closes the post and marks the others
 *     « non retenue » in the same write — an agreement to arrange care, not
 *     a booking or a payment.
 *   - After it, the chosen sitter's card, the timeline and the owner's
 *     confirmation and review lead; the other proposals fold away.
 *   - Withdrawing and cancelling are red secondary actions, confirmed.
 *
 * TEST TOOL, SEPARATED. On one device nobody else can propose. « Simuler une
 * proposition » writes one on behalf of an EXAMPLE sitter whose declarations
 * fit, in a labelled demonstration box; every simulated proposal says so.
 */
export default function OwnerPostDetail({ embedded }: { embedded?: EmbeddedDetail } = {}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { id: routeId } = useParams();
  const id = embedded?.id ?? routeId;
  const [params] = useSearchParams();
  const { state } = useDemo();
  const post = findPost(state, id);
  const needs = useNeedsText(post);
  const petCaption = usePetCaption(post?.pet);
  const acceptedSitter = post?.acceptedProposalId ? state.proposals.find((p) => p.id === post.acceptedProposalId)?.sitterId : null;
  const sitterPlace = useSitterPlace(acceptedSitter);
  const [showOthers, setShowOthers] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  /* Every decision here is saved like a form (A-02) and checked against
     what another tab may have done to this post meanwhile. */
  const action = useAction((s) => {
    const p = s.posts.find((x) => x.id === id);
    return [
      p?.status ?? null,
      p?.careType ?? null,
      p?.dates ?? null,
      p?.completion?.confirmedAt ?? null,
      p?.completion?.review?.createdAt ?? null,
      s.proposals.filter((x) => x.postId === id).map((x) => [x.id, x.status, x.sharedProofId ?? null]),
    ];
  });

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!post || post.isDemoFixture) return embedded ? <DetailBack embedded={embedded} fallback={requestsPath("owner", "sent")} /> : <Navigate to={requestsPath("owner", "sent")} replace />;

  const todayISO = toISODate(today());
  const proposals = proposalsFor(state.proposals, post.id);
  const pending = proposals.filter((p) => p.status === "pending");
  const accepted = proposals.find((p) => p.id === post.acceptedProposalId) ?? null;
  const others = proposals.filter((p) => p.status !== "pending" && p.id !== accepted?.id);
  const editable = canEditPost(post, todayISO);
  const open = acceptsProposals(post, todayISO);
  const arranged = (post.status === "accepted" || post.status === "cancelled") && accepted !== null;
  const area = placeName({ wilayaCode: post.wilayaCode, communeCode: post.communeCode }, locale);
  const sitterName = accepted ? sitterNameFor(state, accepted.sitterId) : "";
  const name = isolate(sitterName);
  const counterpart = postCounterpart(state, post);
  const heroOther = counterpart.type === "person" ? { ...counterpart, role: t("tracking.sitterChosen") } : counterpart;

  const tracking = trackingOf(
    {
      status: post.status,
      dates: post.dates,
      createdAt: post.createdAt,
      acceptedAt: post.status === "accepted" ? (accepted?.respondedAt ?? null) : null,
      endedAt: post.status === "withdrawn" || post.status === "cancelled" ? post.updatedAt : null,
      cancelledBy: accepted?.cancelledBy,
      completion: post.completion,
    },
    todayISO,
  );

  /* An example sitter who could plausibly propose: accepts this animal, offers
     the service, has not declared these dates unavailable, has not proposed. */
  const simulatable = publicSitters(state, { excludeOwn: true }).find(
    (s) =>
      s.isDemoFixture &&
      compatibility(s, petRef(post.pet), post.careType).level !== "incompatible" &&
      offeredServices(s).includes(post.careType) &&
      !overlapsDeclaredUnavailable(s, post.dates) &&
      !standingProposal(state.proposals, post.id, s.id) &&
      !proposals.some((p) => p.sitterId === s.id),
  );

  const simulate = () => {
    if (!simulatable) return;
    const rate = rateFor(simulatable, [post.careType]);
    action.run({
      type: "addProposal",
      proposal: {
        id: `proposal-sim-${Date.now().toString(36)}`,
        postId: post.id,
        sitterId: simulatable.id,
        createdAt: new Date().toISOString(),
        message: "",
        displayedRate: rate ? { amount: rate.amount, careType: rate.careType } : null,
        status: "pending",
        respondedAt: null,
        simulated: true,
      },
    });
  };

  /* Only through the proposal it accepted — the reducer refuses otherwise. */
  const confirmable = accepted !== null && accepted.status === "accepted" && canConfirmCompletion(post, todayISO);
  const doneHint = post.completion ? (
    t("tracking.hint.doneDeclared")
  ) : post.status === "accepted" ? (
    confirmable ? (
      <>
        <p>{t("tracking.hint.confirmNow")}</p>
        <ConfirmAction
          className="mt-3"
          variant="default"
          trigger={t("tracking.confirm.action")}
          title={t("tracking.confirm.title")}
          body={t("tracking.confirm.body", { name, pet: isolate(post.pet.name) })}
          confirm={t("tracking.confirm.confirm")}
          onConfirm={() => action.run({ type: "confirmCareDone", target: "post", id: post.id, at: new Date().toISOString() })}
          focusAfter={() => reviewHeading.current}
        />
      </>
    ) : (
      !careEnded(post.dates, todayISO) && t("tracking.hint.confirmFrom", { date: formatDate(post.dates.end, locale) })
    )
  ) : null;

  /* The rates side by side, when two or more proposals for the same unit
     can be compared — the one number an owner weighs first. */
  const rates = pending.flatMap((p) => (p.displayedRate && p.displayedRate.careType === post.careType ? [p.displayedRate.amount] : []));
  const rateRange =
    rates.length >= 2
      ? t("ownerPost.rateRange", {
          min: formatDZD(Math.min(...rates), locale),
          max: formatDZD(Math.max(...rates), locale),
          unit: t(CARE_UNIT_KEY[post.careType]),
        })
      : null;

  /* Accepting a proposal confirms the care: the animal's vaccination and its
     care details are complete first. A removed sheet cannot be completed. */
  const pet = state.pets.find((p) => p.id === post.petId) ?? null;
  const acceptable = careConfirmable(state.pets, post.petId);
  const proposalCards = (list: Proposal[]) => (
    <ul role="list" className="mt-4 divide-y divide-border">
      {list.map((proposal) => (
        <ProposalCard
          key={proposal.id}
          proposal={proposal}
          post={post}
          canDecide={proposalAwaitsOwner(proposal, post, todayISO)}
          canAccept={acceptable}
          onDecide={(status) => action.run({ type: "respondToProposal", id: proposal.id, status })}
          onShareProof={(documentId) => action.run({ type: "shareProof", target: "proposal", id: proposal.id, documentId })}
        />
      ))}
    </ul>
  );

  const facts = (
    <CareFacts pet={post.pet} careType={post.careType} dates={post.dates} area={area} needs={needs.text}>
      {editable && (
        <Button asChild variant="outline" className="mt-5">
          <Link to={`${postPath("owner", post.id)}/edit`}>{t("ownerPost.edit")}</Link>
        </Button>
      )}
    </CareFacts>
  );

  return (
    <DetailFrame embedded={embedded}>
      <Helmet>
        <title>
          {t("common.appName")} — {t("ownerPost.title", { name: post.pet.name })}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="booking-layout">
        <DetailBack embedded={embedded} fallback={requestsPath("owner", "sent")} />
        <RequestSheet id={post.id}>
        {params.get("published") === "1" && post.status === "open" && (
          <div role="status" className="mb-5 flex items-start gap-3 rounded-2xl bg-secondary p-4">
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">{t("ownerPost.publishedTitle")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("ownerPost.publishedBody")}</p>
            </div>
          </div>
        )}

        <div className="mt-2 pb-7 md:pb-8">
          <RelationHero
            status={postStatusKey(post, state.proposals)}
            kind="post"
            pet={{ name: post.pet.name, species: post.pet.species, id: post.petId }}
            petCaption={petCaption}
            other={heroOther}
            place={arranged ? sitterPlace : null}
            rate={arranged && accepted ? accepted.displayedRate : null}
            rateNote
            sitterId={arranged && accepted ? (findSitter(state, accepted.sitterId).sitter?.id ?? null) : null}
          >
            {arranged && accepted?.simulated && <SimulatedTag className="mx-auto" />}
            {post.completion && accepted && <AskAgain sitterId={accepted.sitterId} petId={post.petId} careType={post.careType} />}
          </RelationHero>
        </div>

        {arranged && accepted ? (
          <>
            {post.completion && (
              <div className={SHEET_SECTION}>
                <CareReview
                  draftScope={`review-post-${post.id}`}
                  headingRef={reviewHeading}
                  sitterName={sitterName}
                  review={post.completion.review}
                  blocked={reviewEligibility(state, "post", post.id)}
                  onSubmit={(rating, body) =>
                    action.run({
                      type: "addCareReview",
                      target: "post",
                      id: post.id,
                      review: { rating, body, createdAt: new Date().toISOString() },
                    })
                  }
                />
              </div>
            )}
            {facts}
            {others.length > 0 && (
              <div className={SHEET_SECTION}>
                <button
                  type="button"
                  aria-expanded={showOthers}
                  aria-controls="post-other-proposals"
                  onClick={() => setShowOthers((v) => !v)}
                  className="-ms-3 inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-foreground transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  {t("ownerPost.otherProposals", { count: others.length })}
                  <ChevronDown className={cn("size-4 transition-transform duration-300 ease-move motion-reduce:transition-none", showOthers && "rotate-180")} aria-hidden="true" />
                </button>
                <Disclosure id="post-other-proposals" open={showOthers}>
                  {proposalCards(others)}
                </Disclosure>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Before an acceptance the proposals lead: they are what the
                owner came back for. */}
            <section aria-labelledby="post-proposals" className={SHEET_SECTION}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="post-proposals" className="text-title font-semibold text-foreground">
                  {t("ownerPost.proposalsTitle", { count: proposals.length })}
                </h2>
                {rateRange && <p className="text-sm text-muted-foreground">{rateRange}</p>}
              </div>
              {pending.length > 0 && !acceptable && (pet
                ? <SheetCompletion key={pet.id} pet={pet} stage="confirm" className="mt-4 bg-secondary/60" />
                : <p className="mt-3 text-sm text-foreground">{t("sheet.removed", { name: isolate(post.pet.name) })}</p>)}
              {proposals.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">{open ? t("ownerPost.noProposalsYet") : t("ownerPost.noProposals")}</p>
              ) : (
                proposalCards([...pending, ...others])
              )}
            </section>
            {facts}
            {/* The demonstration tool comes last: it is not part of the
                request, and must not sit between the proposals and their
                follow-up. */}
            {open && (
              <section aria-labelledby="post-sim" className="mt-2 rounded-2xl border border-dashed border-input p-4">
                <h2 id="post-sim" className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <FlaskConical className="size-4" aria-hidden="true" />
                  {t("ownerPost.simTitle")}
                </h2>
                <Button type="button" variant="surface" className="mt-3" disabled={!simulatable} onClick={simulate}>
                  {t("ownerPost.simAction")}
                </Button>
                {!simulatable && <p className="mt-2 text-sm text-muted-foreground">{t("ownerPost.simNone")}</p>}
              </section>
            )}
          </>
        )}

        </RequestSheet>
        <CareTimeline
      steps={tracking.steps}
      ending={tracking.ending}
      kind="post"
      focus={confirmable ? "done" : null}
      hints={{
        accepted:
          post.status === "open"
            ? pending.length > 0
              ? t("tracking.hint.proposals", { count: pending.length })
              : t("ownerPost.noProposalsYet")
            : post.status === "accepted"
              ? t("tracking.hint.agreement")
              : null,
        organising: post.status === "accepted" && !post.completion ? t("tracking.hint.organising", { name }) : null,
        done: doneHint,
      }}
      endingBody={
        tracking.ending &&
        (tracking.ending.key === "cancelled"
          ? accepted?.cancelledBy === "sitter"
            ? t("tracking.endingBody.cancelledBySitter", { name })
            : t("tracking.endingBody.cancelledByYou")
          : t(`tracking.endingBody.${tracking.ending.key}Post`))
      }
    >
        <SaveFeedback className="mt-6" save={action.save} onRetry={action.retry} />
        {/* Withdraw while it can still be answered; cancel before the care
            begins — the reducer applies the same two rules. A past request
            has expired: there is nothing left to end. */}
        {(open || canCancelArrangement(post, todayISO)) && (
          <div className="mt-8 border-t border-border/70 pt-6">
            {open ? (
              <ConfirmAction
                variant="ghost"
                destructive
                className={ENDING_ACTION}
                trigger={t("ownerPost.withdraw")}
                title={t("ownerPost.withdrawTitle")}
                body={t("ownerPost.withdrawBody", { count: pending.length })}
                confirm={t("ownerPost.withdrawConfirm")}
                onConfirm={() => action.run({ type: "withdrawPost", id: post.id })}
              />
            ) : (
              <ConfirmAction
                variant="ghost"
                destructive
                className={ENDING_ACTION}
                trigger={t("arrangement.cancel")}
                title={t("arrangement.cancelTitle")}
                body={t("arrangement.cancelBody")}
                confirm={t("arrangement.cancelConfirm")}
                onConfirm={() => action.run({ type: "cancelPostArrangement", postId: post.id, by: "owner" })}
              />
            )}
          </div>
        )}
        </CareTimeline>
      </div>
    </DetailFrame>
  );
}

function SimulatedTag({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p className={cn("inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-caption font-semibold text-foreground", className)}>
      <FlaskConical className="size-3.5" aria-hidden="true" />
      {t("proposals.simulated")}
    </p>
  );
}

/* A top-level component: defined inside the screen, every render made it a
   NEW component type, remounting each card — focus fell to the page after
   Accept or Decline. The same facts sit in the same place on every card, so
   two proposals compare at a glance: who, where, the rate, the fit. */
function ProposalCard({
  proposal,
  post,
  canDecide,
  canAccept,
  onDecide,
  onShareProof,
}: {
  proposal: Proposal;
  post: CarePost;
  canDecide: boolean;
  /** The animal's sheet is complete (`careConfirmable`). */
  canAccept: boolean;
  onDecide: (status: "accepted" | "declined") => void;
  onShareProof: (documentId: string | null) => void;
}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { state } = useDemo();
  const sitter = publicSitters(state).find((s) => s.id === proposal.sitterId) ?? null;
  const name = sitterNameFor(state, proposal.sitterId);
  const compat = sitter ? compatibility(sitter, petRef(post.pet), post.careType) : null;
  const place = sitter ? placeName(sitter, locale) : null;
  const status = proposalStatusKey(proposal, post);
  const meta: ReactNode[] = [place && <bdi key="p">{place}</bdi>, formatRelativeTime(proposal.createdAt, locale)].filter(Boolean);
  return (
    <li className="py-6 first:pt-2 last:pb-0">
      <div className="flex items-center gap-3">
        {sitter?.photoUrl ? (
          <img src={sitter.photoUrl} alt="" className="size-portrait-row shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex size-portrait-row shrink-0 items-center justify-center rounded-full bg-primary-soft text-title font-semibold text-primary">
            {initialsOf(name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="break-words font-semibold text-foreground">
            <bdi>{name}</bdi>
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {meta.map((part, i) => (
              <span key={i}>
                {i > 0 && <span aria-hidden="true"> · </span>}
                {part}
              </span>
            ))}
          </p>
        </div>
        {proposal.displayedRate && (
          <p className="shrink-0 text-end">
            <span className="block whitespace-nowrap font-semibold tabular-nums text-foreground">
              {formatDZD(proposal.displayedRate.amount, locale)}
            </span>
            <span className="block text-caption text-muted-foreground">{t(CARE_UNIT_KEY[proposal.displayedRate.careType])}</span>
          </p>
        )}
      </div>
      {(status !== "pending" || proposal.simulated) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {status !== "pending" && <StatusBadge status={status} />}
          {proposal.simulated && <SimulatedTag />}
        </div>
      )}
      {compat && <CompatLine compat={compat} perspective="owner" className="mt-3" />}
      {proposal.message && (
        <p dir="auto" className="mt-3 whitespace-pre-line rounded-2xl bg-secondary/70 p-3 text-ui leading-relaxed text-foreground">
          {proposal.message}
        </p>
      )}
      {canDecide && requiresProof(sitter) && (
        <ProofShareControl
          heading="h3"
          className="mt-3"
          pet={state.pets.find((p) => p.id === post.petId) ?? null}
          sitterName={name}
          sharedId={proposal.sharedProofId}
          onShare={onShareProof}
        />
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {canDecide && (
          <>
            <ConfirmAction
              variant="default"
              disabled={!canAccept}
              trigger={t("ownerPost.accept")}
              title={t("ownerPost.acceptTitle", { name })}
              body={t("ownerPost.acceptBody")}
              confirm={t("ownerPost.acceptConfirm")}
              onConfirm={() => onDecide("accepted")}
            />
            <Button type="button" variant="outline" className="text-destructive" onClick={() => onDecide("declined")}>
              {t("ownerPost.decline")}
            </Button>
          </>
        )}
        {sitter && (
          <span className={cn("flex gap-1", canDecide && "ms-auto")}>
            <Button asChild variant="ghost" size="icon" aria-label={t("ownerPost.viewProfileOf", { name })}>
              <Link to={`/sitters/${encodeURIComponent(sitter.id)}`}>
                <UserRound aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label={t("ownerPost.writeTo", { name })}>
              <Link to={`/messages/to/${encodeURIComponent(sitter.id)}`}>
                <BubbleLeft aria-hidden="true" />
              </Link>
            </Button>
          </span>
        )}
      </div>
    </li>
  );
}
