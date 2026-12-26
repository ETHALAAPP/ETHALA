import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { PageHead } from "@/components/layout/deck/pane";

import { CardGrid, HubSearch, HubSection, NoResults, RequestsEmpty } from "@/components/requests/HubParts";
import { HistorySection, RemoveFromHistory, useHistoryDelete } from "@/components/requests/HistoryParts";
import { HubLayout, useHubWorkspace } from "@/components/requests/HubLayout";
import RequestsCalendar from "@/components/requests/RequestsCalendar";
import { DirectCard, ProposalItem, useSearchWords } from "@/components/requests/relation-items";
import { REQUEST_TAB_ICON } from "@/components/shared/request-tab-icons";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { Button } from "@/components/ui/button";
import { awaitingReplyFrom } from "@/data/clarification";
import { REQUEST_TABS, hasSession, postPath, requestsTabFrom, sitterResumePath, sitterVisibility, type RequestsTab } from "@/data/navigation";
import { keptHistory } from "@/data/history";
import { requestAwaitsSitter, type Proposal } from "@/data/publications";
import { findPost, proposalsSent, requestsReceived } from "@/data/repository";
import {
  SEARCH_FROM,
  calendarEntries,
  careOrganisation,
  matchesQuery,
  postArrangement,
  requestArrangement,
  sitterInbox,
  sitterOutbox,
  type Arrangement,
  type CalendarEntry,
  type HubRef,
} from "@/data/requests-hub";
import type { CareRequest } from "@/data/types";
import { useDemo } from "@/state/demo/context";
import { toISODate, today } from "@/utils/dates";
import SitterPostDetail from "./SitterPostDetail";
import SitterRequestDetail from "./SitterRequestDetail";

/**
 * DEMANDES, sitter side — the same Care Hub over the same records: the
 * requests addressed to THIS profile (never the example sitters', which
 * nobody answers) and the proposals it sent.
 *
 *   Reçues    to answer, waiting for the owner's reply to a question, history;
 *   Envoyées  the proposals still waiting, then the history;
 *   Validées  the cares under way, coming and confirmed, then the cancelled.
 *
 * A received request opens in place on every width: it has no screen of its
 * own. A proposal opens the published request (its own screen on a phone).
 */
export default function SitterRequests() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const [params] = useSearchParams();
  const words = useSearchWords();
  const [queries, setQueries] = useState<Partial<Record<RequestsTab, string>>>({});
  const tab = requestsTabFrom(params, "received");
  const hub = useHubWorkspace(tab);
  const history = useHistoryDelete("sitter");

  const requests = requestsReceived(state);
  const sent = proposalsSent(state);
  const visibility = sitterVisibility(state);
  const todayISO = toISODate(today());
  const postOf = (id: string) => findPost(state, id);
  const waiting = requests.filter((r) => requestAwaitsSitter(r, todayISO) && awaitingReplyFrom(r) !== "owner").length;

  if (!hasSession(state)) return <Navigate to="/welcome" replace />;
  if (!state.sitter) return <Navigate to="/sitter/start" replace />;

  const query = queries[tab] ?? "";
  const setQuery = (value: string) => setQueries((q) => ({ ...q, [tab]: value }));

  /* No screen of its own: the request opens here, whatever the width. */
  const requestTo = (r: CareRequest) => hub.hrefFor({ kind: "request", id: r.id }, null);
  const proposalTo = (p: Proposal) => hub.hrefFor({ kind: "post", id: p.postId }, postPath("sitter", p.postId));
  const directCard = (r: CareRequest, removal?: ReactNode) => <DirectCard key={`r-${r.id}`} request={r} to={requestTo(r)} side="sitter" removal={removal} />;
  const proposalCard = (p: Proposal, removal?: ReactNode) => (
    <ProposalItem key={`pr-${p.id}`} proposal={p} post={postOf(p.postId)} to={proposalTo(p)} side="sitter" removal={removal} />
  );

  /* ---- History: deleted from the sitter's side only — the owner keeps
     theirs, and what must be kept stays. An open item closes with it. */
  const hidden = state.hiddenHistory;
  const requestRef = (r: CareRequest): HubRef => ({ kind: "request", id: r.id });
  const proposalRef = (p: Proposal): HubRef => ({ kind: "proposal", id: p.id });
  const removeRefs = (refs: HubRef[]) => {
    const saved = history.remove(refs);
    const open = hub.open;
    if (!saved || !open) return;
    const openedHere = refs.some((r) =>
      r.kind === "proposal" ? open.kind === "post" && sent.some((p) => p.id === r.id && p.postId === open.id) : r.kind === open.kind && r.id === open.id,
    );
    if (openedHere) hub.close();
  };
  const bin = (ref: HubRef, petName: string) => (
    <RemoveFromHistory label={t("requestsHub.history.remove", { name: petName })} onConfirm={() => removeRefs([ref])} />
  );
  const requestHistoryCard = (r: CareRequest) => directCard(r, bin(requestRef(r), r.pet.name));
  const proposalHistoryCard = (p: Proposal) => proposalCard(p, bin(proposalRef(p), postOf(p.postId)?.pet.name ?? ""));
  const keepRequest = (r: CareRequest) => matchesQuery(words.request(r, "sitter"), query);
  const keepProposal = (p: Proposal) => matchesQuery(words.proposal(p, postOf(p.postId), "sitter"), query);

  const inbox = sitterInbox(requests, todayISO);
  const outbox = sitterOutbox(sent, postOf, todayISO);
  const receivedHistory = keptHistory(inbox.history, hidden, "sitter", requestRef);
  const sentHistory = keptHistory(outbox.history, hidden, "sitter", proposalRef);
  /* `historyRef`: what deleting it from the History names — the request, or
     the sitter's own proposal (not the owner's post). */
  type Item = Arrangement & { node: ReactNode; keep: boolean; historyRef: HubRef };
  const proposalArrangement = (p: Proposal) => {
    const post = postOf(p.postId);
    return post ? postArrangement(post, p, todayISO) : null;
  };
  const accepted: Item[] = [
    ...requests
      .filter((r) => r.status === "accepted")
      .map((r) => ({ ...requestArrangement(r, todayISO), node: directCard(r), keep: keepRequest(r), historyRef: requestRef(r) })),
    ...sent.filter((p) => p.status === "accepted").flatMap((p) => {
      const a = proposalArrangement(p);
      return a ? [{ ...a, node: proposalCard(p), keep: keepProposal(p), historyRef: proposalRef(p) }] : [];
    }),
  ];
  const cancelled: Item[] = keptHistory(
    [
      ...requests
        .filter((r) => r.status === "cancelled")
        .map((r) => ({ ...requestArrangement(r, todayISO), node: requestHistoryCard(r), keep: keepRequest(r), historyRef: requestRef(r) })),
      ...sent.filter((p) => p.status === "cancelled").flatMap((p) => {
        const a = proposalArrangement(p);
        return a ? [{ ...a, node: proposalHistoryCard(p), keep: keepProposal(p), historyRef: proposalRef(p) }] : [];
      }),
    ],
    hidden,
    "sitter",
    (item) => item.historyRef,
  );
  const care = careOrganisation<Item>(accepted, cancelled, todayISO, "sitter");

  /* A tab is empty when nothing in it is still active; its History, if any,
     is drawn under the empty state. */
  const activeCount: Record<RequestsTab, number> = {
    received: inbox.toDecide.length + inbox.waiting.length,
    sent: outbox.live.length,
    validated: accepted.length,
  };
  const tabCount: Record<RequestsTab, number> = {
    received: activeCount.received + receivedHistory.length,
    sent: activeCount.sent + sentHistory.length,
    validated: activeCount.validated + cancelled.length,
  };
  const searchable = tabCount[tab] >= SEARCH_FROM;
  const live = searchable ? query : "";
  const filtered = <T,>(items: T[], keep: (item: T) => boolean) => (live ? items.filter(keep) : items);
  const section = (id: string, title: string, nodes: ReactNode[]) =>
    nodes.length > 0 && (
      <HubSection key={id} id={id} title={title} count={nodes.length}>
        <CardGrid>{nodes}</CardGrid>
      </HubSection>
    );
  /* « Tout supprimer » takes the whole History of the tab, whatever the
     search shows. */
  const historySection = (id: string, nodes: ReactNode[], refs: HubRef[]) =>
    nodes.length > 0 && (
      <HistorySection key={id} id={id} title={t("requestsHub.section.history")} nodes={nodes} refs={refs} history={history} onRemove={removeRefs} />
    );
  const emptyWithHistory = (empty: ReactNode, historyNode: ReactNode) => (
    <>
      {empty}
      {historyNode && <div className="hub-empty-history">{historyNode}</div>}
    </>
  );

  const entries = calendarEntries({ requests, proposals: sent.map((proposal) => ({ proposal, post: postOf(proposal.postId) })) }, todayISO);
  const entryHref = (entry: CalendarEntry) => {
    if (entry.ref.kind === "request") return hub.hrefFor(entry.ref, null);
    const postId = sent.find((p) => p.id === entry.ref.id)?.postId ?? entry.ref.id;
    return hub.hrefFor({ kind: "post", id: postId }, postPath("sitter", postId));
  };
  const pendingAnywhere = waiting > 0 || inbox.waiting.length > 0 || outbox.live.length > 0;

  const content = (): ReactNode => {
    if (tab === "received") {
      /* A profile owners cannot find receives nothing new: said first, with
         the way to fix it — which RESUMES the profile (NAV-01). */
      const notListed = visibility !== "listed";
      const receivedHistorySection = historySection(
        "history",
        filtered(receivedHistory, keepRequest).map(requestHistoryCard),
        receivedHistory.map(requestRef),
      );
      if (activeCount.received === 0) {
        return emptyWithHistory(
          <RequestsEmpty
            tab="received"
            title={t(notListed ? (visibility === "hidden" ? "sitterRequests.hiddenTitle" : "sitterRequests.draftTitle") : "sitterRequests.emptyTitle")}
            body={t(notListed ? (visibility === "hidden" ? "sitterRequests.hiddenBody" : "sitterRequests.draftBody") : "sitterRequests.emptyBody")}
            action={
              notListed && (
                <Button asChild>
                  <Link to={sitterResumePath(state)}>{t(visibility === "hidden" ? "workspace.completeSitter" : "workspace.continueSitter")}</Link>
                </Button>
              )
            }
          />,
          receivedHistorySection,
        );
      }
      const sections = [
        section("to-decide", t("requestsHub.section.toDecide"), filtered(inbox.toDecide, keepRequest).map((r) => directCard(r))),
        section("waiting", t("requestsHub.section.waitingOwner"), filtered(inbox.waiting, keepRequest).map((r) => directCard(r))),
        receivedHistorySection,
      ];
      return (
        <>
          {notListed && (
            <div className="surface mb-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-foreground">{t(visibility === "hidden" ? "sitterRequests.hiddenTitle" : "sitterRequests.draftTitle")}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t(visibility === "hidden" ? "sitterRequests.hiddenBody" : "sitterRequests.draftBody")}</p>
              </div>
              <Button asChild className="shrink-0">
                <Link to={sitterResumePath(state)}>{t(visibility === "hidden" ? "workspace.completeSitter" : "workspace.continueSitter")}</Link>
              </Button>
            </div>
          )}
          {sections.some(Boolean) ? sections : <NoResults query={live} />}
        </>
      );
    }

    if (tab === "sent") {
      const sentHistorySection = historySection(
        "history",
        filtered(sentHistory, keepProposal).map(proposalHistoryCard),
        sentHistory.map(proposalRef),
      );
      if (activeCount.sent === 0) {
        return emptyWithHistory(
          <RequestsEmpty
            tab="sent"
            title={t("requestsHub.sitter.sentEmpty.title")}
            body={t("requestsHub.sitter.sentEmpty.body")}
            action={
              <Button asChild>
                <Link to="/sitter/feed">{t("requestsHub.sitter.toFeed")}</Link>
              </Button>
            }
          />,
          sentHistorySection,
        );
      }
      const sections = [
        section("live", t("requestsHub.section.proposalsWaiting"), filtered(outbox.live, keepProposal).map((p) => proposalCard(p))),
        sentHistorySection,
      ];
      return sections.some(Boolean) ? sections : <NoResults query={live} />;
    }

    const pick = (items: Item[]) => filtered(items, (i) => i.keep).map((i) => i.node);
    const cancelledSection = historySection(
      "cancelled",
      pick(care.cancelled),
      care.cancelled.map((i) => i.historyRef),
    );
    if (activeCount.validated === 0) {
      return emptyWithHistory(
        <RequestsEmpty
          tab="validated"
          title={t("requestsHub.validatedEmpty.title")}
          body={t("requestsHub.validatedEmpty.body")}
          action={
            pendingAnywhere && (
              <Button type="button" onClick={() => hub.setTab(waiting > 0 || inbox.waiting.length > 0 ? "received" : "sent")}>
                {t("requestsHub.empty.seePending")}
              </Button>
            )
          }
        />,
        cancelledSection,
      );
    }
    const sections = [
      section("ongoing", t("requestsHub.section.ongoing"), pick(care.ongoing)),
      section("upcoming", t("requestsHub.section.upcoming"), pick(care.upcoming)),
      section("done", t("requestsHub.section.done"), pick(care.done)),
      cancelledSection,
    ];
    return sections.some(Boolean) ? sections : <NoResults query={live} />;
  };

  const detail =
    hub.open &&
    (hub.open.kind === "request" ? (
      <SitterRequestDetail key={hub.open.id} embedded={{ id: hub.open.id, onBack: hub.close }} />
    ) : hub.open.kind === "post" ? (
      <SitterPostDetail key={hub.open.id} embedded={{ id: hub.open.id, onBack: hub.close }} />
    ) : null);

  return (
    <>
      <PageHead>
        <title>
          {t("common.appName")} — {t("ownerRequests.title")}
        </title>
      </PageHead>
      {/* No back control: this is the ROOT of the sitter workspace (§86). */}
      {!detail && <h1 className="sr-only">{t("ownerRequests.title")}</h1>}
      <HubLayout
        tabs={
          <div className="workspace-tabs">
            <Segmented
              stretch
              idPrefix="sitter-requests"
              label={t("sitterRequests.title")}
              value={tab}
              onChange={hub.setTab}
              items={REQUEST_TABS.map((key) => ({
                key,
                label: t(`requestsHub.tabs.${key}`),
                icon: REQUEST_TAB_ICON[key],
                count: key === "received" ? waiting : undefined,
                countLabel: key === "received" ? t("requestsHub.waitingCount", { count: waiting }) : undefined,
              }))}
            />
          </div>
        }
        calendar={<RequestsCalendar entries={entries} hrefFor={entryHref} />}
        detail={detail}
      >
        <SegmentPanel idPrefix="sitter-requests" activeKey={tab}>
          {searchable && (
            <div className="mb-6">
              <HubSearch value={query} onChange={setQuery} label={t("requestsHub.search.label")} />
            </div>
          )}
          {content()}
        </SegmentPanel>
      </HubLayout>
    </>
  );
}
