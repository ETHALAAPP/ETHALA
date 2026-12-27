import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Pin, PinOff } from "lucide-react";

import AnimalPicture from "@/components/illustrations/AnimalPicture";
import StatusBadge from "@/components/shared/StatusBadge";
import {
  bubblePosition,
  groupMessages,
  type ConversationAttachment,
  type ConversationMessage,
  type ConversationSide,
} from "@/data/conversations";
import type { SharedCare } from "@/data/messenger";
import { useAppLocale } from "@/hooks/use-locale";
import { formatDateRange } from "@/utils/dates";
import { arriving } from "@/lib/seen-images";
import { Highlighted } from "./ConversationList";
import { FileChip } from "./media";
import { DualAvatar, fullTimeOf, timeOf, useDayLabel, type Party } from "./people";
import { careHref, careStatusKey } from "./care";

/**
 * The messages of a conversation (Messenger 2.0): by day, then by run of one
 * author. Bubbles hug their words, the corners facing their neighbours in
 * the run are tight, the other person's face sits only at the end of their
 * run, and the time once under each run. A tap on a bubble shows its own
 * time and pins or unpins it. Who wrote and when is still said to a screen
 * reader at the start of every run.
 *
 * Nothing here says « envoyé », « distribué » or « lu »: a message is kept
 * on this device, and nothing can know more (design system §0.1).
 */
export default function MessageList({
  messages,
  side,
  party,
  query,
  current,
  pinned,
  onTogglePin,
  onOpenPhoto,
  resolveShare,
}: {
  messages: ConversationMessage[];
  side: ConversationSide;
  party: Party;
  /** The targeted search, to mark its words. */
  query: string;
  /** The match the targeted search is on. */
  current: string | null;
  pinned: string[];
  onTogglePin: ((messageId: string, pin: boolean) => void) | null;
  onOpenPhoto: (attachmentId: string) => void;
  resolveShare: (message: ConversationMessage) => SharedCare | null;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const dayLabel = useDayLabel();
  const [open, setOpen] = useState<string | null>(null);
  const days = groupMessages(messages);

  return (
    <ol aria-live="polite" aria-relevant="additions" className="pb-2">
      {days.map((day) => (
        <li key={day.day}>
          <div className="day-mark">
            <span>{dayLabel(day.day)}</span>
          </div>
          <ol>
            {day.groups.map((group) => {
              const mine = group.author === side;
              const last = group.messages.at(-1)!;
              const author = mine ? t("messages.you") : party.name;
              return (
                <li key={group.key} className="msg-group" data-mine={mine ? "" : undefined}>
                  {!mine && <DualAvatar party={party} size="var(--msg-face)" className="msg-face" />}
                  <div className="msg-stack">
                    <span className="sr-only">
                      {author}, {timeOf(group.messages[0].createdAt, lng)}
                    </span>
                    {group.messages.map((m, i) => (
                      <Message
                        key={m.id}
                        message={m}
                        mine={mine}
                        position={bubblePosition(i, group.messages.length)}
                        query={query}
                        current={current === m.id}
                        isPinned={pinned.includes(m.id)}
                        open={open === m.id}
                        onToggle={() => setOpen(open === m.id ? null : m.id)}
                        onTogglePin={onTogglePin}
                        onOpenPhoto={onOpenPhoto}
                        share={m.share ? resolveShare(m) : null}
                        side={side}
                      />
                    ))}
                    <span className="msg-meta" aria-hidden="true">
                      <time dateTime={last.createdAt}>{timeOf(last.createdAt, lng)}</time>
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ol>
  );
}

function Message({
  message,
  mine,
  position,
  query,
  current,
  isPinned,
  open,
  onToggle,
  onTogglePin,
  onOpenPhoto,
  share,
  side,
}: {
  message: ConversationMessage;
  mine: boolean;
  position: ReturnType<typeof bubblePosition>;
  query: string;
  current: boolean;
  isPinned: boolean;
  open: boolean;
  onToggle: () => void;
  onTogglePin: ((messageId: string, pin: boolean) => void) | null;
  onOpenPhoto: (attachmentId: string) => void;
  share: SharedCare | null;
  side: ConversationSide;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const photos = (message.attachments ?? []).filter((a) => a.kind === "photo");
  const files = (message.attachments ?? []).filter((a) => a.kind === "file");
  const detailId = `detail-${message.id}`;

  const toggle = () => {
    /* Selecting words to copy them is not a tap. */
    if (window.getSelection()?.toString()) return;
    onToggle();
  };

  return (
    <div id={`msg-${message.id}`} data-message={message.id} className="grid min-w-0 gap-1" style={{ justifyItems: mine ? "end" : "start" }}>
      {photos.length > 0 && <PhotoGrid photos={photos} onOpen={onOpenPhoto} />}
      {files.map((file) => (
        <FileChip key={file.id} attachment={file} />
      ))}
      {message.share && <ShareCard share={share} side={side} />}
      {message.text && (
        <div
          role="button"
          tabIndex={0}
          aria-expanded={open}
          aria-controls={open ? detailId : undefined}
          dir="auto"
          className="bubble"
          data-mine={mine ? "" : undefined}
          data-pos={position}
          data-current={current ? "" : undefined}
          onClick={toggle}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggle();
            }
          }}
        >
          {isPinned && <Pin className="me-1 inline size-3.5 -translate-y-px opacity-70" aria-label={t("messenger.pins.pinnedMark")} />}
          {query ? <Highlighted text={message.text} query={query} /> : message.text}
        </div>
      )}
      {!message.text && (
        /* A message of photos or files alone still has its details. */
        <button type="button" aria-expanded={open} onClick={onToggle} className="msg-detail msg-more underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full">
          {isPinned && <Pin className="size-3" aria-hidden="true" />}
          {t("messenger.message.details")}
        </button>
      )}
      {open && (
        <div id={detailId} className="msg-detail">
          <time dateTime={message.createdAt}>{fullTimeOf(message.createdAt, lng)}</time>
          {onTogglePin && (
            <button
              type="button"
              onClick={() => onTogglePin(message.id, !isPinned)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 font-semibold text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isPinned ? <PinOff className="size-3.5" aria-hidden="true" /> : <Pin className="size-3.5" aria-hidden="true" />}
              {isPinned ? t("messenger.pins.unpin") : t("messenger.pins.pin")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PhotoGrid({ photos, onOpen }: { photos: ConversationAttachment[]; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const shown = photos.slice(0, 4);
  const extra = photos.length - shown.length;
  return (
    <div className="bubble-photos" data-count={Math.min(photos.length, 4)}>
      {shown.map((photo, i) => (
        <button key={photo.id} type="button" onClick={() => onOpen(photo.id)} aria-label={t("messenger.photo.open", { index: i + 1, count: photos.length })}>
          {photo.thumb ? (
            <img
              {...arriving(photo.thumb, true)}
              src={photo.thumb}
              alt=""
              draggable={false}
              style={photos.length === 1 && photo.width && photo.height ? { aspectRatio: `${photo.width} / ${photo.height}` } : undefined}
            />
          ) : (
            <span className="flex h-full min-h-24 items-center justify-center text-caption text-muted-foreground">{photo.name}</span>
          )}
          {i === shown.length - 1 && extra > 0 && <span className="bubble-photos-more" aria-hidden="true">+{extra}</span>}
        </button>
      ))}
    </div>
  );
}

/** A request shared into the conversation, read live — its real status. */
export function ShareCard({ share, side }: { share: SharedCare | null; side: ConversationSide }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  if (!share) {
    return <div className="share-card text-sm text-muted-foreground">{t("messenger.share.gone")}</div>;
  }
  const record = share.kind === "request" ? share.request : share.post;
  return (
    <div className="share-card">
      <div className="flex items-center gap-3">
        <AnimalPicture species={record.pet.species} petId={record.pet.id} sizes="64px" className="size-portrait-row shrink-0 rounded-[16%]" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-ui font-semibold">
            <bdi>{record.pet.name}</bdi>
            <span aria-hidden="true"> · </span>
            {t(`care.${record.careType}`)}
          </p>
          <p className="truncate text-caption text-muted-foreground">
            {t(share.kind === "request" ? "messenger.share.direct" : "messenger.share.post")} · <bdi>{formatDateRange(record.dates, lng)}</bdi>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <StatusBadge status={careStatusKey(share, side)} />
        <Link to={careHref(share, side)} className="tap-44 inline-flex min-h-9 items-center rounded-full bg-secondary px-4 text-sm font-semibold text-foreground hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {t("messenger.care.details")}
        </Link>
      </div>
    </div>
  );
}
