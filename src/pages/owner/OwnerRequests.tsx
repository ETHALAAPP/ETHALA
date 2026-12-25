import { useState, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";

import { CardGrid, DraftCollection, HubSearch, HubSection, NoResults, RequestsEmpty } from "@/components/requests/HubParts";
import { HubLayout, useHubWorkspace } from "@/components/requests/HubLayout";
import RequestsCalendar from "@/components/requests/RequestsCalendar";
import { DirectCard, PostCard, ProposalItem, sitterPerson, useSearchWords } from "@/components/requests/relation-items";
import { useDrafts } from "@/components/requests/use-drafts";
import { REQUEST_TAB_ICON } from "@/components/shared/request-tab-icons";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { Button } from "@/components/ui/button";
import { REQUEST_TABS, WELCOME_PATH, hasSession, postPath, requestsTabFrom, type RequestsTab } from "@/data/navigation";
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

  if (!hasSession(state)) return <Navigate to={WELCOME_PATH} replace />;

  const query = queries[tab] ?? "";
  const setQuery = (value: string) => setQueries((q) => ({ ...q, [tab]: value }));

  const requestTo = (r: CareRequest) => hub.hrefFor({ kind: "request", id: r.id }, `/owner/requests/${r.id}`);
  const postTo = (postId: string) => hub.hrefFor({ kind: "post", id: postId }, postPath("owner", postId));

  const directCard = (r: CareRequest) => <DirectCard key={`r-${r.id}`} request={r} to={requestTo(r)} side="owner" />;
  const postCard = (p: CarePost) => <PostCard key={`p-${p.id}`} post={p} to={postTo(p.id)} />;
  const proposalCard = (p: Proposal) => <ProposalItem key={`pr-${p.id}`} proposal={p} post={postOf(p.postId)} to={postTo(p.postId)} side="owner" />;

  const postPeople = (p: CarePost) => state.proposals.filter((x) => x.postId === p.id).map((x) => sitterPerson(state, x.sitterId).name);
  const keepRequest = (r: CareRequest) => matchesQuery(words.request(r, "owner"), query);
  const keepPost = (p: CarePost) => matchesQuery(words.post(p, postPeople(p)), query);
  const keepProposal = (p: Proposal) => matchesQuery(words.proposal(p, postOf(p.postId), "owner"), query);

  /* ---- Reçues */
  const inbox = ownerInbox(proposals, postOf, todayISO);
  /* ---- Envoyées */
  const outbox = ownerOutbox(direct, posts, state.proposals, todayISO);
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
    [
      ...direct.filter((r) => r.status === "cancelled").map((r) => asItem(requestArrangement(r, todayISO), directCard(r), keepRequest(r))),
      ...posts.filter((p) => p.status === "cancelled").map((p) => asItem(postArrangement(p, acceptedOf(p), todayISO), postCard(p), keepPost(p))),
    ],
    todayISO,
    "owner",
  );

  const tabCount: Record<RequestsTab, number> = {
    received: proposals.length,
    sent: direct.length + posts.length,
    validated: care.actions.length + care.ongoing.length + care.upcoming.length + care.done.length + care.cancelled.length,
  };
  const searchable = tabCount[tab] >= SEARCH_FROM;
  const live = searchable ? query : "";

  /* A section is drawn only when it holds something. */
  const section = (id: string, title: string, nodes: ReactNode[], history = false) =>
    nodes.length > 0 && (
      <HubSection key={id} id={id} title={title} count={nodes.length} defaultOpen={!history}>
        <CardGrid>{nodes}</CardGrid>
      </HubSection>
    );
  const filtered = <T,>(items: T[], keep: (item: T) => boolean) => (live ? items.filter(keep) : items);

  const entries = calendarEntries({ requests: direct, posts }, todayISO);
  const entryHref = (entry: CalendarEntry) => (entry.ref.kind === "request" ? hub.hrefFor(entry.ref, `/owner/requests/${entry.ref.id}`) : postTo(entry.ref.id));

  const anyWaiting = pendingProposals > 0 || outbox.direct.length > 0 || outbox.posts.length > 0;

  const content = (): ReactNode => {
    if (tab === "received") {
      if (proposals.length === 0) {
        return (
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
          />
        );
      }
      const sections = [
        section("to-decide", t("requestsHub.section.toDecide"), filtered(inbox.toDecide, keepProposal).map(proposalCard)),
        section("history", t("requestsHub.section.history"), filtered(inbox.history, keepProposal).map(proposalCard), true),
      ];
      return sections.some(Boolean) ? sections : <NoResults query={live} />;
    }

    if (tab === "sent") {
      if (drafts.length === 0 && direct.length === 0 && posts.length === 0) {
        return (
          <RequestsEmpty
            tab="sent"
            title={t("requestsHub.owner.sentEmpty.title")}
            body={t("requestsHub.owner.sentEmpty.body")}
            action={
              <Button asChild>
                <Link to="/?view=explore">{t("home.animals.find")}</Link>
              </Button>
            }
          />
        );
      }
      const directSection = section("direct", t("requestsHub.owner.directTitle"), filtered(outbox.direct, keepRequest).map(directCard));
      const postsSection = section("posts", t("requestsHub.owner.postsTitle"), filtered(livePosts, keepPost).map(postCard));
      const historyNodes = filtered(outbox.history, (item) => ("sitterId" in item ? keepRequest(item) : keepPost(item))).map((item) =>
        "sitterId" in item ? directCard(item) : postCard(item),
      );
      const sections = [
        publishedId && livePosts.some((p) => p.id === publishedId) ? [postsSection, directSection] : [directSection, postsSection],
        section("history", t("requestsHub.section.history"), historyNodes, true),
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

    if (tabCount.validated === 0) {
      return (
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
        />
      );
    }
    const pick = (items: Item[]) => filtered(items, (i) => i.keep).map((i) => i.node);
    const sections = [
      section("actions", t("requestsHub.section.actions"), pick(care.actions)),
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
