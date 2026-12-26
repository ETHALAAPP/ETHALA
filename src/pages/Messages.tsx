import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import emptyArt from "@/assets/illustrations/messages/messages-empty.webp";
import ConversationList from "@/components/messages/ConversationList";
import "@/components/messages/messenger.css";
import { Button } from "@/components/ui/button";
import type { ConversationSide } from "@/data/conversations";
import { MESSAGES_PATH, NOTIFICATIONS_PATH } from "@/data/navigation";
import { conversationsOf, findConversation } from "@/data/repository";
import { useIsWide, useMediaQuery } from "@/hooks/use-mobile";
import { requestNotificationPanel } from "@/lib/notification-panel";
import { useDemo } from "@/state/demo/context";

import MessageThread, { ConversationWorkspace } from "./MessageThread";

/**
 * MESSAGES (Messenger 2.0) — the conversations of the space you are in.
 *
 * Desktop: one surface. The conversations on the left, the open one on the
 * right, and a contextual panel, closed by default, that joins the row on a
 * wide screen and slides over the conversation on a compact one. Choosing a
 * conversation never leaves the page. Phone: the list, then the conversation
 * as a screen of its own.
 *
 * Which side: the ACTIVE workspace. The owner sees the conversations they
 * started; the sitter, those addressed to their own profile. Unread means
 * only "this space has not opened it since the other side wrote" — there is
 * no read receipt anywhere: nothing here could know.
 *
 * Without any conversation, no columns: the illustration on the ground,
 * centred, with the one action that starts one. With conversations and none
 * chosen, a quiet line in the conversation's place — nothing opens by
 * itself, since opening marks a conversation read for this space.
 */
export default function Messages() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const { id, sitterId } = useParams();
  const wide = useIsWide();
  const roomy = useMediaQuery("(min-width: 1440px)");
  const navigate = useNavigate();
  const side: ConversationSide = state.activeWorkspace;
  const [params] = useSearchParams();
  const open = Boolean(id || sitterId);
  const legacyNotifications = !open && params.get("tab") === "notifications";
  const [hub, setHub] = useState<"closed" | "open" | "care">("closed");

  useEffect(() => {
    if (!legacyNotifications) return;
    if (window.matchMedia("(min-width: 768px)").matches) {
      navigate(MESSAGES_PATH, { replace: true });
      requestNotificationPanel();
    } else {
      navigate(NOTIFICATIONS_PATH, { replace: true });
    }
  }, [legacyNotifications, navigate]);

  /* Below 1024 px a conversation is a screen of its own (D05). */
  if (open && !wide) return <MessageThread />;

  const conversations = conversationsOf(state, side);
  const split = wide && (conversations.length > 0 || open);
  const paneKey = side === "owner" ? sitterId ?? findConversation(state, id)?.sitterId ?? id : id;

  return (
    <div className="container pb-10 pt-3 md:pb-16 md:pt-6 lg:pb-6">
      {!open && (
        <Helmet>
          <title>
            {t("common.appName")} — {t("messages.title")}
          </title>
          <meta name="robots" content="noindex" />
        </Helmet>
      )}
      <h1 className="sr-only">{t("messages.title")}</h1>

      {conversations.length === 0 && !open ? (
        <MessagesEmpty side={side} />
      ) : split ? (
        <div
          className="messenger mx-auto max-w-[1440px]"
          data-hub={open && hub !== "closed" && roomy ? "inline" : open && hub !== "closed" ? "overlay" : undefined}
          data-hub-mode={roomy ? "inline" : "overlay"}
        >
          <nav aria-label={t("messenger.listLabel")} className="messenger-list">
            <ConversationList conversations={conversations} side={side} selected={id ?? null} rail />
          </nav>
          {open ? (
            /* One workspace per person: choosing another row remounts it, so
               a draft, an error or a retry never follows into another
               conversation; an owner's first message (/to/:sitter → /:id)
               keeps the same person, the same pane and its focus. */
            <ConversationWorkspace key={paneKey} hub={hub} onHub={setHub} />
          ) : (
            <div className="messenger-thread messenger-ground items-center justify-center overflow-y-auto p-8 text-center">
              <ProgressiveImage preview={PREVIEW.messages} src={emptyArt} alt="" width={1100} height={788} className="messages-empty-art w-[min(22rem,80%)]" style={{ aspectRatio: "1100 / 788" }} draggable={false} />
              <p className="mt-4 text-title font-semibold text-foreground">{t("messages.pane.title")}</p>
              <p className="mt-1 max-w-[36ch] text-ui text-muted-foreground">{t("messages.pane.body")}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="mx-auto max-w-[640px]">
          <ConversationList conversations={conversations} side={side} selected={null} rail={false} />
        </div>
      )}
    </div>
  );
}

/** No conversation yet: the illustration on the ground, nothing around it. */
function MessagesEmpty({ side }: { side: ConversationSide }) {
  const { t } = useTranslation();
  return (
    <section className="messages-empty" aria-labelledby="messages-empty-title">
      <div className="flex max-w-[34rem] flex-col items-center text-center">
        <ProgressiveImage preview={PREVIEW.messages} src={emptyArt} alt="" width={1100} height={788} className="messages-empty-art w-[min(26rem,82vw)]" style={{ aspectRatio: "1100 / 788" }} draggable={false} />
        <h2 id="messages-empty-title" className="mt-4 text-title font-semibold text-foreground md:text-h2">
          {t(`messages.empty.${side}.title`)}
        </h2>
        <p className="mt-2 max-w-[38ch] text-ui text-muted-foreground">{t(`messages.empty.${side}.body`)}</p>
        {side === "owner" && (
          <Button asChild className="mt-6">
            <Link to="/search">{t("messages.empty.owner.action")}</Link>
          </Button>
        )}
      </div>
    </section>
  );
}
