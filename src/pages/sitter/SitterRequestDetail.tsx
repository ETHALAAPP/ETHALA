import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";

import PrivateCare from "@/components/health/PrivateCare";
import { SharedProof } from "@/components/health/ProofShare";
import { requestStatusKey, useNeedsText } from "@/components/posts/post-status";
import ClarificationThread from "@/components/request/ClarificationThread";
import { CareFacts, CareTimeline } from "@/components/request/tracking";
import { RelationHero } from "@/components/requests/RelationCard";
import { DecisionBar, DetailBack, DetailFrame, RequestSheet, SHEET_SECTION, type EmbeddedDetail } from "@/components/requests/RequestDetail";
import { usePetCaption } from "@/components/requests/relation-items";
import ConfirmAction from "@/components/shared/ConfirmAction";
import EmptyState from "@/components/shared/EmptyState";
import { ENDING_ACTION } from "@/components/shared/link-styles";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { communeWithWilaya } from "@/data/algeria";
import { sharedProofFor } from "@/data/care-access";
import { canCancelArrangement, trackingOf } from "@/data/care-completion";
import { awaitingReplyFrom } from "@/data/clarification";
import { rabiesForbidsCare } from "@/data/health";
import { requestsPath } from "@/data/navigation";
import { careConfirmable } from "@/data/pets";
import { requestAwaitsSitter } from "@/data/publications";
import { requestsReceived } from "@/data/repository";
import type { SharedPet } from "@/data/types";
import { useSave } from "@/hooks/use-save";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate, today } from "@/utils/dates";

const FALLBACK_PET = { name: "", species: "other" } as unknown as SharedPet;

/**
 * One request a sitter received, opened inside Demandes (the workspace on a
 * desktop, the list's own detail view on a phone). Everything the list used
 * to unfold under each request is here, unchanged in meaning: the summary the
 * owner confirmed, the questions, Accepter / Poser une question / Refuser,
 * the proof the owner shared, the private care while confirmed — and, on the
 * right, the same tracking as the owner's side.
 *
 * Accepting is a person saying yes: not a booking, no payment, no
 * protection. Refusing is a normal outcome, not a destructive one.
 */
export default function SitterRequestDetail({ embedded }: { embedded: EmbeddedDetail }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const wide = useIsWide();
  const request = requestsReceived(state).find((r) => r.id === embedded.id) ?? null;
  const petCaption = usePetCaption(request?.pet ?? FALLBACK_PET);
  const needs = useNeedsText(request ? { pet: request.pet } : null);
  /* A decision is recorded only once storage confirms it, and only on a
     request still pending as stored (A-02 / A-19). */
  const save = useSave({ watch: (s) => s.requests.find((r) => r.id === embedded.id)?.status ?? null });
  const answered = useRef(false);
  const lastDecision = useRef<"accepted" | "declined">("accepted");
  const [asking, setAsking] = useState(false);
  const askRef = useRef<HTMLButtonElement>(null);
  const restoreAsk = useRef(false);
  useEffect(() => {
    if (!asking && restoreAsk.current) {
      restoreAsk.current = false;
      askRef.current?.focus();
    }
  }, [asking]);

  if (!request) {
    return (
      <DetailFrame embedded={embedded}>
        <div className="mx-auto max-w-[720px]">
          <DetailBack embedded={embedded} fallback={requestsPath("sitter", "received")} />
          <EmptyState page headingLevel="h1" title={t("ownerRequests.notFoundTitle")} body={t("ownerRequests.notFoundBody")} />
        </div>
      </DetailFrame>
    );
  }

  const todayISO = toISODate(today());
  const decide = (status: "accepted" | "declined") => {
    lastDecision.current = status;
    answered.current = true;
    if (!save.save({ type: "respondToRequest", id: request.id, status })) answered.current = false;
  };
  const cancelArrangement = () => save.save({ type: "cancelRequest", id: request.id, by: "sitter" });
  const awaiting = requestAwaitsSitter(request, todayISO);
  const waitingForOwner = awaitingReplyFrom(request) === "owner";
  const acceptable = careConfirmable(state.pets, request.pet.id);
  const sharedProof = sharedProofFor(state.pets, request.pet.id, request.sharedProofId, awaiting);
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
  const confirmedOn = request.completion
    ? t("sitterRequests.ownerConfirmed", { date: formatDate(toISODate(new Date(request.completion.confirmedAt)), lng) })
    : null;

  /* THE decision, where the sitter is looking: in the step « Votre réponse »
     beside the sheet, and in the bar at the thumb where there is no column
     beside it. Drawn once, never at the end of the page. */
  const decision = request.status === "pending" && awaiting && (
    <div data-decision="">
      {!acceptable && (
        <p id={`sheet-missing-${request.id}`} className="mb-3 text-sm text-foreground">
          {t(rabiesForbidsCare(request.pet) ? "compat.sitter.incompatible.rabies" : "sitterRequests.sheetMissing")}
        </p>
      )}
      <div className={cn(wide ? "flex flex-col gap-2.5" : "step-actions")}>
        <Button
          type="button"
          size="lg"
          disabled={!acceptable}
          aria-describedby={acceptable ? undefined : `sheet-missing-${request.id}`}
          onClick={() => decide("accepted")}
        >
          {t("sitterRequests.accept")}
        </Button>
        {wide && !asking && (
          <Button ref={askRef} type="button" variant="outline" onClick={() => setAsking(true)}>
            {t("clarify.ask")}
          </Button>
        )}
        <Button type="button" size={wide ? "default" : "lg"} variant="outline" className="text-destructive" onClick={() => decide("declined")}>
          {t("sitterRequests.decline")}
        </Button>
      </div>
      <SaveFeedback className="mt-3" save={save} onRetry={() => decide(lastDecision.current)} />
    </div>
  );

  return (
    <DetailFrame embedded={embedded}>
      <Helmet>
        <title>
          {t("common.appName")} — {request.pet.name}
        </title>
      </Helmet>
      <div className="booking-layout">
        <DetailBack embedded={embedded} fallback={requestsPath("sitter", "received")} />
        <RequestSheet id={request.id}>
          <div className="mt-2 pb-7 md:pb-8">
            <RelationHero
              status={requestStatusKey(request, "sitter")}
              kind="direct"
              pet={{ name: request.pet.name, species: request.pet.species, id: request.pet.id }}
              petCaption={petCaption}
              other={{ type: "person", role: t("requestsHub.card.owner"), name: request.ownerName }}
              rate={request.displayedRate}
            />
          </div>

          {/* What the owner confirmed, laid out as on their side — everything
              the sitter needs in order to answer honestly. */}
          <CareFacts
            pet={request.pet}
            careType={request.careType}
            dates={request.dates}
            area={communeWithWilaya(request.communeCode, lng)}
            needs={needs.text}
            needsTitle={t("needFlow.needs.title")}
          />

          <div className="space-y-3 pb-7 md:pb-8">
            <ClarificationThread
              request={request}
              side="sitter"
              composerOpen={asking}
              onComposerOpenChange={(open, reason) => {
                if (!open && reason === "cancelled") restoreAsk.current = true;
                setAsking(open);
              }}
            />

            {request.status === "pending" && !awaiting ? (
              /* Past and never answered: nothing left to decide. */
              <p className="text-sm text-muted-foreground">{t("sitterRequests.expiredNote")}</p>
            ) : request.status === "pending" ? (
              <>
                {/* Said once: here, or in the step beside the sheet. */}
                {!wide && waitingForOwner && <p className="text-sm font-medium text-foreground">{t("clarify.waitingOwner")}</p>}
                {!wide && !asking && (
                  <Button ref={askRef} type="button" variant="outline" onClick={() => setAsking(true)}>
                    {t("clarify.ask")}
                  </Button>
                )}
              </>
            ) : (
              <p
                role="status"
                tabIndex={-1}
                ref={(node) => {
                  if (node && answered.current) {
                    node.focus();
                    answered.current = false;
                  }
                }}
                className="max-w-[64ch] rounded-xl bg-secondary p-4 text-base leading-relaxed text-foreground focus:outline-none"
              >
                {confirmedOn ?? t(`sitterRequests.answered.${request.status}`)}
              </p>
            )}
            {sharedProof && <SharedProof document={sharedProof} />}
          </div>

          {/* The private half: while the care is confirmed and not over. */}
          {(request.status === "pending" || request.status === "accepted" || request.status === "cancelled") && (
            <div className={SHEET_SECTION}>
              <PrivateCare petId={request.pet.id} item={request} heading="h2" />
            </div>
          )}
        </RequestSheet>
        <CareTimeline
          steps={tracking.steps}
          ending={tracking.ending}
          kind="direct"
          side="sitter"
          hints={{
            accepted: request.status !== "pending" ? null : (
              <>
                {wide && waitingForOwner && <p className="mb-4">{t("clarify.waitingOwner")}</p>}
                {wide && decision}
              </>
            ),
            done: confirmedOn,
          }}
          endingBody={
            tracking.ending &&
            (tracking.ending.key === "expired" ? t("sitterRequests.expiredNote") : t(`sitterRequests.answered.${request.status}`))
          }
        >
          {canCancelArrangement(request, todayISO) && (
            <div className="mt-8 border-t border-border/70 pt-6">
              <ConfirmAction
                variant="ghost"
                destructive
                className={ENDING_ACTION}
                trigger={t("arrangement.cancel")}
                title={t("arrangement.cancelTitle")}
                body={t("arrangement.cancelBody")}
                confirm={t("arrangement.cancelConfirm")}
                onConfirm={cancelArrangement}
              />
            </div>
          )}
          {request.status !== "pending" && <SaveFeedback className="mt-6" save={save} onRetry={cancelArrangement} />}
        </CareTimeline>
      </div>
      {!wide && decision && <DecisionBar>{decision}</DecisionBar>}
    </DetailFrame>
  );
}
