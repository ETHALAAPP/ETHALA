import PrivateCare from "@/components/health/PrivateCare";
import { SharedProof } from "@/components/health/ProofShare";
import { sharedProofFor } from "@/data/care-access";
import { DecisionBar, DetailBack, DetailFrame, RequestSheet, SHEET_SECTION, PanelNotice, TrackingPanel, type EmbeddedDetail } from "@/components/requests/RequestDetail";
import { RelationHero } from "@/components/requests/RelationCard";
import { usePetCaption } from "@/components/requests/relation-items";
import { CareFacts } from "@/components/request/tracking";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useParams } from "react-router-dom";

import ProposalForm from "@/components/posts/ProposalForm";
import { CompatLine } from "@/components/posts/post-ui";
import { postStatusKey, proposalStatusKey, useNeedsText } from "@/components/posts/post-status";
import ConfirmAction from "@/components/shared/ConfirmAction";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { ENDING_ACTION } from "@/components/shared/link-styles";
import StatusBadge from "@/components/shared/StatusBadge";
import SuccessMark from "@/components/shared/SuccessMark";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { placeName } from "@/data/algeria";
import { canCancelArrangement } from "@/data/care-completion";
import { compatibility } from "@/data/compatibility";
import { petRef } from "@/data/criteria";
import { SITTER_HOME, WELCOME_PATH, hasSession, requestsPath, sitterVisibility } from "@/data/navigation";
import { offeredServices, overlapsDeclaredUnavailable } from "@/data/offer";
import { acceptsProposals, standingProposal } from "@/data/publications";
import { findPost } from "@/data/repository";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { motionReduced } from "@/lib/motion";
import { useDemo } from "@/state/demo/context";
import { formatDate, toISODate, today } from "@/utils/dates";

/**
 * One published request, as a sitter reads it before proposing (Nidz 1.7
 * §14.2): the animal and what the owner said about it — needs and
 * constraints included, BEFORE any commitment (§24) — the service, the
 * period, the approximate area, and how it fits the sitter's own
 * declarations, item by item.
 *
 * One action: « Proposer mes services », written in the panel beside the
 * request and offered only when it can mean
 * something — a profile owners can find, an animal the sitter does not
 * exclude, a post still open, and no live proposal already (no duplicates).
 * Otherwise the screen says why. A pending proposal can be withdrawn.
 */
export default function SitterPostDetail({ embedded }: { embedded?: EmbeddedDetail } = {}) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { id: routeId } = useParams();
  const id = embedded?.id ?? routeId;
  const { state } = useDemo();
  const post = findPost(state, id);
  const needs = useNeedsText(post);
  const petCaption = usePetCaption(post?.pet);
  /* Withdrawing and cancelling are saved like a form (A-02), checked
     against what another tab may have decided meanwhile. */
  const action = useAction((s) =>
    s.proposals.filter((p) => p.postId === id && p.sitterId === s.sitter?.profile.id).map((p) => [p.id, p.status]),
  );

  /* Said once, where the form was: a proposal has just been sent. */
  const [sent, setSent] = useState(false);
  const receipt = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (sent) receipt.current?.focus({ preventScroll: true });
  }, [sent]);

  /* With no column beside the sheet the form comes after it: the bar at the
     thumb leads there, and steps aside once it is on screen. */
  const wide = useIsWide();
  const layout = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [asked, setAsked] = useState(0);
  const present = Boolean(post);
  useEffect(() => {
    const panel = layout.current?.querySelector(".request-tracking");
    if (wide || !panel) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "0px 0px -35% 0px" });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [wide, present, asked]);
  useEffect(() => {
    if (!asked) return;
    const panel = layout.current?.querySelector(".request-tracking");
    panel?.scrollIntoView({ block: "start", behavior: motionReduced() ? "auto" : "smooth" });
    panel?.querySelector<HTMLElement>("[data-panel-heading]")?.focus({ preventScroll: true });
  }, [asked]);

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;
  if (!state.sitter) return <Navigate to="/sitter/start" replace />;
  if (!post) return embedded ? <DetailBack embedded={embedded} fallback={SITTER_HOME} /> : <Navigate to={SITTER_HOME} replace />;

  const profile = state.sitter.profile;
  const listed = sitterVisibility(state) === "listed";
  const compat = compatibility(profile, petRef(post.pet), post.careType);
  const serviceOk = offeredServices(profile).includes(post.careType);
  const declaredBusy = overlapsDeclaredUnavailable(profile, post.dates);
  const open = acceptsProposals(post, toISODate(today()));
  /* Pending, accepted — or declined, which is final for this post. */
  const mine = standingProposal(state.proposals, post.id, profile.id);
  const wasMine = state.proposals.some((p) => p.id === post.acceptedProposalId && p.sitterId === profile.id);
  /* One proof the owner chose to share with this proposal, before deciding. */
  const sharedProof = sharedProofFor(state.pets, post.petId, mine?.sharedProofId, mine?.status === "pending" && open);
  const canPropose = listed && open && !mine && compat.level !== "incompatible" && serviceOk;
  /* Nothing this sitter can do here, whatever they answer: the reason, once.
     (A profile not visible yet is not one of these: it can be made visible.) */
  const refusal = mine
    ? null
    : !open
      ? t("postDetail.cannot.closed")
      : compat.level === "incompatible"
        ? `${t(`compat.sitter.incompatible.${compat.reason}`)}.`
        : !serviceOk
          ? t("postDetail.cannot.service")
          : null;

  const area = placeName({ wilayaCode: post.wilayaCode, communeCode: post.communeCode }, locale);

  const withdraw = () => {
    if (mine) action.run({ type: "withdrawProposal", id: mine.id });
  };

  return (
    <DetailFrame embedded={embedded}>
      <Helmet>
        <title>
          {t("common.appName")} — {post.pet.name}
        </title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div ref={layout} className="booking-layout">
        <DetailBack embedded={embedded} fallback={SITTER_HOME} />
        <RequestSheet id={post.id}>
          <div className="mt-2 pb-7 md:pb-8">
            <RelationHero
              status={mine ? proposalStatusKey(mine, post) : postStatusKey(post)}
              kind="post"
              pet={{ name: post.pet.name, species: post.pet.species, id: post.petId }}
              petCaption={petCaption}
              other={{ type: "person", role: t("requestsHub.card.owner"), name: post.ownerName }}
              rate={mine?.displayedRate ?? null}
            />
          </div>

          <CareFacts
            pet={post.pet}
            careType={post.careType}
            dates={post.dates}
            area={area}
            needs={needs.text}
            needsTitle={t("needFlow.needs.title")}
            agenda={mine?.status === "accepted" && !post.completion ? { id: post.id, otherName: post.ownerName } : null}
          />
          {/* Only for the sitter whose proposal was accepted. */}
          {mine?.status === "accepted" || wasMine ? (
            <div className={SHEET_SECTION}>
              <PrivateCare petId={post.petId} item={post} heading="h2" />
            </div>
          ) : (
            <>
              {sharedProof && <SharedProof document={sharedProof} className={SHEET_SECTION} />}
              {open && <PrivateCare petId={post.petId} item={{ status: "open", dates: post.dates }} className="pt-1" />}
            </>
          )}
        </RequestSheet>
        {refusal ? (
          <PanelNotice title={t("postDetail.panelTitle")}>{refusal}</PanelNotice>
        ) : (
          <TrackingPanel
            key={asked}
            title={t("postDetail.panelTitle")}
            initial={mine || canPropose ? 1 : 0}
            footer={<SaveFeedback className="mt-6" save={action.save} onRetry={action.retry} />}
            steps={[
              {
                key: "fit",
                label: t("postDetail.fitTitle"),
                state: mine || canPropose ? "done" : "current",
                body: (
                  <div className="grid gap-2">
                    {profile.acceptedSpecies.length > 0 ? (
                      <CompatLine compat={compat} />
                    ) : (
                      <p className="text-sm text-muted-foreground">{t("feed.undeclared")}</p>
                    )}
                    <p className="text-sm text-foreground">
                      {t(serviceOk ? "postDetail.serviceOk" : "feed.outside.service")}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {declaredBusy ? t("feed.outside.unavailable") : t("postDetail.notDeclaredBusy")}
                    </p>
                    <p className="text-sm text-muted-foreground">{t("postDetail.breedNotBehaviour")}</p>
                    {!mine && !canPropose && (
                      <div className="mt-4 flex flex-col gap-3">
                        <p className="text-sm text-muted-foreground" role="note">{t("postDetail.cannot.notListed")}</p>
                        <Button asChild variant="surface">
                          <Link to="/sitter/profile">{t("feed.notListed.action")}</Link>
                        </Button>
                      </div>
                    )}
                  </div>
                ),
              },
              mine
                ? {
                    key: "proposal",
                    label: t("postDetail.panelTitle"),
                    state: proposalStatusKey(mine, post) === "pending" ? "current" : "done",
                    hint: t(`status.${proposalStatusKey(mine, post)}`),
                    body: (
                      <div className="flex flex-col gap-3">
                        {sent && mine.status === "pending" && (
                          <div role="status" className="mb-2 text-center">
                            <SuccessMark sent />
                            <h4 ref={receipt} tabIndex={-1} className="mt-3 text-title font-semibold outline-none">{t("postDetail.proposedTitle")}</h4>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {post.isDemoFixture ? t("postDetail.proposedExample") : t("postDetail.proposedOwn")}
                            </p>
                          </div>
                        )}
                        {!(sent && mine.status === "pending") && (
                          <div className="flex items-center gap-2 text-sm text-foreground">
                            {t("postDetail.yourProposal")} <StatusBadge status={proposalStatusKey(mine, post)} />
                          </div>
                        )}
                        {/* The owner's statement, said as theirs (ETHALA 1.0 §5.3). */}
                        {mine.status === "accepted" && post.completion && (
                          <p className="text-sm text-muted-foreground">
                            {t("sitterRequests.ownerConfirmed", { date: formatDate(toISODate(new Date(post.completion.confirmedAt)), locale) })}
                          </p>
                        )}
                        {mine.status === "pending" && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button type="button" variant="ghost" className={ENDING_ACTION}>
                                {t("postDetail.withdraw")}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>{t("postDetail.withdrawTitle")}</AlertDialogTitle>
                                <AlertDialogDescription>{t("postDetail.withdrawBody")}</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                                <AlertDialogAction destructive onClick={withdraw}>{t("postDetail.withdrawConfirm")}</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                        {/* The sitter can leave an arrangement too, as on a direct
                            request — the owner is told it was cancelled. */}
                        {mine.status === "accepted" && canCancelArrangement(post, toISODate(today())) && (
                          <ConfirmAction
                            variant="ghost"
                            destructive
                            className={ENDING_ACTION}
                            trigger={t("arrangement.cancel")}
                            title={t("arrangement.cancelTitle")}
                            body={t("arrangement.cancelBody")}
                            confirm={t("arrangement.cancelConfirm")}
                            onConfirm={() => action.run({ type: "cancelPostArrangement", postId: post.id, by: "sitter" })}
                          />
                        )}
                        <Button asChild variant="ghost">
                          <Link to={requestsPath("sitter", "sent")}>{t("postDetail.seeSent")}</Link>
                        </Button>
                      </div>
                    ),
                  }
                : {
                    key: "propose",
                    label: t("postDetail.propose"),
                    state: canPropose ? "current" : "upcoming",
                    locked: !canPropose,
                    body: canPropose && <ProposalForm post={post} profile={profile} onSent={() => setSent(true)} />,
                  },
            ]}
          />
        )}
      </div>
      {!wide && canPropose && (
        <DecisionBar away={near}>
          <Button type="button" size="lg" className="w-full" onClick={() => setAsked((n) => n + 1)}>{t("postDetail.propose")}</Button>
        </DecisionBar>
      )}
    </DetailFrame>
  );
}
