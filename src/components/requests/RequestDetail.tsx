import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import BackButton, { BackControl } from "@/components/shared/BackButton";
import { VerticalStepper } from "@/components/sitter/profile/BookingSteps";
import type { KnotState } from "@/components/shared/Rail";
import { BackSlotContext } from "@/components/shared/top-bar";
import { useAnimatedStack } from "@/hooks/use-animated-stack";
import "@/components/sitter/profile/booking.css";

/** The request itself, on the left: the same open sheet as a sitter's
 *  profile, its sections separated by hairlines. */
export function RequestSheet({ id, children }: { id: string; children: ReactNode }) {
  return (
    <article data-request-detail={id} className="min-w-0 -mx-4 rounded-[2rem] bg-card px-5 pb-8 pt-7 shadow-raised sm:mx-0 md:px-10 md:pt-10">
      {children}
    </article>
  );
}

/** A request opened inside Demandes (the desktop workspace, and the sitter's
    received requests): which one, and how to go back to the list. */
export type EmbeddedDetail = { id: string; onBack: () => void };

/** The page that holds a detail: its own screen, or Demandes around it. */
export function DetailFrame({ embedded, children }: { embedded?: EmbeddedDetail; children: ReactNode }) {
  return embedded ? <div data-hub-detail="" className="pt-1 md:pt-3">{children}</div> : <div className="container pb-10 pt-1 md:pt-6">{children}</div>;
}

/** Back: to the list in place when embedded, else the screen's own Back. */
export function DetailBack({ embedded, fallback, label }: { embedded?: EmbeddedDetail; fallback: string; label?: string }) {
  const slot = useContext(BackSlotContext);
  if (!embedded) return <BackButton fallback={fallback} label={label} />;
  const back = <BackControl onClick={embedded.onBack} label={label} />;
  /* The same place as when the request has a screen of its own: the bar. */
  return slot ? createPortal(back, slot) : <div className="col-span-full mb-3">{back}</div>;
}

/** What a request asks of this person now, pinned at the thumb where nothing
    stands beside the sheet. `away`: what it leads to is already on screen. */
export function DecisionBar({ children, away = false }: { children: ReactNode; away?: boolean }) {
  return (
    <div data-decision-bar="" data-away={away ? "" : undefined} className="action-bar transition-[opacity,visibility] duration-200 data-[away]:invisible data-[away]:opacity-0 has-pinned-action -mx-4 mt-6 px-4 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-[47.5rem]">{children}</div>
    </div>
  );
}

/** One section of the sheet, typed like a profile section. */
export const SHEET_SECTION = "border-t border-border/70 py-7 last:pb-0 md:py-8";

export type PanelStep = {
  key: string;
  label: string;
  /** The step's real state: looking at an earlier step never changes it. */
  state: KnotState;
  /** Said after the label to assistive technology (« étape franchie »). */
  hint?: string;
  /** A step not reached yet cannot be opened. */
  locked?: boolean;
  body: ReactNode;
};

/** The same place when there is nothing to do there: one sentence, no steps. */
export function PanelNotice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside data-booking="" data-panel-notice="" aria-labelledby="request-panel-title" className="booking-panel request-tracking">
      <div className="rounded-[1.75rem] bg-card px-5 pb-6 pt-4 shadow-raised sm:px-6">
        <h2 id="request-panel-title" className="flex min-h-11 items-center text-title font-semibold">{title}</h2>
        <p className="mt-1 text-base leading-relaxed text-foreground">{children}</p>
      </div>
    </aside>
  );
}

/**
 * The right-hand panel of a request: the booking panel's grammar — one step
 * at a time, the vertical stepper beside it, the same vertical slide and
 * height animation — opened on the step the request is at. Earlier steps can
 * be looked at again from the stepper; that is reading, never a change of
 * status. `footer` (withdraw, cancel, a save error) belongs to the request,
 * so it stays under whichever step is shown.
 */
export function TrackingPanel({ title, steps, initial, footer }: {
  title: string;
  steps: PanelStep[];
  initial: number;
  footer?: ReactNode;
}) {
  const stack = useAnimatedStack();
  const panel = useRef<HTMLElement>(null);
  const [viewed, setViewed] = useState(initial);
  const [direction, setDirection] = useState<"advance" | "retreat">("advance");
  const moved = useRef(false);

  /* When the request itself moves on (accepted, withdrawn…), open the
     step it is now at. */
  const signature = steps.map(step => step.key + ":" + step.state).join("|");
  const lastSignature = useRef(signature);
  useEffect(() => {
    if (lastSignature.current === signature) return;
    lastSignature.current = signature;
    setDirection(initial < viewed ? "retreat" : "advance");
    setViewed(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, initial]);

  const index = Math.max(0, Math.min(viewed, steps.length - 1));
  const step = steps[index];

  /* As on the booking form, the new step's heading takes focus. */
  useEffect(() => {
    if (!moved.current) return;
    panel.current?.querySelector<HTMLElement>("[data-panel-heading]")?.focus({ preventScroll: true });
  }, [index]);

  const go = (next: number) => {
    if (next === index || steps[next]?.locked) return;
    moved.current = true;
    setDirection(next < index ? "retreat" : "advance");
    setViewed(next);
  };

  return (
    <aside ref={panel} data-booking="" aria-labelledby="request-panel-title" className="booking-panel request-tracking">
      <VerticalStepper open active={index} steps={steps.map((item, i) => ({
        label: item.label, state: item.state, hint: item.hint, locked: item.locked, select: () => go(i),
      }))} />
      <div ref={stack} data-panel-scroll="" className="booking-scroll rounded-[1.75rem] bg-card shadow-raised">
        <div className="px-5 pt-4 sm:px-6">
          <h2 id="request-panel-title" className="flex min-h-11 items-center text-title font-semibold">{title}</h2>
        </div>
        <div data-stack-group="" className="relative mx-5 border-t border-border pb-6 pt-4 sm:mx-6">
          <div key={step.key} className="page-in" data-step-motion={direction} data-tracking-step={step.key}>
            <h3 data-panel-heading="" tabIndex={-1} className="mb-4 flex flex-wrap items-center gap-2 text-name font-semibold outline-none">
              <span dir="ltr" className="text-sm font-medium tabular-nums text-muted-foreground">
                {index + 1} / {steps.length}
              </span>
              {step.label}
            </h3>
            {step.body}
          </div>
          {footer && <div>{footer}</div>}
        </div>
      </div>
    </aside>
  );
}
