import { cn } from "@/lib/utils";

/** « Le Fil » tick (ETHALA 1.5): a short end of the terracotta thread drawn
    beside an ink-outlined selection (a list row, a map cartouche). Decorative
    and never the only cue: the selection itself carries the outline and
    `aria-pressed` / `aria-current`. The caller positions it (`className`).
    Hidden in forced-colours mode, where the outline already says it. */
export function Tick({ on, className }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-tick={on ? "on" : "off"}
      className={cn(
        "pointer-events-none absolute h-[3px] w-[22px] rounded-full bg-thread forced-colors:hidden",
        "origin-left transition-[opacity,transform] duration-200 ease-out rtl:origin-right",
        on ? "scale-x-100 opacity-100" : "scale-x-[0.3] opacity-0",
        className,
      )}
    />
  );
}
