import { useEffect, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp, Camera, ClipboardList, FileText, Image as ImageIcon, Plus } from "lucide-react";

import { Xmark } from "@/components/icons/symbols";
import { FeedbackReveal } from "@/components/shared/Disclosure";
import { DraftNotice, SaveFeedback } from "@/components/shared/SaveFeedback";
import { Button } from "@/components/ui/button";
import { ATTACHMENTS_MAX, MESSAGE_MAX_LENGTH, type CareRef, type ConversationSide } from "@/data/conversations";
import type { SharedCare } from "@/data/messenger";
import type { SaveController } from "@/hooks/use-save";
import { useAppLocale } from "@/hooks/use-locale";
import { arriving } from "@/lib/seen-images";
import { cn } from "@/lib/utils";
import { FILE_ACCEPT, formatBytes, PHOTO_ACCEPT, prepareFile, preparePhoto, type Prepared, type PrepareFailure } from "@/utils/media";
import { CareOption } from "./care";

/**
 * THE COMPOSER (Messenger 2.0): « + », the field, « Ajouter ». The « + » opens
 * only what works: photos from the gallery, the camera, files, and sharing a
 * request the two people really share. It folds back once used.
 *
 * Photos are reduced on the device as they are chosen (`utils/media.ts`), so
 * the tray previews exactly what will be kept; each can be removed before
 * adding. The typed words are the optional comment and keep their draft
 * (`useDraftField`); chosen attachments are not drafted — a draft never holds
 * an object URL — and say so nowhere because they vanish only with the screen.
 * No microphone, voice, video or quick replies.
 */
export default function Composer({
  otherName,
  text,
  setText,
  error,
  setError,
  save,
  fieldRef,
  onAdd,
  shareItems,
  onShare,
  side,
}: {
  otherName: string;
  text: string;
  setText: (value: string) => void;
  error: string | undefined;
  setError: (value: string | undefined) => void;
  save: SaveController;
  fieldRef: RefObject<HTMLTextAreaElement>;
  /** Resolves true once everything is kept. */
  onAdd: (attachments: Prepared[]) => Promise<boolean>;
  shareItems: SharedCare[];
  onShare: (ref: CareRef) => void;
  side: ConversationSide;
}) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const [menu, setMenu] = useState<"closed" | "main" | "share">("closed");
  const [pending, setPending] = useState<Prepared[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  /* Previews are live object URLs: revoked when removed and on leaving. */
  useEffect(() => () => pendingRef.current.forEach((p) => p.preview && URL.revokeObjectURL(p.preview)), []);

  /* The composer shrinks back once its text is gone. */
  useEffect(() => {
    if (!text && fieldRef.current) fieldRef.current.style.height = "";
  }, [text, fieldRef]);

  /* The menu closes on a click outside it or on Escape, focus back on « + ». */
  useEffect(() => {
    if (menu === "closed") return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !plusRef.current?.contains(e.target as Node)) setMenu("closed");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu("closed");
        plusRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    menuRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const choose = (input: RefObject<HTMLInputElement>) => {
    setMenu("closed");
    input.current?.click();
  };

  const failureText = (reason: PrepareFailure) => t(`messenger.attach.refused.${reason}`);

  const take = async (files: FileList | null, as: "photo" | "file") => {
    if (!files || files.length === 0) return;
    const room = ATTACHMENTS_MAX - pending.length;
    const list = Array.from(files).slice(0, Math.max(0, room));
    const refusals: string[] = [];
    if (files.length > room) refusals.push(t("messenger.attach.tooMany", { count: ATTACHMENTS_MAX }));
    const prepared: Prepared[] = [];
    for (const file of list) {
      const result = as === "photo" ? await preparePhoto(file) : await prepareFile(file);
      if (typeof result === "string") refusals.push(`${file.name} — ${failureText(result)}`);
      else prepared.push(result);
    }
    setPending((current) => [...current, ...prepared]);
    setNotice(refusals.length ? refusals.join(" ") : null);
    setError(undefined);
    fieldRef.current?.focus();
  };

  const remove = (id: string) => {
    setPending((current) => {
      const gone = current.find((p) => p.attachment.id === id);
      if (gone?.preview) URL.revokeObjectURL(gone.preview);
      return current.filter((p) => p.attachment.id !== id);
    });
    fieldRef.current?.focus();
  };

  const submit = async () => {
    if (busy) return;
    if (!text.trim() && pending.length === 0) {
      setError(t("messages.composer.required"));
      fieldRef.current?.focus();
      return;
    }
    setBusy(true);
    const ok = await onAdd(pending);
    setBusy(false);
    if (ok) {
      pending.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
      setPending([]);
      setNotice(null);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <DraftNotice className="mb-2 mt-0" save={save} />
      <SaveFeedback className="mb-3" save={save} onRetry={() => void submit()} />

      {pending.length > 0 && (
        <ul role="list" aria-label={t("messenger.attach.tray")} className="tray">
          {pending.map((p) => (
            <li key={p.attachment.id} className="tray-item">
              {p.attachment.kind === "photo" ? (
                <img {...arriving(p.preview ?? p.attachment.thumb)} src={p.preview ?? p.attachment.thumb} alt={p.attachment.name} className="tray-photo" />
              ) : (
                <span className="tray-file">
                  <FileText className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0">
                    <bdi dir="auto" className="block truncate text-caption font-semibold text-foreground">{p.attachment.name}</bdi>
                    <span className="block text-caption text-muted-foreground">{formatBytes(p.attachment.size, lng)}</span>
                  </span>
                </span>
              )}
              <button type="button" className="tray-remove" onClick={() => remove(p.attachment.id)} aria-label={t("messenger.attach.remove", { name: p.attachment.name })}>
                <Xmark className="size-3.5" aria-hidden="true" strokeWidth={3} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <label htmlFor="message-field" className="sr-only">
        {t("messages.composer.label")}
      </label>
      <div className="flex items-end gap-2">
        <div className="relative shrink-0">
          <button
            ref={plusRef}
            type="button"
            aria-haspopup="menu"
            aria-expanded={menu !== "closed"}
            aria-label={t("messenger.attach.open")}
            onClick={() => setMenu(menu === "closed" ? "main" : "closed")}
            className="composer-plus flex size-[2.875rem] items-center justify-center rounded-full bg-secondary text-foreground hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95"
          >
            <Plus className="size-5" aria-hidden="true" strokeWidth={2.25} />
          </button>
          {menu === "main" && (
            <div ref={menuRef} role="menu" aria-label={t("messenger.attach.open")} className="composer-menu">
              <MenuItem icon={ImageIcon} label={t("messenger.attach.photos")} onClick={() => choose(photoInput)} />
              <MenuItem icon={Camera} label={t("messenger.attach.camera")} onClick={() => choose(cameraInput)} />
              <MenuItem icon={FileText} label={t("messenger.attach.files")} onClick={() => choose(fileInput)} />
              {shareItems.length > 0 && <MenuItem icon={ClipboardList} label={t("messenger.attach.share")} onClick={() => setMenu("share")} />}
            </div>
          )}
          {menu === "share" && (
            <div ref={menuRef} role="menu" aria-label={t("messenger.attach.share")} className="composer-menu w-[min(22rem,calc(100vw-2rem))]">
              <p className="px-2.5 pb-1 pt-2 text-caption font-semibold text-muted-foreground">{t("messenger.attach.shareTitle")}</p>
              {shareItems.map((item) => (
                <div key={`${item.ref.kind}:${item.ref.id}`} role="none">
                  <CareOption
                    item={item}
                    side={side}
                    onSelect={() => {
                      setMenu("closed");
                      onShare(item.ref);
                      fieldRef.current?.focus();
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="field field-soft composer-field">
          <textarea
            id="message-field"
            ref={fieldRef}
            dir="auto"
            rows={1}
            maxLength={MESSAGE_MAX_LENGTH}
            value={text}
            placeholder={pending.length > 0 ? t("messenger.attach.comment") : t("messages.composer.placeholder", { name: otherName })}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "message-error" : notice ? "message-notice" : undefined}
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
                void submit();
              }
            }}
          />
        </div>

        <Button type="submit" size="icon" disabled={busy} className={cn("size-[2.875rem] shrink-0")} aria-label={t("messages.composer.add")}>
          <ArrowUp className="!size-5" aria-hidden="true" strokeWidth={2.5} />
        </Button>
      </div>

      {/* Never a video: the pickers accept pictures and documents only. */}
      <input ref={photoInput} type="file" accept={PHOTO_ACCEPT} multiple hidden onChange={(e) => { void take(e.target.files, "photo"); e.target.value = ""; }} />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void take(e.target.files, "photo"); e.target.value = ""; }} />
      <input ref={fileInput} type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => { void take(e.target.files, "file"); e.target.value = ""; }} />

      <FeedbackReveal>
        {error && (
          <p id="message-error" role="alert" className="mt-2 px-1 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </FeedbackReveal>
      <FeedbackReveal>
        {notice && (
          <p id="message-notice" role="status" className="mt-2 px-1 text-sm text-muted-foreground">
            {notice}
          </p>
        )}
      </FeedbackReveal>
    </form>
  );
}

function MenuItem({ icon: Icon, label, onClick }: { icon: typeof Camera; label: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="composer-menu-item">
      <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary" aria-hidden="true">
        <Icon className="size-4" />
      </span>
      {label}
    </button>
  );
}
