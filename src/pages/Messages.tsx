import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from "react-router-dom";
import {
  BellRing,
  CalendarClock,
  HandHeart,
  Megaphone,
  CircleCheck,
  CircleX,
  Inbox,
  MessageCircle,
  MessageCircleQuestion,
  MessagesSquare,
} from "lucide-react";

import { AnimalPortrait } from "@/components/illustrations/animals";
import EmptyState from "@/components/shared/EmptyState";
import Segmented, { SegmentPanel } from "@/components/shared/Segmented";
import { LIST_GROUP, REGISTER_ROW } from "@/components/shared/register";
import { DemoNotice } from "@/components/shared/trust";
import { Button } from "@/components/ui/button";
import { lastMessage, unreadCount, type Conversation, type ConversationSide } from "@/data/conversations";
import { notificationsFor, type LocalNotification } from "@/data/notifications";
import { MESSAGES_PATH, MESSAGES_TABS, messagesPath, messagesTabFrom, type MessagesTab } from "@/data/navigation";
import { conversationsOf, findConversation, sitterNameFor } from "@/data/repository";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { initialsOf, isolate } from "@/utils/format";
import { formatDate, formatRelativeTime } from "@/utils/dates";

import MessageThread, { ConversationPane } from "./MessageThread";

/* The conversation a phone last opened from the list, so Back lands on its
   row (OWN-014). View state, this tab only. */
const LAST_OPENED = "ethala.messages.lastOpened";

/**
 * MESSAGES (Nidz 1.4, step 5) — the conversations of the space you are in,
 * and the notifications slot.
 *
 * Which side: the ACTIVE workspace. The owner sees the conversations they
 * started; the sitter, those addressed to their own profile. One person can
 * hold both, as with requests — that is how a conversation gets an answer in a
 * prototype with no server.
 *
 * Unread is bold plus a count in words ("2 non lus") — never colour alone —
 * and it means only "this space has not opened it since the other side wrote".
 * There is no read receipt anywhere: nothing here could know.
 *
 * THE VIEW IS IN THE ADDRESS (1.6, NAV-03): `?tab=notifications`. In 1.5 the
 * choice lived in this component's state, so opening a notification and
 * coming Back — by the thread's Back control or the browser's — landed on
 * Conversations. Switching view REPLACES the entry, so Back never walks
 * through every view the person looked at.
 */
export default function Messages() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const { id, sitterId } = useParams();
  const wide = useIsWide();
  const navigate = useNavigate();
  const side: ConversationSide = state.activeWorkspace;
  const [params, setParams] = useSearchParams();
  const open = Boolean(id || sitterId);
  /* An open conversation is a Conversations view; its address carries no tab. */
  const tab: MessagesTab = open ? "conversations" : messagesTabFrom(params);
  const setTab = (next: MessagesTab) => {
    if (open) navigate(messagesPath(next), { replace: true, state: { inPlace: true } });
    else setParams(next === "notifications" ? { tab: next } : {}, { replace: true, preventScrollReset: true });
  };

  /* Below 1024 px a conversation is a screen of its own (D05). */
  if (open && !wide) return <MessageThread />;

  const conversations = conversationsOf(state, side);
  const notifications = notificationsFor(state, side);
  /* Side by side once there is something to put beside the list — a
     conversation, or the door to a first one from a profile. */
  const split = wide && tab === "conversations" && (conversations.length > 0 || open);
  const selected = id ?? null;
  const paneKey = side === "owner" ? sitterId ?? findConversation(state, id)?.sitterId ?? id : id;

  return (
    <div className={cn("container pb-10 pt-4 md:pb-16 md:pt-8", split && "lg:pb-8 lg:pt-6")}>
      {!open && (
        <Helmet>
          <title>
            {t("common.appName")} — {t("messages.title")}
          </title>
          <meta name="robots" content="noindex" />
        </Helmet>
      )}

      <div className={cn("mx-auto", split ? "max-w-[1180px]" : "max-w-[720px]")}>
        {/* ETHALA 1.0 §7: the title and, centred under it, the two views as
            one content-wide pill — both segments the same width, so neither
            view reads as the main one. The shared control: arrow keys,
            Home / End, one tab stop, the sliding capsule. Beside an open
            conversation the pill keeps the width of a reading column rather
            than spanning the split (P05 decision 7). */}
        <h1 className="text-center text-h1 font-semibold text-foreground md:text-h1-lg">{t("messages.title")}</h1>
        <div className="mx-auto mt-4 flex max-w-[720px] justify-center">
          <Segmented
            className="inline-grid"
            stretch
            idPrefix="messages"
            label={t("messages.title")}
            value={tab}
            onChange={setTab}
            items={MESSAGES_TABS.map((key) => {
              const count = key === "conversations" ? conversations.filter((c) => unreadCount(c, side) > 0).length : notifications.length;
              return {
                key,
                label: t(`messages.tabs.${key}`),
                count,
                countLabel: t(key === "conversations" ? "messages.tabs.unreadCount" : "messages.tabs.notificationCount", { count }),
              };
            })}
          />
        </div>

        <SegmentPanel idPrefix="messages" activeKey={tab} className={split ? "mt-6" : "mt-5"}>
          {split ? (
            <div className="grid grid-cols-[21rem_minmax(0,1fr)] items-start gap-6 xl:grid-cols-[23rem_minmax(0,1fr)] xl:gap-8">
              <div className="min-w-0">
                <DemoNotice compact className="mb-4" title={t("messages.local.title")} body={t("messages.local.body")} />
                <ConversationList conversations={conversations} side={side} selected={selected} rail />
              </div>
              <div className="sticky top-[5.5rem] h-[calc(100dvh-15.5rem)] max-h-[54rem] min-h-[28rem]">
                {/* One pane per person: choosing another row remounts it, so a
                    draft, an error or a retry never follows into another
                    conversation; an owner's first message (/to/:sitter →
                    /:id) keeps the same person, the same pane and its focus. */}
                {open ? <ConversationPane key={paneKey} /> : <PanePrompt />}
              </div>
            </div>
          ) : tab === "conversations" ? (
            <>
              {/* Short, at full contrast, and only where it applies: the
                  Notifications view carries its own « nothing is sent » line. */}
              <DemoNotice compact className="mb-5" title={t("messages.local.title")} body={t("messages.local.body")} />
              <ConversationList conversations={conversations} side={side} selected={null} rail={false} />
            </>
          ) : (
            <NotificationList items={notifications} />
          )}
        </SegmentPanel>
      </div>
    </div>
  );
}

/** The pane before a conversation is chosen. Nothing opens by itself: opening
    one marks it read for this space, and that is the person's choice. */
function PanePrompt() {
  const { t } = useTranslation();
  return (
    <div className="surface flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
      <MessagesSquare className="mb-2 size-8 text-muted-foreground" aria-hidden="true" />
      <p className="text-name font-semibold text-foreground">{t("messages.pane.title")}</p>
      <p className="max-w-[36ch] text-ui text-muted-foreground">{t("messages.pane.body")}</p>
    </div>
  );
}

function ConversationList({
  conversations,
  side,
  selected,
  rail,
}: {
  conversations: Conversation[];
  side: ConversationSide;
  /** The conversation open beside the list (wide screens). */
  selected: string | null;
  /** Beside the pane: rows on the ground, the open one outlined in ink and
      named `aria-current` — the grammar of every rail in ETHALA 1.5. */
  rail: boolean;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const navigationType = useNavigationType();
  const { pathname } = useLocation();

  /* A phone back from a conversation (browser Back or the thread's own):
     focus returns to the row it was opened from (OWN-014). */
  useEffect(() => {
    if (rail) return;
    const last = sessionStorage.getItem(LAST_OPENED);
    sessionStorage.removeItem(LAST_OPENED);
    if (!last || navigationType !== "POP" || pathname !== MESSAGES_PATH) return;
    const frame = window.requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-conversation="${CSS.escape(last)}"]`)?.focus({ preventScroll: true }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [rail, navigationType, pathname]);

  if (conversations.length === 0 && rail) {
    return <p className="px-1 text-ui text-muted-foreground">{t(`messages.empty.${side}.title`)}</p>;
  }
  if (conversations.length === 0) {
    return (
      <EmptyState
        icon={MessagesSquare}
        title={t(`messages.empty.${side}.title`)}
        body={t(`messages.empty.${side}.body`)}
        action={
          side === "owner" ? (
            <Button asChild>
              <Link to="/search">{t("messages.empty.owner.action")}</Link>
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <ul role="list" className={rail ? "grid gap-1" : LIST_GROUP}>
      {conversations.map((c) => {
        const name = side === "owner" ? sitterNameFor(state, c.sitterId) : c.ownerName;
        const last = lastMessage(c);
        const unread = unreadCount(c, side);
        const mine = last?.author === side;
        const preview = last ? last.text : t("messages.noMessageYet");
        const current = c.id === selected;
        return (
          <li key={c.id}>
            <Link
              to={`/messages/${c.id}`}
              data-conversation={c.id}
              /* Beside the pane a choice replaces the entry and stays in
                 place; on a phone it is a new screen, and Back comes back. */
              replace={rail}
              state={rail ? { inPlace: true } : undefined}
              aria-current={current ? "page" : undefined}
              onClick={rail ? undefined : () => sessionStorage.setItem(LAST_OPENED, c.id)}
              className={cn(
                REGISTER_ROW,
                rail && "rounded-2xl hover:bg-card/60",
                current && "bg-card shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))] hover:bg-card",
              )}
            >
              {/* The person, with the animal the conversation is about tucked
                  against their initial. */}
              <span aria-hidden="true" className="relative shrink-0">
                <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-lg font-semibold text-brand">
                  {initialsOf(name)}
                </span>
                {c.context.pet && (
                  <AnimalPortrait
                    species={c.context.pet.species}
                    className="absolute -bottom-1 -end-1 size-6 rounded-full ring-2 ring-card"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <bdi className={cn("min-w-0 break-words text-ui text-foreground", unread > 0 ? "font-bold" : "font-semibold")}>
                    {name}
                  </bdi>
                  {last && (
                    <span className="shrink-0 text-caption text-muted-foreground">{formatRelativeTime(last.createdAt, lng)}</span>
                  )}
                </span>
                {/* The unread pill drops under the preview rather than leave it
                    a sliver: in Arabic ("رسالة غير مقروءة") the pill alone
                    took half the row at 320px. */}
                <span className="mt-0.5 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  {/* The "Vous :" prefix and the message are isolated apart, so a
                      French note inside Arabic clips at ITS end. Two lines, not
                      one: beside the unread pill at 320px a one-line preview
                      was "Bonjour Lina, av…". Still a preview — the thread
                      holds the message. */}
                  <span className={cn("flex min-w-[7rem] flex-1 items-baseline gap-1 text-sm", unread > 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {mine && <span className="shrink-0">{t("messages.youLabel")}</span>}
                    <bdi dir="auto" className="line-clamp-2 min-w-0 break-words">
                      {preview}
                    </bdi>
                  </span>
                  {unread > 0 && (
                    <span className="shrink-0 rounded-full bg-foreground px-2 py-0.5 text-xs font-bold text-background">
                      {t("messages.unread", { count: unread })}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const NOTIFICATION_ICON: Record<LocalNotification["kind"], typeof Inbox> = {
  message: MessageCircle,
  question: MessageCircleQuestion,
  incoming: Inbox,
  decision: CircleCheck,
  proposal: HandHeart,
  proposalDecision: CircleCheck,
  cancelled: CircleX,
  reminder: CalendarClock,
  opportunities: Megaphone,
};

function NotificationList({ items }: { items: LocalNotification[] }) {
  const { t } = useTranslation();
  const lng = useAppLocale();

  return (
    <>
      <p className="mb-3 flex items-start gap-2 px-1 text-sm text-muted-foreground">
        <BellRing className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          {t("notifications.note")}{" "}
          <Link to="/settings/notifications" className="font-semibold text-primary underline underline-offset-4">
            {t("notifications.preferences")}
          </Link>
        </span>
      </p>
      {items.length === 0 ? (
        <EmptyState icon={BellRing} title={t("notifications.empty.title")} body={t("notifications.empty.body")} />
      ) : (
        <ul role="list" className={LIST_GROUP}>
          {items.map((n) => {
            const Icon = n.tone === "positive" ? CircleCheck : n.tone === "ended" ? CircleX : NOTIFICATION_ICON[n.kind];
            /* People's and animals' names are isolated: a Latin name inside
               an Arabic sentence (or the reverse) keeps its own direction
               and never reorders the words around it. */
            const named = Object.fromEntries(
              Object.entries(n.text.values).map(([k, v]) => [k, typeof v === "string" && (k === "name" || k === "pet") ? isolate(v) : v]),
            );
            const values = n.kind === "reminder" ? { ...named, date: formatDate(String(n.text.values.date), lng) } : named;
            return (
              <li key={n.id}>
                <Link to={n.to} className={REGISTER_ROW}>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-full",
                      n.tone === "positive" ? "bg-success/10 text-success" : n.tone === "ended" ? "bg-secondary text-muted-foreground" : "bg-primary-soft text-primary",
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-ui font-medium text-foreground">{t(n.text.key, values)}</span>
                    <span className="mt-0.5 block text-caption text-muted-foreground">
                      {n.kind === "opportunities" || n.kind === "reminder" ? t("notifications.today") : formatRelativeTime(n.at, lng)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
