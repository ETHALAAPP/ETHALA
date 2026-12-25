import { useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";

import { CardGrid, DraftCollection, HubSearch, HubSection, NoResults, RequestsEmpty } from "@/components/requests/HubParts";
import { HistorySection, RemoveFromHistory, useHistoryDelete } from "@/components/requests/HistoryParts";
import { HubLayout, useHubWorkspace } from "@/components/requests/HubLayout";
import RequestsCalendar from "@/components/requests/RequestsCalendar";
import { DirectCard, PostCard, ProposalItem, sitterPerson, useSearchWords } from "@/components/requests/relation-items";
import { useDrafts } from "@/components/requests/use-drafts";
import { REQUEST_TAB_ICON } from "@/components/shared/request-tab-icons";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { Button } from "@/components/ui/button";
import { REQUEST_TABS, WELCOME_PATH, hasSession, postPath, requestsTabFrom, type RequestsTab } from "@/data/navigation";
import { keptHistory } from "@/data/history";
import { proposalAwaitsOwner, type CarePost, type Proposal } from "@/data/publications";
import { findPost, postsPublished, proposalsReceived, requestsSent } from "@/data/repository";
import {
  SEARCH_FROM,
  calendarEntries,
  careOrganisation,
  matchesQuery,
  ownerInbox,
  ownerOutbox,
  postArrangement,
  requestArrangement,
  type Arrangement,
  type CalendarEntry,
  type HubRef,
} from "@/data/requests-hub";
import type { CareRequest } from "@/data/types";
import { useDemo } from "@/state/demo/context";
import { toISODate, today } from "@/utils/dates";
import OwnerPostDetail from "./OwnerPostDetail";
import OwnerRequestDetail from "./OwnerRequestDetail";

/**
 * DEMANDES, owner side — the Care Hub. Three tabs in the address (`?tab=`):
 *
 *   Reçues    proposals sitters made on the owner's published requests:
 *             what to decide, then the history;
 *   Envoyées  drafts, direct requests, published requests, the history —
 *             what needs the owner first;
 *   Validées  accepted arrangements: the actions expected, the cares under
 *             way, the coming ones, the confirmed ones, the cancelled ones.
 *             An agreement between two people, never a booking or a payment.
 *
 * Beside the list on a desktop, the calendar of the periods; a request opens
 * in place (`useHubWorkspace`). On a phone the calendar folds above the list
 * and a request keeps its own screen.
 */
export default function OwnerRequests() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const [params] = useSearchParams();
  const drafts = useDrafts();
  const words = useSearchWords();
  const [queries, setQueries] = useState<Partial<Record<RequestsTab, string>>>({});

  const proposals = proposalsReceived(state);
  const direct = requestsSent(state);
  const posts = postsPublished(state);
  const todayISO = toISODate(today());
  const postOf = (id: string) => findPost(state, id);

  /* Only what the owner can still decide (the same rule as the badge). */
  const pendingProposals = proposals.filter((p) => proposalAwaitsOwner(p, postOf(p.postId), todayISO)).length;
  const fallback: RequestsTab = pendingProposals > 0 || (direct.length === 0 && posts.length === 0) ? "received" : "sent";
  const tab = requestsTabFrom(params, fallback);
  const hub = useHubWorkspace(tab);
  const history = useHistoryDelete("owner");

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;

  const query = queries[tab] ?? "";
  const setQuery = (value: string) => setQueries((q) => ({ ...q, [tab]: value }));

  const requestTo = (r: CareRequest) => hub.hrefFor({ kind: "request", id: r.id }, `/owner/requests/${r.id}`);
  const postTo = (postId: string) => hub.hrefFor({ kind: "post", id: postId }, postPath("owner", postId));

  const directCard = (r: CareRequest, removal?: ReactNode) => <DirectCard key={`r-${r.id}`} request={r} to={requestTo(r)} side="owner" removal={removal} />;
  const postCard = (p: CarePost, removal?: ReactNode) => <PostCard key={`p-${p.id}`} post={p} to={postTo(p.id)} removal={removal} />;
  const proposalCard = (p: Proposal, removal?: ReactNode) => (
    <ProposalItem key={`pr-${p.id}`} proposal={p} post={postOf(p.postId)} to={postTo(p.postId)} side="owner" removal={removal} />
  );

  /* ---- History: what this side deleted is gone from it, for good; the
     records stay for the sitter and for what must be kept. An item open in
     the panel closes with its deletion. */
  const hidden = state.hiddenHistory;
  const removeRefs = (refs: HubRef[]) => {
    const saved = history.remove(refs);
    const open = hub.open;
    if (saved && open && refs.some((r) => r.kind === open.kind && r.id === open.id)) hub.close();
  };
  const bin = (ref: HubRef, petName: string) => (
    <RemoveFromHistory label={t("requestsHub.history.remove", { name: petName })} onConfirm={() => removeRefs([ref])} />
  );
  const requestRef = (r: CareRequest): HubRef => ({ kind: "request", id: r.id });
  const postRef = (p: CarePost): HubRef => ({ kind: "post", id: p.id });
  const proposalRef = (p: Proposal): HubRef => ({ kind: "proposal", id: p.id });
  const historyCard = (item: CareRequest | CarePost) =>
    "sitterId" in item ? directCard(item, bin(requestRef(item), item.pet.name)) : postCard(item, bin(postRef(item), item.pet.name));

  const postPeople = (p: CarePost) => state.proposals.filter((x) => x.postId === p.id).map((x) => sitterPerson(state, x.sitterId).name);
  const keepRequest = (r: CareRequest) => matchesQuery(words.request(r, "owner"), query);
  const keepPost = (p: CarePost) => matchesQuery(words.post(p, postPeople(p)), query);
  const keepProposal = (p: Proposal) => matchesQuery(words.proposal(p, postOf(p.postId), "owner"), query);

  /* ---- Reçues */
  const inbox = ownerInbox(proposals, postOf, todayISO);
  const receivedHistory = keptHistory(inbox.history, hidden, "owner", proposalRef);
  /* ---- Envoyées */
  const outbox = ownerOutbox(direct, posts, state.proposals, todayISO);
  const sentHistory = keptHistory(outbox.history, hidden, "owner", (item) => ("sitterId" in item ? requestRef(item) : postRef(item)));
  const publishedId = params.get("published");
  const livePosts = [...outbox.posts].sort((a, b) => Number(b.id === publishedId) - Number(a.id === publishedId));
  /* ---- Validées */
  const acceptedOf = (p: CarePost) => state.proposals.find((x) => x.id === p.acceptedProposalId) ?? null;
  type Item = Arrangement & { node: ReactNode; keep: boolean };
  const asItem = (a: Arrangement, node: ReactNode, keep: boolean): Item => ({ ...a, node, keep });
  const care = careOrganisation<Item>(
    [
      ...direct.filter((r) => r.status === "accepted").map((r) => asItem(requestArrangement(r, todayISO), directCard(r), keepRequest(r))),
      ...posts.filter((p) => p.status === "accepted").map((p) => asItem(postArrangement(p, acceptedOf(p), todayISO), postCard(p), keepPost(p))),
    ],
    keptHistory(
      [
        ...direct.filter((r) => r.status === "cancelled").map((r) => asItem(requestArrangement(r, todayISO), historyCard(r), keepRequest(r))),
        ...posts.filter((p) => p.status === "cancelled").map((p) => asItem(postArrangement(p, acceptedOf(p), todayISO), historyCard(p), keepPost(p))),
      ],
      hidden,
      "owner",
      (item) => item.ref,
    ),
    todayISO,
    "owner",
  );

  /* Whether a tab is empty is decided by what is still active in it (and,
     in Envoyées, the drafts) — never by its History, which is drawn under the
     empty state instead. */
  const activeCount: Record<RequestsTab, number> = {
    received: inbox.toDecide.length,
    sent: drafts.length + outbox.direct.length + outbox.posts.length,
    validated: care.actions.length + care.ongoing.length + care.upcoming.length + care.done.length,
  };
  const tabCount: Record<RequestsTab, number> = {
    received: activeCount.received + receivedHistory.length,
    sent: activeCount.sent + sentHistory.length,
    validated: activeCount.validated + care.cancelled.length,
  };
  const searchable = tabCount[tab] >= SEARCH_FROM;
  const live = searchable ? query : "";

  /* A section is drawn only when it holds something. */
  const section = (id: string, title: string, nodes: ReactNode[]) =>
    nodes.length > 0 && (
      <HubSection key={id} id={id} title={title} count={nodes.length}>
        <CardGrid>{nodes}</CardGrid>
      </HubSection>
    );
  const filtered = <T,>(items: T[], keep: (item: T) => boolean) => (live ? items.filter(keep) : items);
  /* The History of a tab — « Tout supprimer » takes all of it, whatever the
     search shows. */
  const historySection = (id: string, nodes: ReactNode[], refs: HubRef[]) =>
    nodes.length > 0 && (
      <HistorySection key={id} id={id} title={t("requestsHub.section.history")} nodes={nodes} refs={refs} history={history} onRemove={removeRefs} />
    );
  /* An empty tab: its illustration, words and action, then its History. */
  const emptyWithHistory = (empty: ReactNode, historyNode: ReactNode) => (
    <>
      {empty}
      {historyNode && <div className="hub-empty-history">{historyNode}</div>}
    </>
  );

  const entries = calendarEntries({ requests: direct, posts }, todayISO);
  const entryHref = (entry: CalendarEntry) => (entry.ref.kind === "request" ? hub.hrefFor(entry.ref, `/owner/requests/${entry.ref.id}`) : postTo(entry.ref.id));

  const anyWaiting = pendingProposals > 0 || outbox.direct.length > 0 || outbox.posts.length > 0;

  const content = (): ReactNode => {
    if (tab === "received") {
      const receivedHistorySection = historySection(
        "history",
        filtered(receivedHistory, keepProposal).map((p) => proposalCard(p, bin(proposalRef(p), postOf(p.postId)?.pet.name ?? ""))),
        receivedHistory.map(proposalRef),
      );
      if (activeCount.received === 0) {
        return emptyWithHistory(
          <RequestsEmpty
            tab="received"
            title={t("requestsHub.owner.receivedEmpty.title")}
            body={t("requestsHub.owner.receivedEmpty.body")}
            action={
              drafts[0] ? (
                <Button asChild>
                  <Link to={drafts[0].to} state={drafts[0].to.startsWith("/sitters/") ? { fromRequestDraft: true } : undefined}>
                    {t("requestsHub.empty.resumeDraft")}
                  </Link>
                </Button>
              ) : (
                <Button asChild>
                  <Link to="/?view=animals">{t("home.animals.publish")}</Link>
                </Button>
              )
            }
          />,
          receivedHistorySection,
        );
      }
      const sections = [
        section("to-decide", t("requestsHub.section.toDecide"), filtered(inbox.toDecide, keepProposal).map((p) => proposalCard(p))),
        receivedHistorySection,
      ];
      return sections.some(Boolean) ? sections : <NoResults query={live} />;
    }

    if (tab === "sent") {
      const sentHistorySection = historySection(
        "history",
        filtered(sentHistory, (item) => ("sitterId" in item ? keepRequest(item) : keepPost(item))).map(historyCard),
        sentHistory.map((item) => ("sitterId" in item ? requestRef(item) : postRef(item))),
      );
      if (activeCount.sent === 0) {
        return emptyWithHistory(
          <RequestsEmpty
            tab="sent"
            title={t("requestsHub.owner.sentEmpty.title")}
            body={t("requestsHub.owner.sentEmpty.body")}
            action={
              <Button asChild>
                <Link to="/?view=explore">{t("home.animals.find")}</Link>
              </Button>
            }
          />,
          sentHistorySection,
        );
      }
      const directSection = section("direct", t("requestsHub.owner.directTitle"), filtered(outbox.direct, keepRequest).map((r) => directCard(r)));
      const postsSection = section("posts", t("requestsHub.owner.postsTitle"), filtered(livePosts, keepPost).map((p) => postCard(p)));
      const sections = [
        publishedId && livePosts.some((p) => p.id === publishedId) ? [postsSection, directSection] : [directSection, postsSection],
        sentHistorySection,
      ].flat();
      return (
        <>
          {!live && <DraftCollection drafts={drafts} />}
          {sections.some(Boolean) ? sections : live ? <NoResults query={live} /> : null}
          <div className="mt-8 flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/">{t("requestsHub.owner.start")}</Link>
            </Button>
          </div>
        </>
      );
    }

    const pick = (items: Item[]) => filtered(items, (i) => i.keep).map((i) => i.node);
    const cancelledSection = historySection(
      "cancelled",
      pick(care.cancelled),
      care.cancelled.map((i) => i.ref),
    );
    if (activeCount.validated === 0) {
      return emptyWithHistory(
        <RequestsEmpty
          tab="validated"
          title={t("requestsHub.validatedEmpty.title")}
          body={t("requestsHub.validatedEmpty.body")}
          action={
            anyWaiting && (
              <Button type="button" onClick={() => hub.setTab(pendingProposals > 0 ? "received" : "sent")}>
                {t("requestsHub.empty.seePending")}
              </Button>
            )
          }
        />,
        cancelledSection,
      );
    }
    const sections = [
      section("actions", t("requestsHub.section.actions"), pick(care.actions)),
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
      <OwnerRequestDetail key={hub.open.id} embedded={{ id: hub.open.id, onBack: hub.close }} />
    ) : hub.open.kind === "post" ? (
      <OwnerPostDetail key={hub.open.id} embedded={{ id: hub.open.id, onBack: hub.close }} />
    ) : null);

  return (
    <>
      <Helmet>
        <title>
          {t("common.appName")} — {t("ownerRequests.title")}
        </title>
      </Helmet>
      <h1 className="sr-only">{t("ownerRequests.title")}</h1>
      <HubLayout
        tabs={
          <div className="workspace-tabs">
            <Segmented
              stretch
              idPrefix="requests"
              label={t("ownerRequests.title")}
              value={tab}
              onChange={hub.setTab}
              items={REQUEST_TABS.map((key) => ({
                key,
                label: t(`requestsHub.tabs.${key}`),
                icon: REQUEST_TAB_ICON[key],
                count: key === "received" ? pendingProposals : undefined,
                countLabel: key === "received" ? t("requestsHub.waitingCount", { count: pendingProposals }) : undefined,
              }))}
            />
          </div>
        }
        calendar={<RequestsCalendar entries={entries} hrefFor={entryHref} />}
        detail={detail}
      >
        <SegmentPanel idPrefix="requests" activeKey={tab}>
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
