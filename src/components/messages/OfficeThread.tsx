import { useContext, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { BubbleLeft } from "@/components/icons/symbols";
import { Button } from "@/components/ui/button";
import { getDemoAdmin } from "@/data/admins";
import { foldText, newConversationMessage } from "@/data/conversations";
import { OFFICE_PATH, localId, unread, type Reference } from "@/data/office";
import { useSave } from "@/hooks/use-save";
import { deleteMedia, putMedia } from "@/utils/media";
import { useDemo } from "@/state/demo/context";
import type { Prepared } from "@/utils/media";
import Composer from "./Composer";
import MessageBubble from "./MessageBubble";
import { FileChip, PhotoViewer } from "./media";
import { MessageDrafts } from "./office-drafts";
import "./messenger.css";

export function OfficeLink() {
  const { t } = useTranslation();
  const { state } = useDemo();
  const accountId = localId(state.account);
  if (!accountId || !state.signedIn) return null;
  const thread = state.office[accountId];
  const last = thread?.messages.at(-1);
  return (
    <Link to={OFFICE_PATH} className="flex min-h-16 shrink-0 items-center gap-3 border-b border-border p-3 text-sm hover:bg-secondary">
      <BubbleLeft className="size-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <strong>{t("ops.office")}</strong>
        <bdi className="block truncate text-muted-foreground">{last?.text || last?.attachments?.[0]?.name || t("ops.local")}</bdi>
      </span>
      {unread(thread) > 0 && <strong className="rounded-full bg-primary px-2 text-primary-foreground">{unread(thread)}</strong>}
    </Link>
  );
}

export default function OfficeThread({
  accountId,
  name,
  adminId = null,
  reference,
  back,
}: {
  accountId: string;
  name: string;
  adminId?: string | null;
  reference?: Reference;
  back?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { state, dispatch } = useDemo();
  const drafts = useContext(MessageDrafts);
  const draftKey = JSON.stringify([adminId, accountId]);
  const [text, setText] = useState(() => drafts.get(draftKey) ?? "");
  const [error, setError] = useState<string>();
  const edit = (v: string) => {
    if (v) drafts.set(draftKey, v);
    else drafts.delete(draftKey);
    if (drafts.size > 100) drafts.delete(drafts.keys().next().value!);
    setText(v);
  };
  const key = draftKey + ":view";
  const cached = useRef(drafts.get(key));
  const initial = cached.current ? JSON.parse(cached.current) : null;
  const [limit, more] = useState<number>(initial?.limit ?? 30);
  const [query, search] = useState<string>(initial?.query ?? "");
  const [photo, view] = useState<number | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const save = useSave();
  const messages = state.office[accountId]?.messages ?? [];
  const count = messages.length;
  const visible = query ? messages.filter((m) => foldText(m.text).includes(foldText(query))) : messages;
  const page = visible.slice(-limit);
  const photos = page.flatMap((m) => m.attachments?.filter((a) => a.kind === "photo") ?? []);
  let context = reference;
  for (let i = count - 1; !context && i >= 0; i--) context = messages[i].context;
  const other = adminId ? name : t("ops.office");
  const last = useRef<number>();
  const prepend = useRef<number>();
  useLayoutEffect(() => {
    const node = feed.current;
    if (!node) return;
    if (last.current !== count) {
      if (count) dispatch({ type: "officeOpen", accountId, adminId });
      const previous = cached.current && JSON.parse(cached.current);
      node.scrollTop = last.current === undefined && previous?.count === count ? previous.scroll : node.scrollHeight;
    } else if (prepend.current !== undefined) node.scrollTop = node.scrollHeight - prepend.current;
    last.current = count;
    prepend.current = undefined;
    return () => {
      drafts.delete(key);
      drafts.set(key, JSON.stringify({ query, limit, scroll: node.scrollTop, count }));
      if (drafts.size > 100) drafts.delete(drafts.keys().next().value!);
    };
  }, [count, accountId, adminId, dispatch, drafts, key, query, limit]);

  const add = async (pending: Prepared[]) => {
    if (pending.length && !(await putMedia(pending.map((p) => ({ id: p.attachment.id, blob: p.blob }))))) {
      setError(t("messenger.attach.storeFailed"));
      return false;
    }
    const { id, createdAt, attachments } = newConversationMessage("owner", text, undefined, {
      attachments: pending.map((p) => p.attachment),
    });
    const result = save.save((base) =>
      !adminId && (!base.signedIn || localId(base.account) !== accountId)
        ? null
        : {
            type: "officeSend",
            accountId,
            message: { id, createdAt, text, attachments, adminId, context: adminId ? reference : undefined },
          },
    );
    if (!result?.office[accountId]?.messages.some((m) => m.id === id)) {
      void deleteMedia(pending.map((p) => p.attachment.id));
      return false;
    }
    drafts.delete(draftKey);
    setText("");
    setError(undefined);
    search("");
    input.current?.focus();
    return true;
  };
  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        {back && (
          <Button size="sm" variant="ghost" onClick={back}>
            {t("common.back")}
          </Button>
        )}
        <h2 className="min-w-0 break-words font-semibold">
          <bdi>{other}</bdi>
        </h2>
      </div>
      <p className="my-1 text-caption text-muted-foreground">{t("ops.local")}</p>
      {adminId && (
        <details open={Boolean(reference)} className="mb-2 text-sm">
          <summary className="cursor-pointer py-2">
            {t("ops.context")} · <bdi>{name}</bdi>
          </summary>
          <p className="break-all"><bdi>{accountId}</bdi></p>
          {context && (
            <p className="break-all">
              {t(`ops.ref.${context.kind}`)} · <bdi>{context.id}</bdi>
            </p>
          )}
        </details>
      )}
      {count > 0 && (
        <input
          type="search"
          className="min-h-11 rounded-xl bg-secondary px-3 text-sm"
          aria-label={t("ops.search")}
          placeholder={t("ops.search")}
          value={query}
          onChange={(e) => {
            search(e.target.value);
            more(30);
          }}
        />
      )}
      <div ref={feed} className="my-2 flex-1 space-y-3 overflow-auto overscroll-contain py-3 [overflow-wrap:anywhere]">
        {limit < visible.length && (
          <Button
            variant="ghost"
            onClick={() => {
              const node = feed.current;
              if (node) prepend.current = node.scrollHeight - node.scrollTop;
              more(limit + 30);
            }}
          >
            {t("ops.older")}
          </Button>
        )}
        {page.map((m) => (
          <MessageBubble
            key={m.id}
            mine={Boolean(m.adminId) === Boolean(adminId)}
            author={m.adminId ? (adminId ? (getDemoAdmin(m.adminId)?.name ?? t("ops.office")) : t("ops.office")) : name}
            meta={new Date(m.createdAt).toLocaleString(i18n.language)}
          >
            {adminId && m.context && (
              <p className="text-caption">
                {t(`ops.ref.${m.context.kind}`)} · {m.context.id}
              </p>
            )}
            {m.attachments?.map((a) =>
              a.kind === "photo" ? (
                <button className="block" key={a.id} onClick={() => view(photos.indexOf(a))}>
                  <img className="max-h-36 rounded-lg" loading="lazy" alt={a.name} src={a.thumb} />
                </button>
              ) : (
                <FileChip key={a.id} attachment={a} />
              ),
            )}
            <span dir="auto">{m.text}</span>
          </MessageBubble>
        ))}
      </div>
      <PhotoViewer photos={photos} index={photo} onIndex={view} onClose={() => view(null)} />
      {adminId && (
        <select
          aria-label={t("desk.templates")}
          className="mx-2 min-h-11 min-w-0 rounded-xl bg-secondary px-3 text-sm"
          value=""
          onChange={(e) => {
            edit([text, t(`desk.reply.${e.target.value}`)].filter(Boolean).join("\n"));
            input.current?.focus();
          }}
        >
          <option value="" disabled>
            {t("desk.templates")}
          </option>
          {["received", "more", "safety"].map((key) => (
            <option key={key} value={key}>
              {t(`desk.topic.${key}`)}
            </option>
          ))}
        </select>
      )}
      <Composer
        otherName={other}
        fieldRef={input}
        side="owner"
        text={text}
        setText={edit}
        save={save}
        error={error}
        setError={setError}
        onAdd={add}
        shareItems={[]}
        onShare={() => {}}
      />
    </section>
  );
}
