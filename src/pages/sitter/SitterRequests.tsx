import { useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";

import { CardGrid, HubSearch, HubSection, NoResults, RequestsEmpty } from "@/components/requests/HubParts";
import { HubLayout, useHubWorkspace } from "@/components/requests/HubLayout";
import RequestsCalendar from "@/components/requests/RequestsCalendar";
import { DirectCard, ProposalItem, useSearchWords } from "@/components/requests/relation-items";
import { REQUEST_TAB_ICON } from "@/components/shared/request-tab-icons";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { Button } from "@/components/ui/button";
import { awaitingReplyFrom } from "@/data/clarification";
import { REQUEST_TABS, hasSession, postPath, requestsTabFrom, sitterResumePath, sitterVisibility, type RequestsTab } from "@/data/navigation";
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
  const directCard = (r: CareRequest) => <DirectCard key={`r-${r.id}`} request={r} to={requestTo(r)} side="sitter" />;
  const proposalCard = (p: Proposal) => <ProposalItem key={`pr-${p.id}`} proposal={p} post={postOf(p.postId)} to={proposalTo(p)} side="sitter" />;
  const keepRequest = (r: CareRequest) => matchesQuery(words.request(r, "sitter"), query);
  const keepProposal = (p: Proposal) => matchesQuery(words.proposal(p, postOf(p.postId), "sitter"), query);

  const inbox = sitterInbox(requests, todayISO);
  const outbox = sitterOutbox(sent, postOf, todayISO);
  type Item = Arrangement & { node: ReactNode; keep: boolean };
  const proposalArrangement = (p: Proposal) => {
    const post = postOf(p.postId);
    return post ? postArrangement(post, p, todayISO) : null;
  };
  const accepted: Item[] = [
    ...requests.filter((r) => r.status === "accepted").map((r) => ({ ...requestArrangement(r, todayISO), node: directCard(r), keep: keepRequest(r) })),
    ...sent.filter((p) => p.status === "accepted").flatMap((p) => {
      const a = proposalArrangement(p);
      return a ? [{ ...a, node: proposalCard(p), keep: keepProposal(p) }] : [];
    }),
  ];
  const cancelled: Item[] = [
    ...requests.filter((r) => r.status === "cancelled").map((r) => ({ ...requestArrangement(r, todayISO), node: directCard(r), keep: keepRequest(r) })),
    ...sent.filter((p) => p.status === "cancelled").flatMap((p) => {
      const a = proposalArrangement(p);
      return a ? [{ ...a, node: proposalCard(p), keep: keepProposal(p) }] : [];
    }),
  ];
  const care = careOrganisation<Item>(accepted, cancelled, todayISO, "sitter");

  const tabCount: Record<RequestsTab, number> = {
    received: inbox.toDecide.length + inbox.waiting.length + inbox.history.length,
    sent: outbox.live.length + outbox.history.length,
    validated: accepted.length + cancelled.length,
  };
  const searchable = tabCount[tab] >= SEARCH_FROM;
  const live = searchable ? query : "";
  const filtered = <T,>(items: T[], keep: (item: T) => boolean) => (live ? items.filter(keep) : items);
  const section = (id: string, title: string, nodes: ReactNode[], history = false) =>
    nodes.length > 0 && (
      <HubSection key={id} id={id} title={title} count={nodes.length} defaultOpen={!history}>
        <CardGrid>{nodes}</CardGrid>
      </HubSection>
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
      if (tabCount.received === 0) {
        return (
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
          />
        );
      }
      const sections = [
        section("to-decide", t("requestsHub.section.toDecide"), filtered(inbox.toDecide, keepRequest).map(directCard)),
        section("waiting", t("requestsHub.section.waitingOwner"), filtered(inbox.waiting, keepRequest).map(directCard)),
        section("history", t("requestsHub.section.history"), filtered(inbox.history, keepRequest).map(directCard), true),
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
      if (tabCount.sent === 0) {
        return (
          <RequestsEmpty
            tab="sent"
            title={t("requestsHub.sitter.sentEmpty.title")}
            body={t("requestsHub.sitter.sentEmpty.body")}
            action={
              <Button asChild>
                <Link to="/sitter/feed">{t("requestsHub.sitter.toFeed")}</Link>
              </Button>
            }
          />
        );
      }
      const sections = [
        section("live", t("requestsHub.section.proposalsWaiting"), filtered(outbox.live, keepProposal).map(proposalCard)),
        section("history", t("requestsHub.section.history"), filtered(outbox.history, keepProposal).map(proposalCard), true),
      ];
      return sections.some(Boolean) ? sections : <NoResults query={live} />;
    }

    if (tabCount.validated === 0) {
      return (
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
        />
      );
    }
    const pick = (items: Item[]) => filtered(items, (i) => i.keep).map((i) => i.node);
    const sections = [
      section("ongoing", t("requestsHub.section.ongoing"), pick(care.ongoing)),
      section("upcoming", t("requestsHub.section.upcoming"), pick(care.upcoming)),
      section("done", t("requestsHub.section.done"), pick(care.done)),
      section("cancelled", t("requestsHub.section.history"), pick(care.cancelled), true),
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
      <Helmet>
        <title>
          {t("common.appName")} — {t("ownerRequests.title")}
        </title>
      </Helmet>
      {/* No back control: this is the ROOT of the sitter workspace (§86). */}
      <h1 className="sr-only">{t("ownerRequests.title")}</h1>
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
