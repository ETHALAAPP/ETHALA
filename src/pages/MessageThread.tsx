import SearchField from "@/components/shared/SearchField";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronUp, UserRound } from "lucide-react";

import { InfoCircle, Magnifyingglass, Xmark } from "@/components/icons/symbols";
import Composer from "@/components/messages/Composer";
import ConversationHub from "@/components/messages/ConversationHub";
import MessageList from "@/components/messages/MessageList";
import { CareStrip } from "@/components/messages/care";
import { PhotoViewer } from "@/components/messages/media";
import { DualAvatar, otherParty, topicOf } from "@/components/messages/people";
import "@/components/messages/messenger.css";
import BackButton from "@/components/shared/BackButton";
import EmptyState from "@/components/shared/EmptyState";
import { SaveFeedback } from "@/components/shared/SaveFeedback";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { parseCriteria } from "@/data/criteria";
import {
  EMPTY_CONTEXT,
  newConversation,
  newConversationMessage,
  searchMessages,
  sharedMedia,
  type CareRef,
  type Conversation,
  type ConversationContext,
  type ConversationMessage,
  type ConversationSide,
} from "@/data/conversations";
import { resolveShare, sharedCare } from "@/data/messenger";
import { forSharing } from "@/data/pets";
import { publicNameOf } from "@/data/publications";
import { conversationWith, findConversation, findSitter } from "@/data/repository";
import { useAction } from "@/hooks/use-action";
import { useDraftField } from "@/hooks/use-form-draft";
import { useSave } from "@/hooks/use-save";
import { deleteMedia, putMedia } from "@/lib/media-store";
import { motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import type { Prepared } from "@/utils/media";

/**
 * ONE CONVERSATION (Messenger 2.0). Below 1024 px it is a screen of its own,
 * with its own top bar and composer; from 1024 px it is the middle of the
 * messenger surface, at the same address, beside the list — and its
 * contextual panel joins the row or slides over it (`Messages`).
 *
 * Two addresses:
 *   /messages/:id             an existing conversation;
 *   /messages/to/:sitterId    the owner's door from a profile. If a
 *                             conversation with that sitter exists, it opens;
 *                             otherwise the first message creates it, with
 *                             the brief (animal, care, dates) as its context.
 *
 * A message is kept in this browser (« Ajouter le message », never
 * « Envoyer »). No « sent », « delivered », « seen » or typing indicator
 * anywhere: nothing here could know (design system §0.1).
 */
export default function MessageThread() {
  return <ConversationScreen />;
}

/* Messages drawn at once; older ones come on request, and a search reaches
   every message whether drawn or not. */
const WINDOW = 60;

/** Everything one conversation needs, for both of its shapes. */
function useConversation() {
  const { t } = useTranslation();
  const { id, sitterId: toSitterId } = useParams();
  const [searchParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { state, dispatch } = useDemo();

  const existing = id ? findConversation(state, id) : toSitterId ? conversationWith(state, toSitterId) : null;
  const sitterId = existing?.sitterId ?? toSitterId ?? null;
  const ownSitterId = state.sitter?.profile.id ?? null;
  /* The sitter side reads a conversation only when it is addressed to its own
     profile and the visitor is in the sitter space; everything else is the
     owner's view. */
  const side: ConversationSide =
    existing && state.activeWorkspace === "sitter" && existing.sitterId === ownSitterId ? "sitter" : "owner";

  const sitter = sitterId ? findSitter(state, sitterId).sitter : null;
  const ownerName = existing?.ownerName ?? (state.account ? publicNameOf(state.account) : "");
  const pair = { sitterId: sitterId ?? "", ownerName };
  const party = otherParty(state, pair, side);

  const scope = `message-${existing?.id ?? `to-${sitterId ?? "none"}`}`;
  const [text, setText] = useDraftField<string>(scope, "text", () => "");
  const [error, setError] = useState<string>();
  const save = useSave({ scope });
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  const messageCount = existing?.messages.length ?? 0;

  /* Opening the thread marks it opened FOR THIS SPACE — view state, best
     effort, never a receipt. Again whenever the other side's message lands
     while it is open (another tab). */
  useEffect(() => {
    if (!existing) return;
    dispatch({ type: "markConversationSeen", id: existing.id, side, at: new Date().toISOString() });
  }, [existing?.id, side, messageCount, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  /* One conversation per owner and sitter: the profile's door opens the
     existing thread rather than a second one. */
  const redirect = toSitterId && existing ? `/messages/${existing.id}` : null;
  const missing = !sitter || Boolean(id && !existing);
  /* Writing needs an account (auth.intro says so); the detour returns here. */
  const signIn = !missing && !existing && side === "owner" && !state.account ? `/auth?next=${encodeURIComponent(`${pathname}${search}`)}` : null;

  /* The care being discussed: the conversation's own copy, or — before the
     first message — the brief the owner arrived with. */
  const context: ConversationContext = existing?.context ?? contextFromBrief(state, searchParams);
  const shell: Conversation = existing ?? {
    id: "",
    sitterId: sitterId ?? "",
    ownerName,
    createdAt: new Date(0).toISOString(),
    context,
    messages: [],
    seen: { owner: null, sitter: null },
    pinned: { owner: null, sitter: null },
    pins: { owner: [], sitter: [] },
    care: null,
  };
  const topic = topicOf(state, shell);
  const shared = useMemo(() => (sitterId ? sharedCare(state, pair) : []), [state, sitterId, ownerName]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Keep one message: into the existing thread, or as the first of a new one
      — the conversation and its message in one write. */
  const write = (message: ConversationMessage): boolean => {
    if (existing) return Boolean(save.save({ type: "addConversationMessage", id: existing.id, message }));
    const account = state.account;
    if (!account || !sitterId) return false;
    const conversation = newConversation({ sitterId, ownerName: publicNameOf(account), context });
    if (!save.save([{ type: "startConversation", conversation }, { type: "addConversationMessage", id: conversation.id, message }])) return false;
    /* The same conversation, now with an address of its own: nothing moves —
       no jump to the top, focus stays in the composer. */
    navigate(`/messages/${conversation.id}`, { replace: true, state: { inPlace: true } });
    return true;
  };

  const add = async (pending: Prepared[]): Promise<boolean> => {
    const body = text.trim();
    if (!body && pending.length === 0) {
      setError(t("messages.composer.required"));
      fieldRef.current?.focus();
      return false;
    }
    /* The media first: a message never points at something never kept. */
    const ids = pending.map((p) => p.attachment.id);
    if (pending.length && !(await putMedia(pending.map((p) => ({ id: p.attachment.id, blob: p.blob }))))) {
      setError(t("messenger.attach.storeFailed"));
      return false;
    }
    const message = newConversationMessage(side, body, undefined, { attachments: pending.map((p) => p.attachment) });
    if (!write(message)) {
      void deleteMedia(ids);
      return false;
    }
    /* Saved: the composer starts empty again without writing an empty draft
       (the same move as the clarification thread). */
    save.discard();
    setError(undefined);
    fieldRef.current?.focus();
    return true;
  };

  /** A shared request is a message of its own; the words being typed stay. */
  const share = (ref: CareRef) => {
    write(newConversationMessage(side, "", undefined, { share: ref }));
  };

  return {
    redirect,
    missing,
    signIn,
    existing,
    sitter,
    side,
    party,
    topic,
    shared,
    text,
    setText,
    error,
    setError,
    save,
    fieldRef,
    add,
    share,
    resolveShareFor: (ref: CareRef) => (existing ? resolveShare(state, existing, ref) : null),
    messageCount,
  };
}

type ConversationModel = ReturnType<typeof useConversation>;

/* ------------------------------------------------------------------ view */

/** The thread's own state: the targeted search, the drawn window, the open
    photo, the scroll that keeps its reading place. */
function useThreadView(model: ConversationModel, scrollRef: React.RefObject<HTMLDivElement>) {
  const [searchParams] = useSearchParams();
  const messages = useMemo(() => model.existing?.messages ?? [], [model.existing?.messages]);
  const [shown, setShown] = useState(WINDOW);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(-1);
  const [photo, setPhoto] = useState<number | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const matches = useMemo(() => searchMessages(messages, query), [messages, query]);
  const current = matchIndex >= 0 ? (matches[matchIndex]?.id ?? null) : null;
  const start = Math.max(0, messages.length - shown);
  const visible = messages.slice(start);
  const photos = useMemo(() => sharedMedia(messages).photos.map((p) => p.attachment).reverse(), [messages]);

  /* ---- reading place. Where the reader is, kept on every scroll: stuck to
     the end, or a message and its offset. A width change (the panel opening
     beside the thread, the window resized) puts them back at that place. */
  const anchor = useRef<{ bottom: true } | { id: string; offset: number }>({ bottom: true });
  const capture = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) {
      anchor.current = { bottom: true };
      return;
    }
    const top = el.getBoundingClientRect().top;
    for (const node of el.querySelectorAll<HTMLElement>("[data-message]")) {
      const rect = node.getBoundingClientRect();
      if (rect.bottom > top) {
        anchor.current = { id: node.dataset.message!, offset: rect.top - top };
        return;
      }
    }
  }, [scrollRef]);
  const restore = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const a = anchor.current;
    if ("bottom" in a) {
      el.scrollTop = el.scrollHeight;
      return;
    }
    const node = el.querySelector<HTMLElement>(`[data-message="${CSS.escape(a.id)}"]`);
    if (!node) return;
    el.scrollTop += node.getBoundingClientRect().top - el.getBoundingClientRect().top - a.offset;
  }, [scrollRef]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== width) {
        width = el.clientWidth;
        restore();
      }
    });
    observer.observe(el);
    el.addEventListener("scroll", capture, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", capture);
    };
  }, [scrollRef, capture, restore, model.existing?.id]);

  /* Opens at the latest message, and follows a new one when the reader was
     at the end — or wrote it. */
  const lastId = messages.at(-1)?.id;
  const lastMine = messages.at(-1)?.author === model.side;
  useLayoutEffect(() => {
    if ("bottom" in anchor.current || lastMine) {
      anchor.current = { bottom: true };
      const frame = window.requestAnimationFrame(restore);
      return () => window.cancelAnimationFrame(frame);
    }
  }, [lastId, lastMine, restore]);

  /* Older messages added above keep the reader where they were. */
  const loadEarlier = () => {
    capture();
    setShown((n) => n + WINDOW);
  };
  useLayoutEffect(() => {
    if (!("bottom" in anchor.current)) restore();
  }, [shown, restore]);

  /** Bring a message into view — drawing older ones if needed — and mark it. */
  const jumpTo = useCallback(
    (messageId: string) => {
      const index = messages.findIndex((m) => m.id === messageId);
      if (index < 0) return;
      const needed = messages.length - index;
      if (needed > shown) setShown(Math.ceil(needed / WINDOW) * WINDOW);
      setFlash(messageId);
      window.setTimeout(() => {
        const box = scrollRef.current;
        const node = box?.querySelector<HTMLElement>(`[data-message="${CSS.escape(messageId)}"]`);
        if (box && node) {
          /* Scroll the conversation only — scrollIntoView would move the page too. */
          const top = node.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
          box.scrollTo({
            top: top - (box.clientHeight - node.offsetHeight) / 2,
            behavior: motionReduced() ? "auto" : "smooth",
          });
        }
        window.setTimeout(capture, 400);
      }, 30);
    },
    [messages, shown, scrollRef, capture],
  );

  /* Arriving from the global search: its words, on its message. */
  const fromSearch = `${model.existing?.id}|${searchParams.get("q") ?? ""}|${searchParams.get("m") ?? ""}`;
  useEffect(() => {
    const q = searchParams.get("q");
    const m = searchParams.get("m");
    if (!q || !model.existing) return;
    setSearchOpen(true);
    setQuery(q);
    const found = searchMessages(model.existing.messages, q);
    const at = m ? found.findIndex((x) => x.id === m) : found.length - 1;
    setMatchIndex(at >= 0 ? at : found.length - 1);
    if (m) jumpTo(m);
  }, [fromSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  /* A new query starts on its latest match. */
  const changeQuery = (q: string) => {
    setQuery(q);
    const found = searchMessages(messages, q);
    setMatchIndex(found.length - 1);
    if (found.length) jumpTo(found[found.length - 1].id);
  };
  const step = (delta: number) => {
    if (!matches.length) return;
    const next = (matchIndex + delta + matches.length) % matches.length;
    setMatchIndex(next);
    jumpTo(matches[next].id);
  };
  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
    setMatchIndex(-1);
  };

  return {
    messages,
    visible,
    hasEarlier: start > 0,
    loadEarlier,
    searchOpen,
    setSearchOpen,
    query,
    changeQuery,
    matches,
    matchIndex,
    current: current ?? (searchOpen ? null : flash),
    step,
    closeSearch,
    jumpTo,
    photos,
    photo,
    setPhoto,
    openPhoto: (attachmentId: string) => {
      const i = photos.findIndex((p) => p.id === attachmentId);
      if (i >= 0) setPhoto(i);
    },
  };
}

type ThreadView = ReturnType<typeof useThreadView>;

/* ---------------------------------------------------------------- shapes */

/** Below 1024 px: the conversation is a screen of its own, on a card ground,
    with its own top bar and composer and no site navigation (Nidz 1.4). */
function ConversationScreen() {
  const { t } = useTranslation();
  const model = useConversation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const view = useThreadView(model, scrollRef);
  const [hub, setHub] = useState<"closed" | "open" | "care">("closed");

  if (model.redirect) return <Navigate to={model.redirect} replace />;
  if (model.signIn) return <Navigate to={model.signIn} replace />;
  if (model.missing || !model.sitter) {
    return (
      <div className="flex min-h-dvh flex-col">
        <div className={TOP_BAR}>
          <div className={TOP_BAR_ROW}>
            <BackButton fallback="/messages" label={t("messages.thread.back")} />
          </div>
        </div>
        <main className="container flex-1 pb-6 pt-1 md:pt-3">
          <div className="mx-auto max-w-[640px]">
            <EmptyState page headingLevel="h1" title={t("messages.notFound.title")} body={t("messages.notFound.body")} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div data-thread-screen="" className="flex h-dvh flex-col bg-card">
      <ConversationTitle model={model} />
      <header className="shrink-0">
        <div className={TOP_BAR_ROW}>
          <BackButton fallback="/messages" label={t("messages.thread.back")} />
          <ThreadHead model={model} view={view} level={1} hubOpen={hub !== "closed"} onHub={() => setHub(hub === "closed" ? "open" : "closed")} />
        </div>
        <ThreadSearchBar view={view} />
        <div className="container pb-2">
          <CareStrip topic={model.topic} side={model.side} canAssociate={Boolean(model.existing) && !model.topic.care && model.shared.length > 0} onAssociate={() => setHub("care")} />
        </div>
      </header>

      <main ref={scrollRef} className="thread-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className={cn("container pb-3", !model.messageCount && "flex min-h-full flex-col")}>
          <ThreadMessages model={model} view={view} />
        </div>
      </main>

      <div data-thread-composer="" className="shrink-0 border-t border-border/60 bg-card" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="container pt-3">
          <ThreadComposer model={model} />
        </div>
      </div>

      <PhotoViewer photos={view.photos} index={view.photo} onIndex={view.setPhoto} onClose={() => view.setPhoto(null)} />

      {model.existing && (
        <Sheet open={hub !== "closed"} onOpenChange={(open) => !open && setHub("closed")}>
          <SheetContent side="right" aria-describedby={undefined} className="w-full max-w-md p-0 sm:max-w-md [&>button:last-child]:hidden">
            <SheetTitle className="sr-only">{t("messenger.hub.title")}</SheetTitle>
            <ConversationHub
              conversation={model.existing}
              side={model.side}
              party={model.party}
              topic={model.topic}
              shared={model.shared}
              focusCare={hub === "care"}
              onClose={() => setHub("closed")}
              onSearch={() => {
                setHub("closed");
                view.setSearchOpen(true);
              }}
              onJump={(id) => {
                setHub("closed");
                view.jumpTo(id);
              }}
              onOpenPhoto={view.openPhoto}
            />
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

/**
 * From 1024 px: the conversation in the messenger surface — the middle
 * column, and the panel beside it. Returns both grid cells, so the panel can
 * be the surface's third column (wide screens) or float over this one.
 */
export function ConversationWorkspace({
  hub,
  onHub,
}: {
  hub: "closed" | "open" | "care";
  onHub: (next: "closed" | "open" | "care") => void;
}) {
  const { t } = useTranslation();
  const model = useConversation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const view = useThreadView(model, scrollRef);
  const hubRef = useRef<HTMLElement>(null);
  const infoRef = useRef<HTMLButtonElement>(null);
  const open = hub !== "closed" && Boolean(model.existing);

  /* The panel's first control takes focus when it opens; closing returns it
     to the info button. */
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) hubRef.current?.focus({ preventScroll: true });
    if (!open && wasOpen.current && hubRef.current?.contains(document.activeElement)) infoRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  if (model.redirect) return <Navigate to={model.redirect} replace state={{ inPlace: true }} />;
  if (model.signIn) return <Navigate to={model.signIn} replace />;
  if (model.missing || !model.sitter) {
    return (
      <div className="messenger-thread items-center justify-center p-6">
        <EmptyState headingLevel="h2" title={t("messages.notFound.title")} body={t("messages.notFound.body")} />
      </div>
    );
  }

  return (
    <>
      <section aria-labelledby="conversation-title" className="messenger-thread">
        <ConversationTitle model={model} />
        <div className="shrink-0 px-5 pt-3">
          <div className="flex min-h-14 items-center gap-3">
            <ThreadHead model={model} view={view} level={2} hubOpen={open} onHub={() => onHub(open ? "closed" : "open")} infoRef={infoRef} />
          </div>
        </div>
        <ThreadSearchBar view={view} />
        <div className="shrink-0 px-5 pb-2 pt-1">
          <CareStrip topic={model.topic} side={model.side} canAssociate={Boolean(model.existing) && !model.topic.care && model.shared.length > 0} onAssociate={() => onHub("care")} />
        </div>
        <div ref={scrollRef} className="thread-scroll messenger-ground min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
          <ThreadMessages model={model} view={view} />
        </div>
        <div className="shrink-0 px-5 pb-4 pt-2">
          <ThreadComposer model={model} />
        </div>
        <PhotoViewer photos={view.photos} index={view.photo} onIndex={view.setPhoto} onClose={() => view.setPhoto(null)} />
      </section>
      <aside ref={hubRef} id="conversation-hub" aria-label={t("messenger.hub.title")} className="messenger-hub outline-none" tabIndex={-1} {...(!open ? { inert: "" } : {})}>
        <div className="messenger-hub-inner">
          {model.existing && (
            <ConversationHub
              conversation={model.existing}
              side={model.side}
              party={model.party}
              topic={model.topic}
              shared={model.shared}
              focusCare={hub === "care"}
              headingLevel={3}
              onClose={() => onHub("closed")}
              onSearch={() => view.setSearchOpen(true)}
              onJump={view.jumpTo}
              onOpenPhoto={view.openPhoto}
            />
          )}
        </div>
      </aside>
    </>
  );
}

/* ---------------------------------------------------------------- pieces */

function ConversationTitle({ model }: { model: ConversationModel }) {
  const { t } = useTranslation();
  return (
    <Helmet>
      <title>
        {t("common.appName")} — {model.party.name}
      </title>
      <meta name="robots" content="noindex" />
    </Helmet>
  );
}

const HEAD_BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[expanded=true]:bg-primary-soft";

function ThreadHead({
  model,
  view,
  level,
  hubOpen,
  onHub,
  infoRef,
}: {
  model: ConversationModel;
  view: ThreadView;
  level: 1 | 2;
  hubOpen: boolean;
  onHub: () => void;
  infoRef?: React.RefObject<HTMLButtonElement>;
}) {
  const { t } = useTranslation();
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <>
      <DualAvatar party={model.party} pet={model.topic.pet} size="var(--portrait-note)" className="convo-avatar-bar" />
      <div className="min-w-0 flex-1">
        {/* The full screen's h1 sits in its top bar, outside <main>: marked so
            the shell still focuses it on arrival (Layout). */}
        <Heading id={level === 2 ? "conversation-title" : undefined} data-screen-heading={level === 1 ? "" : undefined} className="truncate text-name font-semibold text-foreground">
          <bdi>{model.party.name}</bdi>
        </Heading>
        <p className="truncate text-caption text-muted-foreground">{model.side === "owner" ? t("messages.roleSitter") : t("messages.roleOwner")}</p>
      </div>
      {/* Before the first message there are no details to open: the person's
          profile is one tap away here, then in the details. */}
      {!model.existing && model.side === "owner" && model.party.sitterId && (
        <Link to={`/sitters/${model.party.sitterId}`} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-foreground hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-[390px]:px-4">
          {/* On a narrow phone the name comes first. */}
          <UserRound className="size-5 min-[390px]:hidden" aria-hidden="true" />
          <span className="max-[389.98px]:sr-only">{t("search.card.viewProfile")}</span>
        </Link>
      )}
      {model.existing && (
        <div className="-me-2 flex shrink-0">
          <button type="button" className={HEAD_BUTTON} aria-expanded={view.searchOpen} aria-label={t("messenger.thread.search")} onClick={() => (view.searchOpen ? view.closeSearch() : view.setSearchOpen(true))}>
            <Magnifyingglass className="size-5" aria-hidden="true" />
          </button>
          <button ref={infoRef} type="button" className={HEAD_BUTTON} aria-expanded={hubOpen} aria-controls={level === 2 ? "conversation-hub" : undefined} aria-label={t("messenger.thread.info")} onClick={onHub}>
            <InfoCircle className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

function ThreadSearchBar({ view }: { view: ThreadView }) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (view.searchOpen) inputRef.current?.focus();
  }, [view.searchOpen]);
  if (!view.searchOpen) return null;
  const count = view.matches.length;
  return (
    <div className="container flex shrink-0 items-center gap-2 pb-2 pt-1 lg:px-5">
      <SearchField
        ref={inputRef}
        className="min-w-0 flex-1"
        value={view.query}
        onChange={view.changeQuery}
        clearable={false}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            view.step(e.shiftKey ? 1 : -1);
          }
          if (e.key === "Escape") {
            e.preventDefault();
            view.closeSearch();
          }
        }}
        label={t("messenger.thread.searchLabel")}
        placeholder={t("messenger.thread.searchPlaceholder")}
        describedBy="thread-search-count"
      />
      <span id="thread-search-count" role="status" className="shrink-0 text-caption tabular-nums text-muted-foreground">
        {view.query.trim() ? (count ? t("messenger.thread.matchPosition", { index: view.matchIndex + 1, count }) : t("messenger.thread.noMatch")) : ""}
      </span>
      <button type="button" disabled={count < 2} onClick={() => view.step(-1)} aria-label={t("messenger.thread.previousMatch")} className="flex size-10 items-center justify-center rounded-full hover:bg-secondary disabled:text-disabled-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronUp className="size-5" aria-hidden="true" />
      </button>
      <button type="button" disabled={count < 2} onClick={() => view.step(1)} aria-label={t("messenger.thread.nextMatch")} className="flex size-10 items-center justify-center rounded-full hover:bg-secondary disabled:text-disabled-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronDown className="size-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={view.closeSearch} aria-label={t("messenger.thread.closeSearch")} className="flex size-10 items-center justify-center rounded-full hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Xmark className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}

function ThreadMessages({ model, view }: { model: ConversationModel; view: ThreadView }) {
  const { t } = useTranslation();
  const { existing, side } = model;
  const action = useAction();
  if (!existing || existing.messages.length === 0) {
    return <FirstWords model={model} />;
  }
  return (
    <>
      {view.hasEarlier && (
        <div className="flex justify-center pt-4">
          <button type="button" onClick={view.loadEarlier} className="inline-flex min-h-11 items-center rounded-full bg-secondary px-4 text-sm font-semibold text-foreground hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {t("messenger.thread.earlier")}
          </button>
        </div>
      )}
      <MessageList
        messages={view.visible}
        side={side}
        party={model.party}
        query={view.searchOpen ? view.query : ""}
        current={view.current}
        pinned={existing.pins[side]}
        onTogglePin={(messageId, pin) => action.run({ type: "pinMessage", id: existing.id, side, messageId, pinned: pin })}
        onOpenPhoto={view.openPhoto}
        resolveShare={(m: ConversationMessage) => (m.share ? model.resolveShareFor(m.share) : null)}
      />
      <SaveFeedback className="mb-2" save={action.save} onRetry={action.retry} />
    </>
  );
}

const FIRST_QUESTIONS = ["meet", "news", "animals"] as const;

/** Nothing said yet: three questions people start with. One tap writes it in
    the field, where it is still theirs to change; nothing leaves by itself.
    Another tap changes the question, and never what the person typed. */
function FirstWords({ model }: { model: ConversationModel }) {
  const { t } = useTranslation();
  const { text, setText, setError, fieldRef } = model;
  const questions = FIRST_QUESTIONS.map((key) => t(`messenger.first.${key}`));
  const write = (question: string) => {
    const typed = questions.includes(text.trim()) ? "" : text.trim();
    const next = typed.includes(question) ? typed : [typed, question].filter(Boolean).join(" ");
    /* Written and taken to within the tap itself: a phone opens its keyboard
       only then, and what is typed next cannot meet a cursor that moves. */
    flushSync(() => {
      setText(next);
      setError(undefined);
    });
    const field = fieldRef.current;
    if (!field) return;
    field.focus();
    field.setSelectionRange(next.length, next.length);
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 160)}px`;
  };
  return (
    <div className="flex min-h-full flex-1 flex-col justify-end gap-3 py-4">
      <p id="first-words" className="text-center text-sm text-muted-foreground">{t("messenger.thread.first", { name: model.party.name })}</p>
      {model.side === "owner" && (
        <div role="group" aria-labelledby="first-words" className="flex flex-wrap justify-center gap-2">
          {questions.map((question) => (
            <button
              key={question}
              type="button"
              data-first-question=""
              onClick={() => write(question)}
              className="min-h-11 rounded-full bg-primary-soft px-4 py-2 text-sm font-medium text-foreground [text-wrap:balance] transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              {question}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ThreadComposer({ model }: { model: ConversationModel }) {
  return (
    <Composer
      otherName={model.party.name}
      text={model.text}
      setText={model.setText}
      error={model.error}
      setError={model.setError}
      save={model.save}
      fieldRef={model.fieldRef}
      onAdd={model.add}
      shareItems={model.shared}
      onShare={model.share}
      side={model.side}
    />
  );
}

/** The brief the owner arrived with, as a conversation context: the animal
    named by the brief (a copy, without its private care plan), and the care,
    dates and area from the URL or the saved need. */
function contextFromBrief(state: ReturnType<typeof useDemo>["state"], params: URLSearchParams): ConversationContext {
  const criteria = parseCriteria(params);
  const petId = params.get("pet") ?? state.need.petId;
  const pet = state.pets.find((p) => p.id === petId) ?? null;
  return {
    ...EMPTY_CONTEXT,
    pet: pet ? forSharing(pet) : null,
    careType: criteria.care ?? state.need.careType,
    dates: criteria.dates ?? state.need.dates,
    communeCode: criteria.commune ?? state.account?.communeId ?? null,
  };
}

