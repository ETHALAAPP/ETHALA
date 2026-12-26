import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Download, FileText } from "lucide-react";

import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { Xmark } from "@/components/icons/symbols";
import type { ConversationAttachment } from "@/data/conversations";
import { useAppLocale } from "@/hooks/use-locale";
import { getMedia } from "@/lib/media-store";
import { formatBytes } from "@/utils/media";

/* Opening what a conversation holds: a photo full screen (its reduced copy,
   read from this browser's media store — the thumbnail when that copy is
   not on this device, said so), a file downloaded from the same store. */

/** An object URL for a stored blob, revoked when no longer shown. */
export function useMediaUrl(id: string | null): { url: string | null; missing: boolean } {
  const [state, setState] = useState<{ id: string | null; url: string | null; missing: boolean }>({ id: null, url: null, missing: false });
  useEffect(() => {
    if (!id) return;
    let live = true;
    let url: string | null = null;
    void getMedia(id).then((blob) => {
      if (!live) return;
      if (blob) {
        url = URL.createObjectURL(blob);
        setState({ id, url, missing: false });
      } else {
        setState({ id, url: null, missing: true });
      }
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return state.id === id ? { url: state.url, missing: state.missing } : { url: null, missing: false };
}

export function PhotoViewer({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: ConversationAttachment[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const open = index !== null && photos.length > 0;
  const current = open ? photos[Math.min(index, photos.length - 1)] : null;
  const { url, missing } = useMediaUrl(current?.id ?? null);
  const many = photos.length > 1;
  const go = (delta: number) => index !== null && onIndex((index + delta + photos.length) % photos.length);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col text-white outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          onKeyDown={(e) => {
            if (!many) return;
            const rtl = document.documentElement.dir === "rtl";
            if (e.key === "ArrowRight") go(rtl ? -1 : 1);
            if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
          }}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 p-3" style={{ paddingTop: "max(.75rem, env(safe-area-inset-top))" }}>
            <DialogPrimitive.Title className="min-w-0 truncate px-2 text-sm font-medium text-white/85">
              {many && index !== null ? t("messenger.viewer.position", { index: index + 1, count: photos.length }) : t("messenger.viewer.title")}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">{current?.name}</DialogPrimitive.Description>
            <DialogPrimitive.Close className="flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" aria-label={t("messenger.viewer.close")}>
              <Xmark className="size-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4">
            {current && (
              <ProgressiveImage
                key={current.id}
                /* Its own small copy holds the place while the photograph opens. */
                preview={url ? current.thumb : null}
                src={url ?? current.thumb}
                alt={current.name}
                className="max-h-full max-w-full select-none rounded-lg object-contain"
                draggable={false}
              />
            )}
            {many && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={t("messenger.viewer.previous")} className="absolute start-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <ChevronLeft className="size-6 rtl:rotate-180" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t("messenger.viewer.next")} className="absolute end-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                  <ChevronRight className="size-6 rtl:rotate-180" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          {missing && (
            <p className="shrink-0 px-4 pb-6 text-center text-sm text-white/75" style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}>
              {t("messenger.viewer.missing")}
            </p>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** A file: its name, its weight, and a download from this device. */
export function FileChip({ attachment, className }: { attachment: ConversationAttachment; className?: string }) {
  const { t } = useTranslation();
  const lng = useAppLocale();
  const [missing, setMissing] = useState(false);
  const download = async () => {
    const blob = await getMedia(attachment.id);
    if (!blob) {
      setMissing(true);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className={className ?? "bubble-file"}>
      <span className="bubble-file-icon" aria-hidden="true">
        <FileText className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <bdi dir="auto" className="block truncate text-sm font-semibold">{attachment.name}</bdi>
        <span className="block text-caption opacity-75">{missing ? t("messenger.file.missing") : formatBytes(attachment.size, lng)}</span>
      </span>
      <button
        type="button"
        onClick={download}
        disabled={missing}
        aria-label={t("messenger.file.download", { name: attachment.name })}
        className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:text-disabled-foreground"
      >
        <Download className="size-[1.125rem]" aria-hidden="true" />
      </button>
    </div>
  );
}
