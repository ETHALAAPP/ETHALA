import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/**
 * The bottom sheet every explore screen uses (ETHALA 1.0 §4): « Filtres »
 * and the place, for owners and sitters alike.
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
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Focus lands on the sheet itself, not on its first field: a date
          input would open the picker, a text field the keyboard, before
          anything is asked. Tab then walks the sheet from the top. */}
      <SheetContent
        side="bottom"
        closeLabel={t("explore.sheet.close")}
        className="flex max-h-[88dvh] flex-col gap-0 bg-card p-0 focus:outline-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
      >
        <span aria-hidden="true" className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-track/70" />
        <SheetHeader className="shrink-0 px-5 pb-2 pt-3 text-start md:px-6">
          <div className="mx-auto w-full max-w-[640px]">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 md:px-6">
          <div className="mx-auto max-w-[640px] space-y-7">{children}</div>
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
