import { DetailBack, DetailFrame, RequestSheet, SHEET_SECTION, type EmbeddedDetail } from "@/components/requests/RequestDetail";
import { RelationHero } from "@/components/requests/RelationCard";
import { sitterPerson, usePetCaption, useSitterPlace } from "@/components/requests/relation-items";
import { useEffect, useRef, useState } from "react";
import SheetCompletion from "@/components/health/SheetCompletion";
import { ProofShareControl } from "@/components/health/ProofShare";
import { requiresProof } from "@/data/care-access";
import { careConfirmable } from "@/data/pets";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router-dom";

import { requestStatusKey, useNeedsText } from "@/components/posts/post-status";
import AskAgain from "@/components/request/AskAgain";
import ClarificationThread from "@/components/request/ClarificationThread";
import { CareFacts, CareReview, CareTimeline } from "@/components/request/tracking";
import ConfirmAction from "@/components/shared/ConfirmAction";
import EmptyState from "@/components/shared/EmptyState";
import { ENDING_ACTION } from "@/components/shared/link-styles";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { communeWithWilaya } from "@/data/algeria";
import { canCancelArrangement, canConfirmCompletion, careEnded, trackingOf } from "@/data/care-completion";
import { awaitingReplyFrom, canClarify, threadOf } from "@/data/clarification";
import { requestAwaitsSitter } from "@/data/publications";
import { findRequest, findSitter, sitterNameFor } from "@/data/repository";
import { reviewEligibility } from "@/data/eligibility";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate, today } from "@/utils/dates";
import { isolate } from "@/utils/format";

/**
 * One DIRECT request, as a tracking space (ETHALA 1.0 §5.3): the animal and
 * its one status, the sitter it is with, the timeline, then what was asked.
 *
 * An accepted request is a sitter saying yes — not a reservation and not a
 * payment; the accepted step says so. « Garde effectuée » is reached only
 * when the owner confirms it, after the last day, and only then may they
 * leave a review, kept in this browser and labelled a simulation.
 */
export default function OwnerRequestDetail({ embedded }: { embedded?: EmbeddedDetail } = {}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { id: routeId } = useParams();
  const id = embedded?.id ?? routeId;
  const [searchParams] = useSearchParams();
  const { state } = useDemo();
  /* Every decision here is saved like a form (A-02), checked against what
     the sitter's side may have recorded meanwhile. */
  const action = useAction((s) => {
    const r = s.requests.find((x) => x.id === id);
    return r ? [r.status, r.completion?.confirmedAt ?? null, r.completion?.review?.createdAt ?? null, r.sharedProofId ?? null] : null;
  });
  const [asking, setAsking] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const askRef = useRef<HTMLButtonElement>(null);
  const restoreAsk = useRef(false);
  useEffect(() => {
    if (!asking && restoreAsk.current) {
      restoreAsk.current = false;
      askRef.current?.focus();
    }
  }, [asking]);

  const request = findRequest(state, id);
  const needs = useNeedsText(request ? { pet: request.pet } : null);
  const petCaption = usePetCaption(request?.pet);
  const sitterPlace = useSitterPlace(request?.sitterId);
  /* A question from the sitter, waiting for the owner (Audit 1.3 LOT 07). */
  const questionForYou = request ? awaitingReplyFrom(request) === "owner" : false;
  /* Only a request to the visitor's OWN sitter profile can be answered on
     this device: an example sitter has no inbox (LOT 07 review). */
  const sitterCanRead = Boolean(request && state.sitter && request.sitterId === state.sitter.profile.id);
  const sitterName = request ? sitterNameFor(state, request.sitterId) : "";
  /* The owner tried to send a request identical to one already waiting. */
  const again = searchParams.get("again") === "1";

  if (!request) {
    return (
      <DetailFrame embedded={embedded}>
        <Helmet>
          <title>
            {t("common.appName")} — {t("ownerRequests.notFoundTitle")}
          </title>
        </Helmet>
        <div className="mx-auto max-w-[720px]">
          <DetailBack embedded={embedded} fallback="/owner/requests" label={t("common.backToRequests")} />
          <EmptyState page headingLevel="h1" title={t("ownerRequests.notFoundTitle")} body={t("ownerRequests.notFoundBody")} />
        </div>
      </DetailFrame>
    );
  }

  const todayISO = toISODate(today());
  const tracking = trackingOf(
    {
      status: request.status,
      dates: request.dates,
      createdAt: request.createdAt,
      acceptedAt: request.status === "accepted" ? request.respondedAt : null,
      endedAt: request.status === "accepted" ? null : request.respondedAt,
      cancelledBy: request.cancelledBy,
      completion: request.completion,
    },
    todayISO,
  );
  const name = isolate(sitterName);
  const confirmable = canConfirmCompletion(request, todayISO);
  const awaiting = requestAwaitsSitter(request, todayISO);
  const ownPet = state.pets.find((p) => p.id === request.pet.id) ?? null;

  const doneHint = request.completion ? (
    t("tracking.hint.doneDeclared")
  ) : request.status === "accepted" ? (
    confirmable ? (
      <>
        <p>{t("tracking.hint.confirmNow")}</p>
        <ConfirmAction
          className="mt-3"
          variant="default"
          trigger={t("tracking.confirm.action")}
          title={t("tracking.confirm.title")}
          body={t("tracking.confirm.body", { name, pet: isolate(request.pet.name) })}
          confirm={t("tracking.confirm.confirm")}
          onConfirm={() => action.run({ type: "confirmCareDone", target: "request", id: request.id, at: new Date().toISOString() })}
          focusAfter={() => reviewHeading.current}
        />
      </>
    ) : (
      !careEnded(request.dates, todayISO) && t("tracking.hint.confirmFrom", { date: formatDate(request.dates.end, lng) })
    )
  ) : null;

  return (
    <DetailFrame embedded={embedded}>
      <Helmet>
        <title>
          {t("common.appName")} — {request.pet.name}
        </title>
      </Helmet>

      <div className="booking-layout">
        <DetailBack embedded={embedded} fallback="/owner/requests" label={t("common.backToRequests")} />
        <RequestSheet id={request.id}>
        {again && (
          <p role="status" className="mb-4 text-sm font-medium text-foreground">
            {t("ownerRequests.alreadySent")}
          </p>
        )}

        <div className="mt-2 pb-7 md:pb-8">
          <RelationHero
            status={requestStatusKey(request, "owner")}
            kind="direct"
            pet={{ name: request.pet.name, species: request.pet.species, id: request.pet.id }}
            petCaption={petCaption}
            other={{ type: "person", role: request.status === "accepted" ? t("tracking.sitterChosen") : t("tracking.sitterAddressed"), ...sitterPerson(state, request.sitterId) }}
            place={sitterPlace}
            rate={request.displayedRate}
            rateNote
            sitterId={findSitter(state, request.sitterId).sitter?.id ?? null}
          >
            {request.completion && <AskAgain sitterId={request.sitterId} petId={request.pet.id} careType={request.careType} />}
          </RelationHero>
        </div>

        {request.completion && (
          <div className={SHEET_SECTION}>
            <CareReview
              draftScope={`review-request-${request.id}`}
              headingRef={reviewHeading}
              sitterName={sitterName}
              review={request.completion.review}
              blocked={reviewEligibility(state, "request", request.id)}
              onSubmit={(rating, body) =>
                action.run({
                  type: "addCareReview",
                  target: "request",
                  id: request.id,
                  review: { rating, body, createdAt: new Date().toISOString() },
                })
              }
            />
          </div>
        )}

        {/* What the sitter asked before deciding, and the way to answer it.
            To write first there is one way only: « Écrire ». */}
        {threadOf(request).length > 0 && (
        <div className="space-y-4 pb-7 md:pb-8">
        {questionForYou && !asking && <p className="text-base font-medium text-foreground">{t("clarify.questionForYou")}</p>}
        <ClarificationThread
          key={request.id}
          request={request}
          side="owner"
          composerOpen={asking}
          onComposerOpenChange={(open, reason) => {
            if (!open && reason === "cancelled") restoreAsk.current = true;
            setAsking(open);
          }}
          headingLevel="h2"
        />
        {questionForYou && canClarify(request) && !asking && sitterCanRead && (
            <Button ref={askRef} type="button" variant="outline" onClick={() => setAsking(true)}>
              {t("clarify.reply")}
            </Button>
        )}
        </div>
        )}

        {/* Sent before the care details were asked: the sitter cannot accept
            until they are there. */}
        {awaiting && !careConfirmable(state.pets, request.pet.id) && (
          <div className="pb-7 md:pb-8">
            {ownPet
              ? <SheetCompletion key={ownPet.id} pet={ownPet} stage="confirm" className="bg-secondary/60" />
              : <p className="text-sm text-foreground">{t("sheet.removed", { name: isolate(request.pet.name) })}</p>}
          </div>
        )}

        <CareFacts
          pet={request.pet}
          careType={request.careType}
          dates={request.dates}
          area={communeWithWilaya(request.communeCode, lng)}
          needs={needs.text}
          agenda={request.status === "accepted" && !request.completion ? { id: request.id, otherName: sitterName } : null}
        />

        {/* The sitter requires a proof before committing: one document, to
            this sitter only, while they can still answer. */}
        {awaiting && requiresProof(findSitter(state, request.sitterId).sitter) && (
          <ProofShareControl
            className="mt-6"
            pet={ownPet}
            sitterName={sitterName}
            sharedId={request.sharedProofId}
            onShare={(documentId) => action.run({ type: "shareProof", target: "request", id: request.id, documentId })}
          />
        )}

        </RequestSheet>
        <CareTimeline
            steps={tracking.steps}
            ending={tracking.ending}
            kind="direct"
            focus={confirmable ? "done" : null}
            hints={{
              accepted:
                request.status === "pending"
                  ? sitterCanRead
                    ? t("tracking.hint.waitingOwn")
                    : t("tracking.hint.waitingExample")
                  : request.status === "accepted"
                    ? t("tracking.hint.agreement")
                    : null,
              organising: request.status === "accepted" && !request.completion ? t("tracking.hint.organising", { name }) : null,
              done: doneHint,
            }}
            endingBody={
              tracking.ending &&
              (tracking.ending.key === "cancelled"
                ? request.cancelledBy === "sitter"
                  ? t("tracking.endingBody.cancelledBySitter", { name })
                  : t("tracking.endingBody.cancelledByYou")
                : t(`tracking.endingBody.${tracking.ending.key}`))
            }
          >
        <SaveFeedback className="mt-6" save={action.save} onRetry={action.retry} />
        {/* Withdraw while the sitter can still answer; cancel before the
            care begins — the reducer applies the same two rules. */}
        {(awaiting || canCancelArrangement(request, todayISO)) && (
          <div className="mt-8 border-t border-border/70 pt-6">
            {awaiting ? (
              <ConfirmAction
                variant="ghost"
                destructive
                className={ENDING_ACTION}
                trigger={t("ownerRequests.withdraw")}
                title={t("ownerRequests.withdrawTitle")}
                body={t("ownerRequests.withdrawBody")}
                confirm={t("ownerRequests.withdrawConfirm")}
                onConfirm={() => action.run({ type: "withdrawRequest", id: request.id })}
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
                onConfirm={() => action.run({ type: "cancelRequest", id: request.id, by: "owner" })}
              />
            )}
          </div>
        )}
        </CareTimeline>
      </div>
    </DetailFrame>
  );
}
