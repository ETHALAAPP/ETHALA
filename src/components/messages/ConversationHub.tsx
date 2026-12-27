import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Ban, ChevronDown, Pin, PinOff, UserRound } from "lucide-react";

import { Magnifyingglass, Mappin, Shield, Xmark } from "@/components/icons/symbols";
import Disclosure from "@/components/shared/Disclosure";
import ConfirmAction from "@/components/shared/ConfirmAction";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { placeName } from "@/data/algeria";
import { sharedMedia, type CareRef, type Conversation, type ConversationSide } from "@/data/conversations";
import type { SharedCare } from "@/data/messenger";
import { findSitter } from "@/data/repository";
import { useAction } from "@/hooks/use-action";
import { useAppLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { arriving } from "@/lib/seen-images";
import { CareOption, CarePicker } from "./care";
import { FileChip } from "./media";
import { DualAvatar, timeOf, type Party, type Topic } from "./people";

/* Which compartments were folded, for this visit. */
const folds = new Map<string, boolean>();

/**
 * THE CONVERSATION HUB (Messenger 2.0) — the person on top, always: photo,
 * name, role, what is public about them, their profile. Below, compartments
 * that appear only when they hold something real: the care the conversation
 * is about, the requests the two share, pinned messages, shared photos and
 * documents, managing the conversation, privacy and safety.
 */
export default function ConversationHub({
  conversation,
  side,
  party,
  topic,
  shared,
  onClose,
  onSearch,
  onJump,
  onOpenPhoto,
  focusCare,
  headingLevel = 2,
}: {
  conversation: Conversation;
  side: ConversationSide;
  party: Party;
  topic: Topic;
  shared: SharedCare[];
  onClose: () => void;
  onSearch: () => void;
  onJump: (messageId: string) => void;
  onOpenPhoto: (attachmentId: string) => void;
  /** Opened from « Associer une demande »: the care compartment opens. */
  focusCare: boolean;
  headingLevel?: 2 | 3;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { state } = useDemo();
  const pinAction = useAction();
  const careAction = useAction((s) => s.conversations.find((c) => c.id === conversation.id)?.care ?? null);
  const Heading = headingLevel === 2 ? "h2" : "h3";

  const sitter = party.sitterId ? findSitter(state, party.sitterId).sitter : null;
  const place = sitter ? placeName(sitter, lng) : null;
  const pinned = conversation.pins[side]
    .map((id) => conversation.messages.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .reverse();
  const media = sharedMedia(conversation.messages);
  const isPinned = Boolean(conversation.pinned[side]);
  const blocked = side === "owner" && state.blockedSitters.includes(conversation.sitterId);

  const setCare = (care: CareRef | null) => careAction.run({ type: "setConversationCare", id: conversation.id, care });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-1 pt-4">
        <Heading className="px-1 text-ui font-semibold text-muted-foreground">{t("messenger.hub.title")}</Heading>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("messenger.hub.close")}
          className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Xmark className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6">
        {/* The person, always in view at the top of the panel. */}
        <div className="flex flex-col items-center px-5 pb-5 pt-2 text-center">
          <DualAvatar party={party} size="var(--portrait-head)" />
          <p className="mt-3 text-title font-semibold text-foreground">
            <bdi>{party.name}</bdi>
          </p>
          <p className="text-sm text-muted-foreground">{party.role === "sitter" ? t("messages.roleSitter") : t("messages.roleOwner")}</p>
          {place && (
            <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Mappin className="size-3.5" aria-hidden="true" />
              <bdi>{sitter?.communeCode ? place : t("location.wilayaOnly", { name: place })}</bdi>
            </p>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {party.sitterId && side === "owner" && (
              <Link
                to={`/sitters/${party.sitterId}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-semibold text-foreground hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserRound className="size-4" aria-hidden="true" />
                {t("search.card.viewProfile")}
              </Link>
            )}
            <button
              type="button"
              onClick={onSearch}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-secondary px-4 text-sm font-semibold text-foreground hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Magnifyingglass className="size-4" aria-hidden="true" />
              {t("messenger.thread.search")}
            </button>
          </div>
        </div>

        {(shared.length > 0 || topic.care) && (
          <Fold id="care" title={t("messenger.care.title")} defaultOpen={focusCare || !topic.care} forceOpen={focusCare}>
            <p className="mb-2 px-1 text-caption text-muted-foreground">{t("messenger.care.explain")}</p>
            <CarePicker items={shared} side={side} value={topic.care ? topic.care.ref : null} onChange={setCare} />
            <SaveFeedback className="mt-2" save={careAction.save} onRetry={careAction.retry} />
          </Fold>
        )}

        {shared.length > 0 && (
          <Fold id="related" title={t("messenger.hub.related")} count={shared.length}>
            <div className="grid grid-cols-1 gap-1">
              {shared.map((item) => (
                <CareOption key={`${item.ref.kind}:${item.ref.id}`} item={item} side={side} />
              ))}
            </div>
          </Fold>
        )}

        {pinned.length > 0 && (
          <Fold id="pins" title={t("messenger.hub.pinned")} count={pinned.length}>
            <ul role="list" className="grid grid-cols-1 gap-1">
              {pinned.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onJump(m.id)}
                    className="flex w-full items-start gap-2.5 rounded-2xl px-2.5 py-2 text-start hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Pin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <bdi dir="auto" className="line-clamp-2 text-sm text-foreground">
                        {m.text || (m.attachments ?? []).map((a) => a.name).join(", ") || t("messenger.preview.share")}
                      </bdi>
                      <span className="block text-caption text-muted-foreground">
                        {m.author === side ? t("messages.you") : party.name} · {timeOf(m.createdAt, lng)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Fold>
        )}

        {media.photos.length > 0 && (
          <Fold id="photos" title={t("messenger.hub.photos")} count={media.photos.length}>
            <div className="hub-media">
              {media.photos.slice(0, 24).map(({ attachment }, i) => (
                <button key={attachment.id} type="button" onClick={() => onOpenPhoto(attachment.id)} aria-label={t("messenger.photo.open", { index: i + 1, count: media.photos.length })}>
                  {attachment.thumb && <img {...arriving(attachment.thumb, true)} src={attachment.thumb} alt="" draggable={false} />}
                </button>
              ))}
            </div>
          </Fold>
        )}

        {media.files.length > 0 && (
          <Fold id="files" title={t("messenger.hub.files")} count={media.files.length}>
            <div className="grid gap-2">
              {media.files.map(({ attachment }) => (
                <FileChip key={attachment.id} attachment={attachment} className="bubble-file w-full" />
              ))}
            </div>
          </Fold>
        )}

        <Fold id="manage" title={t("messenger.hub.manage")}>
          <button
            type="button"
            aria-pressed={isPinned}
            onClick={() => pinAction.run({ type: "pinConversation", id: conversation.id, side, at: isPinned ? null : new Date().toISOString() })}
            className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2.5 text-start text-sm font-semibold text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isPinned ? <PinOff className="size-[1.125rem]" aria-hidden="true" /> : <Pin className="size-[1.125rem]" aria-hidden="true" />}
            {isPinned ? t("messenger.hub.unpin") : t("messenger.hub.pin")}
          </button>
          <SaveFeedback className="mt-2" save={pinAction.save} onRetry={pinAction.retry} />
        </Fold>

        <Fold id="privacy" title={t("messenger.hub.privacy")} defaultOpen={false}>
          <ul role="list" className="grid gap-3 px-1 text-sm leading-relaxed text-muted-foreground">
            <li className="flex gap-2.5">
              <Shield className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t("messenger.privacy.device")}</span>
            </li>
            <li className="flex gap-2.5">
              <Shield className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t("messenger.privacy.photos")}</span>
            </li>
            <li className="flex gap-2.5">
              <Shield className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{t("messenger.privacy.health")}</span>
            </li>
          </ul>
          {side === "owner" && <BlockRow sitterId={conversation.sitterId} name={party.name} blocked={blocked} />}
        </Fold>
      </div>
    </div>
  );
}

function Fold({
  id,
  title,
  count,
  defaultOpen = true,
  forceOpen = false,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  children: ReactNode;
}) {
  const [stored, setStored] = useState(() => folds.get(id) ?? defaultOpen);
  const open = forceOpen || stored;
  const heading = useId();
  const panel = `${heading}-panel`;
  return (
    <section aria-labelledby={heading} className="hub-fold">
      <h3 id={heading}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          className="hub-fold-head"
          onClick={() => {
            folds.set(id, !open);
            setStored(!open);
          }}
        >
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {count !== undefined && <span className="text-caption font-medium text-muted-foreground">{count}</span>}
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-move motion-reduce:transition-none", open && "rotate-180")}
          />
        </button>
      </h3>
      <Disclosure id={panel} open={open}>
        <div className="px-4 pb-4">{children}</div>
      </Disclosure>
    </section>
  );
}

/** « Ne plus voir ce pet-sitter » — the existing, local block. */
function BlockRow({ sitterId, name, blocked }: { sitterId: string; name: string; blocked: boolean }) {
  const { t } = useTranslation();
  const action = useAction();
  return (
    <div className="mt-4 border-t border-border/70 pt-3">
      {blocked ? (
        <p className="px-1 text-sm text-muted-foreground">
          {t("profile.block.blocked")}{" "}
          <button
            type="button"
            className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            onClick={() => action.run({ type: "unblockSitter", id: sitterId })}
          >
            {t("settings.security.unblock")}
          </button>
        </p>
      ) : (
        <ConfirmAction
          destructive
          variant="ghost"
          className="w-full justify-start gap-3 rounded-2xl px-2.5"
          trigger={
            <>
              <Ban aria-hidden="true" />
              {t("profile.block.action")}
            </>
          }
          title={t("profile.block.title", { name })}
          body={t("profile.block.body")}
          confirm={t("profile.block.confirm")}
          onConfirm={() => action.run({ type: "blockSitter", id: sitterId })}
        />
      )}
      <SaveFeedback className="mt-2" save={action.save} onRetry={action.retry} />
    </div>
  );
}
