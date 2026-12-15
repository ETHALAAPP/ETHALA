import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   THE RAIL (ETHALA 1.5 « Le Fil », Operate surfaces)

   A vertical list of steps joined by the terracotta thread. A knot says where
   each step stands: done (filled), current (lower half filled), upcoming or
   locked (a neutral ring). The knot is never the only cue: every step carries
   its words and, for assistive technology, its state. The thread segment
   between two steps is drawn in terracotta only once the step after it has
   been reached; otherwise it is a thin neutral line. Nothing here animates.
   ------------------------------------------------------------------------ */

export type KnotState = "done" | "current" | "upcoming" | "locked";

/** The knot alone, decorative. */
export function Knot({ state, className }: { state: KnotState; className?: string }) {
  const reached = state === "done" || state === "current";
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      data-knot={state}
      className={cn(
        "relative z-[1] mt-1.5 size-4 shrink-0 overflow-visible justify-self-center",
        /* Forced colours: the knot keeps its three states in system colours. */
        "forced-colors:forced-color-adjust-none",
        className,
      )}
    >
      <circle
        cx="8"
        cy="8"
        r="5"
        strokeWidth="2"
        className={cn(
          "fill-[hsl(var(--knot-ground,var(--card)))] forced-colors:fill-[Canvas]",
          reached ? "stroke-thread forced-colors:stroke-[CanvasText]" : "stroke-rail-locked forced-colors:stroke-[GrayText]",
        )}
      />
      {state === "done" && <circle cx="8" cy="8" r="5" className="fill-thread forced-colors:fill-[CanvasText]" />}
      {state === "current" && <path d="M3 8a5 5 0 0 0 10 0z" className="fill-thread forced-colors:fill-[CanvasText]" />}
    </svg>
  );
}

export type RailStep = {
  key: string;
  state: KnotState;
  /** The step's words, always visible. */
  label: ReactNode;
  /** The state in words (« Fait », « En cours »…), visible under the label. */
  stateText?: ReactNode;
  /** Under the state: one sentence of guidance. */
  hint?: ReactNode;
};

/** The ending that replaced the steps that will never come (cancelled,
    withdrawn, expired…): neutral, an outcome and not an error. */
export type RailEnding = {
  icon: ReactNode;
  label: ReactNode;
  stateText?: ReactNode;
  body?: ReactNode;
};

const reached = (s: KnotState | "ending" | undefined) => s === "done" || s === "current";

export function Rail({ steps, ending, className }: { steps: RailStep[]; ending?: RailEnding | null; className?: string }) {
  return (
    <ol role="list" className={cn("list-none", className)}>
      {steps.map((step, i) => {
        const next = steps[i + 1]?.state ?? (ending ? "ending" : undefined);
        const inOn = i > 0 && step.state !== "upcoming" && step.state !== "locked";
        const outOn = reached(next);
        const current = step.state === "current";
        return (
          <li
            key={step.key}
            data-rail-step={step.state}
            aria-current={current ? "step" : undefined}
            className={cn(
              "relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 rounded-2xl pb-3.5 pe-3.5 pt-2.5",
              /* A tint, not a box with its own edge inside the rail's card
                 (ETHALA 1.5 finish review, nested cards). */
              current && "bg-secondary [--knot-ground:var(--secondary)]",
            )}
          >
            {i > 0 && <Segment position="in" on={inOn} />}
            {(i < steps.length - 1 || ending) && <Segment position="out" on={outOn} />}
            <Knot state={step.state} />
            <div className="min-w-0">
              <p
                className={cn(
                  "text-base leading-relaxed",
                  step.state === "upcoming" || step.state === "locked" ? "font-medium text-muted-foreground" : "font-semibold text-foreground",
                )}
              >
                {step.label}
              </p>
              {step.stateText && <p className="text-sm text-muted-foreground first-letter:uppercase">{step.stateText}</p>}
              {step.hint && <div className="mt-1.5 max-w-[60ch] text-ui leading-relaxed text-foreground">{step.hint}</div>}
            </div>
          </li>
        );
      })}
      {ending && (
        <li data-rail-step="ending" className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 pb-1 pe-3.5 pt-2.5">
          <Segment position="in" on={false} />
          <span
            aria-hidden="true"
            className="relative z-[1] flex size-7 items-center justify-center justify-self-center rounded-full bg-secondary text-muted-foreground shadow-[inset_0_0_0_1px_hsl(var(--input-edge))] [&_svg]:size-[0.9375rem]"
          >
            {ending.icon}
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold leading-relaxed text-foreground">{ending.label}</p>
            {ending.stateText && <p className="text-sm text-muted-foreground">{ending.stateText}</p>}
            {ending.body && <div className="mt-1.5 max-w-[60ch] text-ui leading-relaxed text-foreground">{ending.body}</div>}
          </div>
        </li>
      )}
    </ol>
  );
}

/** Half of the thread between two knots: above the knot (`in`) or below it
    (`out`). Terracotta once reached, a thin neutral line before. */
function Segment({ position, on }: { position: "in" | "out"; on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute rounded-full forced-colors:forced-color-adjust-none",
        position === "in" ? "top-0 h-[1.375rem]" : "bottom-0 top-[1.375rem]",
        on
          ? "start-[0.90625rem] w-[3px] bg-thread forced-colors:bg-[CanvasText]"
          /* Not reached yet: the basted (dotted) line of the contract, in the
             neutral locked tone — never the thread's colour. */
          : "start-[0.9375rem] w-0.5 bg-[repeating-linear-gradient(to_bottom,hsl(var(--rail-locked))_0_3px,transparent_3px_7px)] forced-colors:bg-[repeating-linear-gradient(to_bottom,GrayText_0_3px,transparent_3px_7px)]",
      )}
    />
  );
}
