import { FeedbackReveal } from "@/components/shared/Disclosure";
import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowUp, CalendarDays, Info, MapPin, UserRound } from "lucide-react";

import { CARE_ICON } from "@/components/icons/domain-icons";
import { AnimalPortrait } from "@/components/illustrations/animals";
import MessageBubble from "@/components/messages/MessageBubble";
import BackButton from "@/components/shared/BackButton";
import { TOP_BAR, TOP_BAR_ROW } from "@/components/shared/top-bar";
import EmptyState from "@/components/shared/EmptyState";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { communeWithWilaya } from "@/data/algeria";
import { parseCriteria } from "@/data/criteria";
import {
  EMPTY_CONTEXT,
  MESSAGE_MAX_LENGTH,
  newConversation,
  newConversationMessage,
  type Conversation,
  type ConversationContext,
  type ConversationSide,
} from "@/data/conversations";
import { forSharing, kindLabel } from "@/data/pets";
import { conversationWith, findConversation, findSitter, sitterCanAnswer } from "@/data/repository";
import { requestPath } from "@/data/request-draft";
import { useDraftField } from "@/hooks/use-form-draft";
import { useAppLocale } from "@/hooks/use-locale";
import { useIsWide } from "@/hooks/use-mobile";
import { useSave } from "@/hooks/use-save";
import { cn } from "@/lib/utils";
import { useDemo } from "@/state/demo/context";
import { formatDateRange, formatRelativeTime } from "@/utils/dates";
import { initialsOf } from "@/utils/format";

/**
 * ONE CONVERSATION (Nidz 1.4, step 5) — a full-screen thread, like every
 * messaging app, with the care being discussed pinned on top. From 1024 px it
 * is a pane beside the list instead (`ConversationPane`, ETHALA 1.5 D05),
 * at the same address.
 *
 * Two addresses:
 *   /messages/:id             an existing conversation;
 *   /messages/to/:sitterId    the owner's door from a profile. If a
 *                             conversation with that sitter exists, it opens;
 *                             otherwise the first message creates it, with
 *                             the brief (animal, care, dates) as its context.
 *
 * What a message is: a note kept in this browser ("Ajouter le message", never
 * "Envoyer"). The notice under the context says who, if anyone, could ever
 * read it — nobody for an example profile; the visitor's own sitter space for
 * their own profile. There is no "sent", "delivered", "seen" or typing
 * indicator anywhere: nothing here could know (design system §0.1).
 */
export default function MessageThread() {
  return <ConversationScreen />;
}

/** Everything one conversation needs, for both of its shapes: the screen of
    its own (below 1024 px) and the pane beside the list (ETHALA 1.5, D05). */
function useConversation() {
  const { t } = useTranslation();
  const { id, sitterId: toSitterId } = useParams();
  const [searchParams] = useSearchParams();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const wide = useIsWide();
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
  const otherName = side === "owner" ? (sitter?.publicName ?? "") : (existing?.ownerName ?? "");
  const answerable = sitterId ? sitterCanAnswer(state, sitterId) : false;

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

  /* The composer shrinks back once its text is gone. */
  useEffect(() => {
    if (!text && fieldRef.current) fieldRef.current.style.height = "";
  }, [text]);

  /* One conversation per owner and sitter: the profile's door opens the
     existing thread rather than a second one. */
  const redirect = toSitterId && existing ? `/messages/${existing.id}` : null;
  const missing = !sitter || Boolean(id && !existing);
  /* Writing needs an account (auth.intro says so); the detour returns here. */
  const signIn = !missing && !existing && side === "owner" && !state.account ? `/auth?next=${encodeURIComponent(`${pathname}${search}`)}` : null;

  /* The care being discussed: the conversation's own copy, or — before the
     first message — the brief the owner arrived with. */
  const context: ConversationContext = existing?.context ?? contextFromBrief(state, searchParams);
  const notice =
    side === "sitter"
      ? t("messages.thread.noticeSitter")
      : answerable
        ? t("messages.thread.noticeOwn")
        : t("messages.thread.noticeExample", { name: otherName });

  const add = () => {
    const body = text.trim();
    if (!body) {
      setError(t("messages.composer.required"));
      fieldRef.current?.focus();
      return;
    }
    const message = newConversationMessage(side, body);
    if (existing) {
      if (!save.save({ type: "addConversationMessage", id: existing.id, message })) return;
      /* Saved: the composer starts empty again without writing an empty
         draft (the same move as the clarification thread). */
      save.discard();
      setError(undefined);
      fieldRef.current?.focus();
      return;
    }
    const account = state.account;
    if (!account || !sitterId) return;
    const conversation: Conversation = newConversation({
      sitterId,
      ownerName: `${account.firstName} ${account.lastName.charAt(0).toUpperCase()}.`,
      context,
    });
    /* One write: the conversation and its first message, or neither. */
    if (
      !save.save([
        { type: "startConversation", conversation },
        { type: "addConversationMessage", id: conversation.id, message },
      ])
    )
      return;
    save.discard();
    /* The same conversation, now with an address of its own: nothing moves —
       no jump to the top, focus stays in the composer. */
    navigate(`/messages/${conversation.id}`, { replace: true, state: { inPlace: true } });
    setError(undefined);
    fieldRef.current?.focus();
  };

  return {
    redirect,
    missing,
    signIn,
    wide,
    existing,
    sitter,
    side,
    otherName,
    context,
    notice,
    messageCount,
    text,
    setText,
    error,
    setError,
    save,
    fieldRef,
    add,
  };
}

type ConversationModel = ReturnType<typeof useConversation>;

/** Below 1024 px: the conversation is a screen of its own, with its own top
    bar and composer, and no site navigation (Nidz 1.4). */
function ConversationScreen() {
  const { t } = useTranslation();
  const model = useConversation();
  const endRef = useRef<HTMLDivElement>(null);

  /* Opens at the latest message — after the shell has set the new screen at
     its top, hence the frame. */
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));
    return () => window.cancelAnimationFrame(frame);
  }, [model.messageCount]);

  if (model.redirect) return <Navigate to={model.redirect} replace />;
  if (model.signIn) return <Navigate to={model.signIn} replace />;
  if (model.missing || !model.sitter) {
    return (
      <div className="flex min-h-dvh flex-col bg-background">
        <div className={TOP_BAR}>
          <div className={TOP_BAR_ROW}>
            <BackButton fallback="/messages" label={t("messages.thread.back")} />
          </div>
        </div>
        <main className="container flex-1 pb-10 pt-2 md:pt-6">
          <div className="mx-auto max-w-[640px]">
            <EmptyState headingLevel="h1" title={t("messages.notFound.title")} body={t("messages.notFound.body")} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <ConversationTitle model={model} />
      <header className={TOP_BAR}>
        <div className={TOP_BAR_ROW}>
          <BackButton fallback="/messages" label={t("messages.thread.back")} />
          <ConversationHead model={model} level={1} />
        </div>
      </header>

      <main className="container flex-1 pb-6">
        <div className="mx-auto max-w-[640px] space-y-3 pt-1">
          <ConversationBody model={model} />
          <div ref={endRef} />
        </div>
      </main>

      <div
        className="sticky bottom-0 z-30 bg-background shadow-chrome-t"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="container pt-3">
          <div className="mx-auto max-w-[640px]">
            <Composer model={model} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** From 1024 px: the conversation beside the list, inside the shell (D05).
    The pane scrolls on its own and keeps the composer in view; the address is
    still the conversation's. */
export function ConversationPane() {
  const { t } = useTranslation();
  const model = useConversation();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [model.messageCount, model.existing?.id]);

  if (model.redirect) return <Navigate to={model.redirect} replace state={{ inPlace: true }} />;
  if (model.signIn) return <Navigate to={model.signIn} replace />;
  if (model.missing || !model.sitter) {
    return (
      <div className="surface flex h-full items-center justify-center p-6">
        <EmptyState headingLevel="h2" title={t("messages.notFound.title")} body={t("messages.notFound.body")} />
      </div>
    );
  }

  return (
    <section aria-labelledby="conversation-title" className="surface flex h-full min-h-0 flex-col overflow-hidden">
      <ConversationTitle model={model} />
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-5 py-3">
        <ConversationHead model={model} level={2} />
      </div>
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
        <ConversationBody model={model} />
      </div>
      <div className="shrink-0 border-t border-border px-5 pb-4 pt-3">
        <Composer model={model} />
      </div>
    </section>
  );
}

function ConversationTitle({ model }: { model: ConversationModel }) {
  const { t } = useTranslation();
  return (
    <Helmet>
      <title>
        {t("common.appName")} — {model.otherName}
      </title>
      <meta name="robots" content="noindex" />
    </Helmet>
  );
}

function ConversationHead({ model, level }: { model: ConversationModel; level: 1 | 2 }) {
  const { t } = useTranslation();
  const { side, otherName, sitter } = model;
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <>
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand">
        {initialsOf(otherName)}
      </span>
      <div className="min-w-0 flex-1">
        {/* The full screen's h1 sits in its top bar, outside <main>: marked so
            the shell still focuses it on arrival (Layout). */}
        <Heading
          id={level === 2 ? "conversation-title" : undefined}
          data-screen-heading={level === 1 ? "" : undefined}
          className="truncate text-name font-semibold text-foreground"
        >
          <bdi>{otherName}</bdi>
        </Heading>
        <p className="truncate text-caption text-muted-foreground">
          {side === "owner" ? t("messages.roleSitter") : t("messages.roleOwner")}
        </p>
      </div>
      {side === "owner" && sitter && (
        /* Round and icon-only below sm, like every other bar control: as a
           labelled pill it left the name "Lina…" at 320px. The accessible
           name is the same at every width. */
        <Button asChild variant="surface" size="sm" className="size-11 shrink-0 px-0 sm:w-auto sm:px-4">
          <Link to={`/sitters/${sitter.id}`} aria-label={t("messages.thread.viewProfile", { name: otherName })}>
            <UserRound className="sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">{t("search.card.viewProfile")}</span>
          </Link>
        </Button>
      )}
    </>
  );
}

function ConversationBody({ model }: { model: ConversationModel }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const { context, existing, side, sitter, notice, otherName } = model;
  if (!sitter) return null;
  const requestHref = requestPath(sitter.id, briefSearch(context));
  const CareIcon = context.careType ? CARE_ICON[context.careType] : null;
  const zone = context.communeCode ? communeWithWilaya(context.communeCode, lng) : null;

  return (
    <>
      {/* The care being discussed, as a small pass. */}
      <section aria-label={t("messages.thread.contextTitle")} className="surface p-3.5">
        <div className="flex items-center gap-3.5">
          {context.pet ? (
            <AnimalPortrait species={context.pet.species} className="size-12 shrink-0 rounded-[16%]" />
          ) : (
            <span aria-hidden="true" className="size-12 shrink-0 rounded-[16%] bg-secondary" />
          )}
          <div className="min-w-0 flex-1">
            <p className="break-words text-ui font-semibold text-foreground">
              {context.pet
                ? [context.pet.name, t(`species.${context.pet.species}`), kindLabel(context.pet, lng)]
                    .filter(Boolean)
                    .map((part, i) => (
                      <span key={i}>
                        {i > 0 && <span aria-hidden="true"> · </span>}
                        <bdi>{part}</bdi>
                      </span>
                    ))
                : t("messages.thread.contextNone")}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
              {CareIcon && context.careType && (
                <span className="inline-flex items-center gap-1">
                  <CareIcon className="size-3.5" aria-hidden="true" />
                  {t(`care.${context.careType}`)}
                </span>
              )}
              {context.dates && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  <bdi>{formatDateRange(context.dates, lng)}</bdi>
                </span>
              )}
              {zone && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  <bdi>{zone}</bdi>
                </span>
              )}
            </p>
            {existing && <p className="mt-0.5 text-caption text-muted-foreground">{t("messages.thread.contextNote")}</p>}
          </div>
        </div>
        {/* The way from a question to a request, with the same context. */}
        {side === "owner" && (
          <Button asChild className="mt-3 w-full sm:w-auto">
            <Link to={requestHref}>{t("messages.thread.request")}</Link>
          </Button>
        )}
      </section>

      {/* Who, if anyone, could ever read this — at full weight. */}
      <p className="flex items-start gap-2.5 rounded-xl bg-card p-3.5 text-sm leading-relaxed text-foreground shadow-card">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{notice}</span>
      </p>

      <ol aria-live="polite" className="space-y-3 pt-2">
        {existing?.messages.map((m) => (
          <li key={m.id}>
            <MessageBubble
              mine={m.author === side}
              author={m.author === side ? t("messages.you") : otherName}
              meta={formatRelativeTime(m.createdAt, lng)}
            >
              {m.text}
            </MessageBubble>
          </li>
        ))}
      </ol>
    </>
  );
}

function Composer({ model }: { model: ConversationModel }) {
  const { t } = useTranslation();
  const { text, setText, error, setError, save, fieldRef, add, otherName } = model;
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        add();
      }}
    >
      <DraftNotice className="mb-2 mt-0" save={save} />
      <SaveFeedback className="mb-3" save={save} onRetry={add} />
      <label htmlFor="message-field" className="mb-1.5 block px-1 text-caption font-medium text-muted-foreground">
        {t("messages.composer.label")}
      </label>
      <div className="flex items-end gap-2">
        <Textarea
          id="message-field"
          ref={fieldRef}
          dir="auto"
          rows={1}
          maxLength={MESSAGE_MAX_LENGTH}
          value={text}
          placeholder={t("messages.composer.placeholder", { name: otherName })}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "message-error" : undefined}
          className="max-h-40 min-h-12 resize-none rounded-3xl py-3"
          onChange={(e) => {
            setText(e.target.value);
            setError(undefined);
            /* Grows with the text, up to the max height. */
            e.target.style.height = "auto";
            e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="submit" size="icon" className={cn("size-12 shrink-0")} aria-label={t("messages.composer.add")}>
          <ArrowUp className="!size-5" aria-hidden="true" strokeWidth={2.5} />
        </Button>
      </div>
      <FeedbackReveal>
        {error && (
          <p id="message-error" role="alert" className="mt-2 px-1 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </FeedbackReveal>
    </form>
  );
}

/** The brief the owner arrived with, as a conversation context: the animal
    named by the brief (a copy, without its private care plan), and the care,
    dates and area from the URL or the saved need. */
function contextFromBrief(
  state: ReturnType<typeof useDemo>["state"],
  params: URLSearchParams,
): ConversationContext {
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

/** Back into the request flow with the same context. */
function briefSearch(context: ConversationContext): string {
  const params = new URLSearchParams();
  if (context.careType) params.set("care", context.careType);
  if (context.dates) {
    params.set("from", context.dates.start);
    params.set("to", context.dates.end);
  }
  if (context.pet) params.set("pet", context.pet.id);
  return params.toString();
}
