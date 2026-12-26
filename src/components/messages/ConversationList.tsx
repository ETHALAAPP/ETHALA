import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { Camera, ClipboardList, FileText, Pin, PinOff } from "lucide-react";

import {
  foldText,
  lastMessage,
  matchRanges,
  previewKind,
  searchMessages,
  splitPinned,
  unreadCount,
  type Conversation,
  type ConversationMessage,
  type ConversationSide,
} from "@/data/conversations";
import { Magnifyingglass, Xmark } from "@/components/icons/symbols";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import SwipeRow from "@/components/shared/SwipeRow";
import { MESSAGES_PATH } from "@/data/navigation";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { useDemo } from "@/state/demo/context";
import { usePaneActive } from "@/components/layout/deck/pane";
import { DualAvatar, otherParty, shortWhen, topicOf, useTopicLine } from "./people";
import "./messenger.css";

/* The conversation a phone last opened from the list, so Back lands on its
   row (OWN-014). View state, this tab only. */
const LAST_OPENED = "ethala.messages.lastOpened";

/* The global search, kept for this visit: back from a conversation finds it
   as it was left. */
let rememberedQuery = "";

type Row = { conversation: Conversation; name: string; photoUrl: string | null; pet: ReturnType<typeof topicOf>["pet"]; topic: ReturnType<typeof topicOf> };

/**
 * THE CONVERSATIONS (Messenger 2.0). Pinned ones on top — compact rows on a
 * desktop, large faces on a phone — then the others by latest activity; a
 * conversation is never in both. The search finds a conversation by the
 * person's name or the animal's, and the messages that hold the words.
 */
export default function ConversationList({
  conversations,
  side,
  selected,
  rail,
}: {
  conversations: Conversation[];
  side: ConversationSide;
  selected: string | null;
  /** Inside the desktop messenger, beside the open conversation. */
  rail: boolean;
}) {
  const { t } = useTranslation();
  const { state } = useDemo();
  const navigationType = useNavigationType();
  const { pathname } = useLocation();
  const [query, setQueryState] = useState(rememberedQuery);
  const setQuery = (value: string) => {
    rememberedQuery = value;
    setQueryState(value);
  };

  /* A phone back from a conversation: focus returns to its row (OWN-014). */
  const active = usePaneActive();
  useEffect(() => {
    if (rail || !active) return;
    const last = sessionStorage.getItem(LAST_OPENED);
    sessionStorage.removeItem(LAST_OPENED);
    if (!last || navigationType !== "POP" || pathname !== MESSAGES_PATH) return;
    const frame = window.requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-conversation="${CSS.escape(last)}"]`)?.focus({ preventScroll: true }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [rail, active, navigationType, pathname]);

  const rows: Row[] = useMemo(
    () =>
      conversations.map((conversation) => {
        const party = otherParty(state, conversation, side);
        const topic = topicOf(state, conversation);
        return { conversation, name: party.name, photoUrl: party.photoUrl, pet: topic.pet, topic };
      }),
    [conversations, state, side],
  );

  const q = query.trim();
  const found = useMemo(() => {
    if (!q) return null;
    const needle = foldText(q);
    const people = rows.filter((row) =>
      [row.name, row.topic.pet?.name, row.conversation.context.pet?.name].some((v) => v && foldText(v).includes(needle)),
    );
    const messages = rows.flatMap((row) =>
      searchMessages(row.conversation.messages, q)
        .reverse()
        .map((message) => ({ row, message })),
    );
    messages.sort((a, b) => (a.message.createdAt < b.message.createdAt ? 1 : -1));
    return { people, messages };
  }, [q, rows]);

  const { pinned, recent } = useMemo(() => {
    const split = splitPinned(
      rows.map((r) => r.conversation),
      side,
    );
    const byId = new Map(rows.map((r) => [r.conversation.id, r]));
    return { pinned: split.pinned.map((c) => byId.get(c.id)!), recent: split.recent.map((c) => byId.get(c.id)!) };
  }, [rows, side]);

  /* The gesture for what « Épingler la conversation » does in its hub. */
  const pinning = useAction();
  const swipe = ({ conversation }: Row) => {
    const isPinned = Boolean(conversation.pinned[side]);
    return {
      label: isPinned ? t("messenger.pins.unpin") : t("messenger.pins.pin"),
      icon: isPinned ? PinOff : Pin,
      onAction: () => void pinning.run({ type: "pinConversation", id: conversation.id, side, at: isPinned ? null : new Date().toISOString() }),
    };
  };

  const linkProps = (id: string, extra = "") => ({
    to: `/messages/${id}${extra}`,
    "data-conversation": id,
    /* Beside the pane a choice replaces the entry and stays in place; on a
       phone it is a new screen, and Back comes back. */
    replace: rail,
    state: rail ? { inPlace: true } : undefined,
    onClick: rail ? undefined : () => sessionStorage.setItem(LAST_OPENED, id),
  });

  return (
    <div className={rail ? "flex min-h-0 flex-1 flex-col" : undefined}>
      <div className={rail ? "shrink-0 px-4 pb-2 pt-5" : "pb-3"}>
        {rail && <h2 className="mb-3 px-1 text-title font-semibold text-foreground">{t("messages.title")}</h2>}
        <GlobalSearch value={query} onChange={setQuery} />
      </div>

      <div className={rail ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4" : undefined}>
        <SaveFeedback className="mb-2" save={pinning.save} onRetry={pinning.retry} />
        {found ? (
          <SearchResults found={found} query={q} side={side} selected={selected} linkProps={linkProps} />
        ) : (
          <>
            {pinned.length > 0 &&
              (rail ? (
                <section aria-labelledby="pinned-label">
                  <h3 id="pinned-label" className="convo-label">{t("messenger.pinned")}</h3>
                  <ul role="list" className="grid grid-cols-1 gap-0.5">
                    {pinned.map((row) => (
                      <li key={row.conversation.id}>
                        <SwipeRow action={swipe(row)}>
                          <ConversationRow row={row} side={side} current={row.conversation.id === selected} compact linkProps={linkProps(row.conversation.id)} />
                        </SwipeRow>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : (
                <section aria-labelledby="pinned-label" className="mb-2">
                  <h2 id="pinned-label" className="mb-1 text-caption font-semibold text-muted-foreground">{t("messenger.pinned")}</h2>
                  <ul role="list" className="pinned-strip">
                    {pinned.map((row) => (
                      <li key={row.conversation.id}>
                        <PinnedFace row={row} side={side} linkProps={linkProps(row.conversation.id)} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            {recent.length > 0 && (
              <section aria-labelledby={pinned.length > 0 ? "recent-label" : undefined}>
                {pinned.length > 0 &&
                  (rail ? (
                    <h3 id="recent-label" className="convo-label">{t("messenger.recent")}</h3>
                  ) : (
                    <h2 id="recent-label" className="mb-1 mt-2 text-caption font-semibold text-muted-foreground">{t("messenger.recent")}</h2>
                  ))}
                <ul role="list" className={rail ? "grid grid-cols-1 gap-0.5" : "-mx-2 grid grid-cols-1 gap-0.5"}>
                  {recent.map((row) => (
                    <li key={row.conversation.id}>
                      <SwipeRow action={swipe(row)}>
                        <ConversationRow row={row} side={side} current={row.conversation.id === selected} linkProps={linkProps(row.conversation.id)} />
                      </SwipeRow>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function GlobalSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  return (
    <div role="search" className="relative">
      <Magnifyingglass aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onChange("");
          }
        }}
        aria-label={t("messenger.search.label")}
        placeholder={t("messenger.search.placeholder")}
        className="h-11 w-full rounded-full bg-card pe-11 ps-10 text-[1rem] text-foreground shadow-[inset_0_0_0_1px_hsl(var(--border)/0.6)] outline-none transition-shadow placeholder:text-tertiary focus-visible:shadow-[inset_0_0_0_1.5px_hsl(var(--primary)),0_0_0_3px_hsl(var(--ring)/0.35)] [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("messenger.search.clear")}
          className="absolute end-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <Xmark className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

type LinkProps = {
  to: string;
  "data-conversation": string;
  replace: boolean;
  state: { inPlace: boolean } | undefined;
  onClick: (() => void) | undefined;
};

function Preview({ message, side, unread }: { message: ConversationMessage | null; side: ConversationSide; unread: boolean }) {
  const { t } = useTranslation();
  if (!message) return <span className="truncate text-sm text-muted-foreground">{t("messages.noMessageYet")}</span>;
  const kind = previewKind(message);
  const Icon = kind === "photo" ? Camera : kind === "file" ? FileText : kind === "share" ? ClipboardList : null;
  return (
    <span className={`flex min-w-0 items-center gap-1 text-sm ${unread ? "font-medium text-foreground" : "text-muted-foreground"}`}>
      {message.author === side && <span className="shrink-0">{t("messages.youLabel")}</span>}
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      <bdi dir="auto" className="min-w-0 truncate">
        {kind === "text" ? message.text : kind === "share" ? t("messenger.preview.share") : t(`messenger.preview.${kind}`, { count: message.attachments?.length ?? 1 })}
      </bdi>
    </span>
  );
}

function ConversationRow({ row, side, current, compact, linkProps }: { row: Row; side: ConversationSide; current: boolean; compact?: boolean; linkProps: LinkProps }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const last = lastMessage(row.conversation);
  const unread = unreadCount(row.conversation, side);
  const topicLine = useTopicLine(row.topic);
  return (
    <Link {...linkProps} aria-current={current ? "page" : undefined} className="convo-row" data-compact={compact ? "" : undefined}>
      <DualAvatar party={row} pet={row.pet} size={compact ? "2.625rem" : "3.25rem"} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <bdi className={`min-w-0 truncate text-ui text-foreground ${unread > 0 ? "font-semibold" : "font-semibold"}`}>{row.name}</bdi>
          {last && <span className="shrink-0 text-caption text-muted-foreground">{shortWhen(last.createdAt, lng)}</span>}
        </span>
        {!compact && topicLine && <span className="block truncate text-caption text-muted-foreground"><bdi>{topicLine}</bdi></span>}
        <span className="mt-0.5 flex items-center justify-between gap-3">
          <Preview message={last} side={side} unread={unread > 0} />
          {unread > 0 && (
            <span className="convo-count">
              <span aria-hidden="true">{unread}</span>
              <span className="sr-only">{t("messages.unread", { count: unread })}</span>
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}

function PinnedFace({ row, side, linkProps }: { row: Row; side: ConversationSide; linkProps: LinkProps }) {
  const { t } = useTranslation();
  const unread = unreadCount(row.conversation, side);
  return (
    <Link {...linkProps} className="pinned-face">
      <DualAvatar party={row} pet={row.pet} size="4.25rem" />
      <bdi className={`w-full truncate text-center text-caption ${unread > 0 ? "font-semibold text-foreground" : "font-medium text-foreground"}`}>{row.name.split(" ")[0]}</bdi>
      <span className="sr-only">{row.name}</span>
      {unread > 0 && (
        <span className="convo-count">
          <span aria-hidden="true">{unread}</span>
          <span className="sr-only">{t("messages.unread", { count: unread })}</span>
        </span>
      )}
    </Link>
  );
}

/** A text with the query's occurrences marked. */
export function Highlighted({ text, query }: { text: string; query: string }) {
  const ranges = matchRanges(text, query);
  if (ranges.length === 0) return <>{text}</>;
  const parts: ReactNode[] = [];
  let at = 0;
  ranges.forEach(([s, e], i) => {
    if (s > at) parts.push(text.slice(at, s));
    parts.push(<mark key={i}>{text.slice(s, e)}</mark>);
    at = e;
  });
  if (at < text.length) parts.push(text.slice(at));
  return <>{parts}</>;
}

/** A message's words around the first match, so the match is in view. */
function snippetAround(text: string, query: string, room = 48): string {
  const [first] = matchRanges(text, query);
  if (!first || first[0] <= room) return text;
  return `…${text.slice(first[0] - room / 2)}`;
}

function SearchResults({
  found,
  query,
  side,
  selected,
  linkProps,
}: {
  found: { people: Row[]; messages: Array<{ row: Row; message: ConversationMessage }> };
  query: string;
  side: ConversationSide;
  selected: string | null;
  linkProps: (id: string, extra?: string) => LinkProps;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  if (found.people.length === 0 && found.messages.length === 0) {
    return (
      <p role="status" className="px-3 py-8 text-center text-ui text-muted-foreground">
        {t("messenger.search.none", { query })}
      </p>
    );
  }
  return (
    <div role="status" aria-live="polite" className="grid grid-cols-1 gap-2">
      {found.people.length > 0 && (
        <section aria-labelledby="found-people">
          <h3 id="found-people" className="convo-label">{t("messenger.search.conversations")}</h3>
          <ul role="list" className="grid grid-cols-1 gap-0.5">
            {found.people.map((row) => (
              <li key={row.conversation.id}>
                <ConversationRow row={row} side={side} current={row.conversation.id === selected} linkProps={linkProps(row.conversation.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {found.messages.length > 0 && (
        <section aria-labelledby="found-messages">
          <h3 id="found-messages" className="convo-label">{t("messenger.search.messages", { count: found.messages.length })}</h3>
          <ul role="list" className="grid grid-cols-1 gap-0.5">
            {found.messages.slice(0, 50).map(({ row, message }) => (
              <li key={message.id}>
                <Link
                  {...linkProps(row.conversation.id, `?q=${encodeURIComponent(query)}&m=${encodeURIComponent(message.id)}`)}
                  className="convo-row"
                  data-compact=""
                >
                  <DualAvatar party={row} pet={row.pet} size="2.625rem" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <bdi className="min-w-0 truncate text-ui font-semibold text-foreground">{row.name}</bdi>
                      <span className="shrink-0 text-caption text-muted-foreground">{shortWhen(message.createdAt, lng)}</span>
                    </span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">
                      {message.author === side && <span>{t("messages.youLabel")} </span>}
                      <bdi dir="auto">
                        <Highlighted text={message.text ? snippetAround(message.text, query) : (message.attachments ?? []).map((a) => a.name).join(", ")} query={query} />
                      </bdi>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
