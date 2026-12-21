import { useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLayoutGlide } from "@/hooks/use-layout-glide";
import { useMediaQuery } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

/**
 * The sheet every explore screen uses (ETHALA 1.0 §4): « Filtres » and the
 * place, for owners and sitters alike — a bottom sheet on a phone, a side
 * panel from 720 px (ETHALA 1.5).
 *
 * The sheet edits a DRAFT. « Appliquer » commits it; dismissing (Escape,
 * the overlay, the close button) discards it, so reopening never finds an
 * edit the page behind does not show. « Réinitialiser » clears the draft
 * only — the person still applies.
 */
export default function ExploreSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  onApply,
  onReset,
  applyLabel,
  resetDisabled,
  applyDisabled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: ReactNode;
  onApply: () => void;
  onReset?: () => void;
  applyLabel?: string;
  resetDisabled?: boolean;
  applyDisabled?: boolean;
}) {
  const { t, i18n } = useTranslation();
  // ETHALA 1.5 (OWN-007): from 720 px the same dialog is a full-height panel
  // at the inline end — the left in Arabic — so the results stay in view
  // beside it; below, it rises from the bottom within thumb reach.
  const panel = useMediaQuery("(min-width: 720px)");
  const side = panel ? (i18n.dir(i18n.language) === "rtl" ? "left" : "right") : "bottom";
  // Opened from state, not from a Radix trigger, the dialog has nowhere to
  // send the focus back to on close — it fell to <body>. Keep what held the
  // focus when it opened (the « Filtres » or place chip) and return there.
  const opener = useRef<HTMLElement | null>(null);
  // Every choice that adds, removes or moves a field glides into place.
  const content = useRef<HTMLDivElement>(null);
  useLayoutGlide(content);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Focus lands on the sheet itself, not on its first field: a date
          input would open the picker, a text field the keyboard, before
          anything is asked. Tab then walks the sheet from the top. */}
      <SheetContent
        side={side}
        closeLabel={t("explore.sheet.close")}
        className={cn(
          "flex flex-col gap-0 bg-card p-0 focus:outline-none",
          panel ? "w-[min(28rem,calc(100vw-4rem))] rounded-s-3xl border-0 sm:max-w-none" : "max-h-[88dvh]",
        )}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
        onCloseAutoFocus={(event) => {
          const target = opener.current;
          opener.current = null;
          if (target?.isConnected) {
            event.preventDefault();
            target.focus();
          }
        }}
      >
        {!panel && <span aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-track/70" />}
        <SheetHeader className={cn("shrink-0 ps-5 pb-2 text-start md:ps-6", panel ? "pe-16 pt-[1.6rem]" : "pe-5 pt-3 md:pe-6")}>
          <div className="mx-auto w-full max-w-[640px]">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </div>
        </SheetHeader>
        <div className={cn("flex-1 overflow-y-auto overscroll-contain px-5 py-4 md:px-6", panel && "[scrollbar-gutter:stable]")}>
          <div ref={content} className="mx-auto max-w-[640px] space-y-7">{children}</div>
        </div>
        <div className="shrink-0 px-5 pt-3 shadow-chrome-t md:px-6" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-[640px] items-center gap-2">
            {onReset && (
              <Button type="button" variant="ghost" size="lg" className="text-muted-foreground" onClick={onReset} disabled={resetDisabled}>
                {t("explore.sheet.reset")}
              </Button>
            )}
            <Button type="button" size="lg" className="flex-1" onClick={onApply} disabled={applyDisabled}>
              {applyLabel ?? t("explore.sheet.apply")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
