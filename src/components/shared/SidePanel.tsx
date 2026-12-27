import type { HTMLAttributes, ReactNode, Ref, TransitionEvent } from "react";

import { Xmark } from "@/components/icons/symbols";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import "./side-panel.css";

/**
 * What a card or a row opens, in both spaces: a panel beside the list from
 * 1024 px, a sheet from the bottom edge below. The list stays where it was,
 * so nothing a person was looking at is left behind.
 *
 * It holds no state: the address says what is open, `onClose` is the close
 * control, Escape and the scrim. `tall` is for a step with fields, whose
 * action stays at the same height from one step to the next.
 */
export default function SidePanel({
  wide, open, title, closeLabel, onClose, tall, closable = true, unfolds = false, panelRef, sheetRef, onFolded, onCloseFocus, className, children, ...rest
}: {
  wide: boolean;
  open: boolean;
  title: string | undefined;
  closeLabel: string;
  /** Returns false when it asks something first instead of closing. */
  onClose: () => unknown;
  tall?: boolean;
  /** False while the panel shows what stands there when nothing is open. */
  closable?: boolean;
  /** From 1024 px it folds away with nothing open, and the list takes the middle. */
  unfolds?: boolean;
  panelRef?: Ref<HTMLElement>;
  sheetRef?: Ref<HTMLDivElement>;
  onFolded?: () => void;
  /** Where the focus goes when the sheet has closed. */
  onCloseFocus: () => void;
  className?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "title">) {
  if (wide) return (
    <aside ref={panelRef} data-side-panel="" data-unfolds={unfolds ? "" : undefined} aria-label={title} aria-hidden={unfolds && !open ? true : undefined}
      onTransitionEnd={(event: TransitionEvent<HTMLElement>) => { if (!open && event.target === event.currentTarget) onFolded?.(); }}
      className={cn("side-panel relative col-span-7 overflow-y-auto overscroll-contain rounded-3xl bg-card px-8 pt-8", className)} {...rest}>
      {closable && (
        <Button type="button" variant="ghost" size="icon" aria-label={closeLabel} className="absolute end-4 top-4 z-30" onClick={onClose}>
          <Xmark aria-hidden="true" />
        </Button>
      )}
      {children}
    </aside>
  );
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose()) as void}>
      <SheetContent ref={sheetRef} side="bottom" data-side-panel="" aria-describedby={undefined} data-flow={tall ? "" : undefined}
        closeLabel={closeLabel} className="max-h-[90dvh] overflow-y-auto bg-card pb-0"
        onCloseAutoFocus={(event) => { event.preventDefault(); onCloseFocus(); }} {...rest}>
        <SheetTitle className="sr-only">{title}</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
}
