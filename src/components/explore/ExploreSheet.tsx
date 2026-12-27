import { FieldVariantProvider } from "@/components/ui/field-variant";
import * as Dialog from "@radix-ui/react-dialog";
import { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLayoutGlide } from "@/hooks/use-layout-glide";
import { useMediaQuery } from "@/hooks/use-mobile";
import { useUnfold } from "@/hooks/use-unfold";
import { EASE_MOVE, MOTION, motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { findOnScreen } from "@/lib/on-screen";

import { isMapPicking } from "./map-pick";
import { PopoverPanel } from "./popover-panel";

/**
 * The panel every explore screen uses (ETHALA 1.0 §4): « Filtres », for
 * owners and sitters alike.
 *
 *   phone        a bottom sheet, within thumb reach;
 *   720–767 px   a full-height side panel (ETHALA 1.5);
 *   desktop      a popover anchored under « Filtres », no arrow, morphing out
 *                of the button and back into it, as the bell's panel does.
 *
 * The panel edits a DRAFT. Applying commits it; dismissing (Escape, a press
 * outside, a second press on « Filtres », the sheet's close button) discards
 * it, so reopening never finds an edit the page behind does not show.
 * « Réinitialiser » clears the draft only — the person still applies.
 */
export default function ExploreSheet(props: {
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
  const desktop = useMediaQuery("(min-width: 768px)");
  /* Filters look for something: their fields are soft filled. */
  return <FieldVariantProvider value="soft">{desktop ? <FilterPopover {...props} /> : <FilterSheet {...props} />}</FieldVariantProvider>;
}

type Props = Parameters<typeof ExploreSheet>[0];

function Footer({ onApply, onReset, applyLabel, resetDisabled, applyDisabled, className, style }: Pick<Props, "onApply" | "onReset" | "applyLabel" | "resetDisabled" | "applyDisabled"> & { className?: string; style?: CSSProperties }) {
  const { t } = useTranslation();
  return (
    <div className={cn("shrink-0 px-5 pt-3 shadow-chrome-t md:px-6", className)} style={style}>
      <div className="mx-auto flex max-w-[640px] items-center gap-2">
        {onReset && (
          <Button type="button" variant="ghost" size="lg" className="px-3 text-muted-foreground" onClick={onReset} disabled={resetDisabled}>
            {t("explore.sheet.reset")}
          </Button>
        )}
        <Button type="button" size="lg" className="flex-1 px-4" onClick={onApply} disabled={applyDisabled}>
          {applyLabel ?? t("explore.sheet.apply")}
        </Button>
      </div>
    </div>
  );
}

function FilterSheet({ open, onOpenChange, title, description, children, ...actions }: Props) {
  const { t, i18n } = useTranslation();
  // ETHALA 1.5 (OWN-007): from 720 px the same dialog is a full-height panel
  // at the inline end — the left in Arabic — so the results stay in view
  // beside it; below, it rises from the bottom within thumb reach.
  const panel = useMediaQuery("(min-width: 720px)");
  const side = panel ? (i18n.dir(i18n.language) === "rtl" ? "left" : "right") : "bottom";
  // Opened from state, not from a Radix trigger, the dialog has nowhere to
  // send the focus back to on close — it fell to <body>. Keep what held the
  // focus when it opened (the « Filtres » chip) and return there.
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
        <div data-panel-scroll="" className={cn("flex-1 overflow-y-auto overscroll-contain px-5 py-4 md:px-6", panel && "[scrollbar-gutter:stable]")}>
          <div ref={content} className="mx-auto max-w-[640px] space-y-7">{children}</div>
        </div>
        <Footer {...actions} style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }} />
      </SheetContent>
    </Sheet>
  );
}

type Placement = { below: number; top: number; left: number; width: number; maxHeight: number; button: number; origin: [number, number]; rtl: boolean };

/** Where a control stands at rest: under a press it is drawn a little smaller. */
function restingBox(el: HTMLElement) {
  const drawn = el.getBoundingClientRect();
  const { width: w, height: h } = getComputedStyle(el);
  const [width, height] = [parseFloat(w) || drawn.width, parseFloat(h) || drawn.height];
  const [left, top] = [drawn.left + (drawn.width - width) / 2, drawn.top + (drawn.height - height) / 2];
  return { left, top, width, height, right: left + width, bottom: top + height, scale: drawn.width / width };
}

/** The bell's pulse, by the same few pixels on a wider button. */
const PULSE = "scale(1.05)";

/**
 * The « Filtres » button, kept sharp above the blur: a copy of it drawn at its
 * exact place over the scrim (the real one sits in the sticky bar, whose own
 * layer the scrim covers). Decorative: the real button keeps the focus and
 * the name; a press on the copy is a press outside the panel, so it closes,
 * just as a second press on the button does.
 *
 * Meanwhile the real one is not drawn, or its blur would show around the
 * copy. The scrim itself stays whole: with a hole cut around the button, the
 * graphics card had to blur the entire screen through a mask, at every frame
 * of the opening. The copy takes the press over where the button left it, and
 * gives the panel out and takes it back as the bell does.
 */
const SharpAnchor = forwardRef<HTMLDivElement, { place: Placement | null; shown: boolean }>(function SharpAnchor({ place, shown }, ref) {
  const holder = useRef<HTMLDivElement>(null);
  const given = useRef(false);
  useLayoutEffect(() => {
    const box = holder.current;
    const button = anchorButton();
    if (!box || !button) return;
    const { scale } = restingBox(button);
    const copy = button.cloneNode(false) as HTMLElement;
    for (const name of ["data-filters-trigger", "data-lifted", "id", "aria-controls", "aria-expanded"]) copy.removeAttribute(name);
    copy.tabIndex = -1;
    copy.style.margin = "0";
    /* « Afficher » closes the panel and changes the count of filters at once:
       the copy, still standing, changes with the button. */
    const dress = () => {
      const r = restingBox(button);
      copy.className = button.className;
      copy.replaceChildren(...button.cloneNode(true).childNodes);
      copy.style.width = `${r.width}px`;
      copy.style.height = `${r.height}px`;
      Object.assign(box.style, { top: `${r.top}px`, left: `${r.left}px` });
    };
    dress();
    const changes = new MutationObserver(dress);
    changes.observe(button, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    box.replaceChildren(copy);
    if (!given.current && !motionReduced()) {
      copy.animate(
        [{ transform: `scale(${scale})`, easing: EASE_MOVE }, { transform: PULSE, offset: 0.4, easing: EASE_MOVE }, { transform: "none" }],
        { duration: MOTION.panel },
      );
    }
    given.current = true;
    button.setAttribute("data-lifted", "");
    const focus = () => copy.toggleAttribute("data-focus", button.matches(":focus-visible"));
    focus();
    button.addEventListener("focus", focus);
    button.addEventListener("blur", focus);
    return () => {
      changes.disconnect();
      button.removeAttribute("data-lifted");
      button.removeEventListener("focus", focus);
      button.removeEventListener("blur", focus);
    };
  }, [place]);
  const was = useRef(shown);
  useLayoutEffect(() => {
    const folding = was.current && !shown;
    was.current = shown;
    if (!folding || motionReduced()) return;
    /* Both: the copy is gone before the pulse ends. */
    for (const el of [anchorButton(), holder.current?.firstElementChild]) {
      el?.animate([{ easing: EASE_MOVE }, { transform: PULSE, offset: 0.5, easing: EASE_MOVE }, {}], { duration: MOTION.panel, delay: MOTION.press });
    }
  }, [shown]);
  /* The portal hands each of its children a ref. */
  return <div ref={ref}><div ref={holder} aria-hidden="true" className="sharp-anchor fixed z-[71]" /></div>;
});

/** The « Filtres » button on screen — the popover's anchor. */
const anchorButton = () =>
  findOnScreen("[data-filters-trigger]");

/**
 * DESKTOP — a popover under « Filtres », its end on the button's end,
 * opening towards the inline start and down. Not modal, like the bell's
 * panel: the header stays sharp and live, the screen under it blurs, and the
 * button keeps its place — a second press closes, as do a press outside and
 * Escape. Its height follows its content up to what the window leaves; only
 * its middle scrolls, so the two actions stay in reach.
 */
function FilterPopover({ open, onOpenChange, title, description, children, ...actions }: Props) {
  const { mounted, shown, attach, unfold, fold } = useUnfold();
  const [place, setPlace] = useState<Placement | null>(null);
  const content = useRef<HTMLDivElement>(null);
  useLayoutGlide(content);

  const measure = useCallback((): Placement | null => {
    const button = anchorButton();
    if (!button) return null;
    const r = restingBox(button);
    const rtl = getComputedStyle(button).direction === "rtl";
    const vw = document.documentElement.clientWidth;
    const margin = 16;
    const below = document.querySelector(".workspace-shell > header")?.getBoundingClientRect().bottom ?? 0;
    const top = r.bottom + 8;
    const edge = rtl ? Math.max(margin, r.left) : Math.min(vw - margin, r.right);
    const width = Math.min(448, rtl ? vw - edge - margin : edge - margin);
    const left = rtl ? edge : edge - width;
    return {
      below,
      top,
      left,
      width,
      maxHeight: Math.max(280, window.innerHeight - top - 16),
      button: r.width,
      origin: [r.left + r.width / 2 - left, r.top + r.height / 2 - top],
      rtl,
    };
  }, []);

  useLayoutEffect(() => {
    if (!open) return fold();
    setPlace(measure());
    unfold();
  }, [open, measure, unfold, fold]);

  useEffect(() => {
    if (!mounted) return;
    const onResize = () => setPlace(measure());
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize);
    };
  }, [mounted, measure]);

  /* The button that opened it is where the focus goes back. */
  const opener = useRef<HTMLElement | null>(null);

  if (!mounted) return null;
  const style = place
    ? ({
        top: place.top,
        left: place.left,
        width: place.width,
        maxHeight: place.maxHeight,
        "--bell": `${place.button}px`,
        "--origin": `${place.origin[0]}px ${place.origin[1]}px`,
      } as CSSProperties)
    : undefined;

  return (
    <Dialog.Root modal={false} open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal forceMount>
        {/* The blur, under the header only. A press on it is a press outside. */}
        <div aria-hidden="true" className="notif-scrim" style={{ top: place?.below ?? 0 }} data-shown={shown || undefined} />
        <SharpAnchor place={place} shown={shown} />
        <div ref={attach} className="notif-frame" style={style} data-shown={shown || undefined}>
          <Dialog.Content
            forceMount
            tabIndex={-1}
            className="notif-panel"
            data-shown={shown || undefined}
            data-side={place?.rtl ? "left" : "right"}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              opener.current = anchorButton();
              (event.currentTarget as HTMLElement).focus({ preventScroll: true });
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const target = opener.current ?? anchorButton();
              opener.current = null;
              if (target?.isConnected) target.focus({ preventScroll: true });
            }}
            /* A press on « Filtres » is its own toggle: leave it to the button,
               so it does not close here and reopen there. */
            onInteractOutside={(event) => {
              const target = event.target as Element | null;
              if (target?.closest("[data-filters-trigger]")) event.preventDefault();
              /* The map left sharp beside the panel is part of the choice: a
                 press there (placing the point, panning) is not a press outside. */
              if (isMapPicking() && target?.closest(".map-frame[data-map-live]")) event.preventDefault();
            }}
          >
            <div className="notif-content shrink-0 px-6 pb-2 pt-5">
              <Dialog.Title className="text-title font-semibold text-foreground">{title}</Dialog.Title>
              <Dialog.Description className="sr-only">{description}</Dialog.Description>
            </div>
            <div data-panel-scroll="" className="notif-content min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3 [scrollbar-gutter:stable]">
              <PopoverPanel.Provider value>
                <div ref={content} className="space-y-7">{children}</div>
              </PopoverPanel.Provider>
            </div>
            <Footer {...actions} className="notif-content pb-4" />
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
