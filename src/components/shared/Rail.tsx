import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Each step retains its state marker, label and accessible status. */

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
  targetId?: string;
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
  targetId?: string;
  icon: ReactNode;
  label: ReactNode;
  stateText?: ReactNode;
  body?: ReactNode;
};

export function Rail({ steps, ending, className }: { steps: RailStep[]; ending?: RailEnding | null; className?: string }) {
  return (
    <ol role="list" className={cn("list-none", className)}>
      {steps.map((step, index) => {
        const current = step.state === "current";
        const next = steps[index + 1];
        /* Le fil, as in the booking steps: from this knot's centre to the next
           one's, under the knots (their ground covers it) — solid over the
           stretch already travelled, dotted ahead. */
        const thread = next ? (next.state === "done" || next.state === "current" ? "solid" : "dotted") : ending ? "dotted" : null;
        return (
          <li
            key={step.key}
            id={step.targetId}
            tabIndex={step.targetId ? -1 : undefined}
            data-rail-step={step.state}
            aria-current={current ? "step" : undefined}
            className={cn(
              "relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 rounded-2xl pb-3.5 pe-3.5 pt-2.5",
              /* A tint, not a box with its own edge inside the rail's card
                 (ETHALA 1.5 finish review, nested cards). */
              current && "bg-secondary [--knot-ground:var(--secondary)]",
            )}
          >
            {thread && (
              <span
                aria-hidden="true"
                data-thread={thread}
                className={cn(
                  "pointer-events-none absolute -bottom-6 top-6 start-[calc(1rem-1px)] z-[1] w-0.5 forced-colors:hidden",
                  thread === "solid"
                    ? "bg-thread"
                    : "bg-[repeating-linear-gradient(to_bottom,hsl(var(--rail-locked)/.45)_0_4px,transparent_4px_9px)]",
                )}
              />
            )}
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
              {step.hint && <div className={cn("mt-1.5 text-ui leading-relaxed text-foreground", typeof step.hint === "string" && "max-w-[60ch]")}>{step.hint}</div>}
            </div>
          </li>
        );
      })}
      {ending && (
        <li id={ending.targetId} tabIndex={ending.targetId ? -1 : undefined} data-rail-step="ending" className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 pb-1 pe-3.5 pt-2.5">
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
