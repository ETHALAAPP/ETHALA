import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
   SEGMENTED VIEWS (Nidz 1.7) — the one control for « two or three views of
   one place »: Mes animaux / Explorer, Reçues / Envoyées / Validées,
   Conversations / Notifications.

   Tabs semantics (arrow keys, Home / End, one tab stop), and the view is
   owned by the caller — every caller keeps it in the ADDRESS, so Back returns
   to the view the person left (NAV-03).

   Motion: one capsule slides under the labels (transform + width, 200ms,
   strong ease-out) instead of each tab fading its own background. A single
   moving object reads as « the same control, another view »; it is retargeted
   mid-flight because it is a transition, not a keyframe. It slides only when
   the person chose a view: a re-measure after a resize, a font swap or a
   count changing a label's width moves it without animation. Under reduced
   motion it jumps.
   ------------------------------------------------------------------------ */

export type SegmentItem<K extends string> = {
  key: K;
  label: string;
  /** A number of things waiting, announced in words by `countLabel`. */
  count?: number;
  countLabel?: string;
};

export default function Segmented<K extends string>({
  items,
  value,
  onChange,
  label,
  idPrefix,
  className,
  stretch = false,
  equal = true,
}: {
  items: readonly SegmentItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Accessible name of the tab list. */
  label: string;
  /** Prefix of the tab and panel ids: `${idPrefix}-tab-${key}`. */
  idPrefix: string;
  className?: string;
  /** Fill the width — each tab an equal share, or (`equal={false}`) a share
      sized by its label, for two labels of very different length. */
  stretch?: boolean;
  equal?: boolean;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ x: number; width: number; instant: boolean } | null>(null);
  const placed = useRef<{ x: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const measure = (instant: boolean) => {
      const active = root.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!active) return;
      const next = { x: active.offsetLeft, width: active.offsetWidth };
      /* Unchanged: leave a slide in flight alone (the observer's first call
         comes a frame after the choice). */
      if (placed.current && placed.current.x === next.x && placed.current.width === next.width) return;
      placed.current = next;
      setIndicator({ ...next, instant });
    };
    measure(false);
    const observer = new ResizeObserver(() => measure(true));
    observer.observe(root);
    return () => observer.disconnect();
  }, [value, items]);

  const move = (from: number, delta: number | "first" | "last") => {
    const index =
      delta === "first" ? 0 : delta === "last" ? items.length - 1 : (from + delta + items.length) % items.length;
    const next = items[index];
    onChange(next.key);
    document.getElementById(`${idPrefix}-tab-${next.key}`)?.focus();
  };

  return (
    <div
      ref={list}
      role="tablist"
      aria-label={label}
      className={cn(
        "relative isolate max-w-full rounded-full bg-card p-1 shadow-pill",
        /* Equal shares while every label fits in one; a share never narrower
           than its own label, so « Reçues 1 » is never cut to « Reç… » at
           320px — the other tabs give up the difference. */
        stretch ? cn("grid grid-flow-col", equal ? "auto-cols-[minmax(min-content,1fr)]" : "auto-cols-auto") : "inline-flex",
        /* Should the labels still not fit (a large text size), the row
           scrolls inside its capsule rather than widening the page; the
           capsule scrolls with it and a focused tab is scrolled into view. */
        "overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {indicator && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-y-1 -z-10 rounded-full bg-primary-soft",
            indicator.instant ? "transition-none" : "transition-[transform,width] duration-300 ease-move motion-reduce:transition-none",
          )}
          style={{
            width: indicator.width,
            transitionDuration: idPrefix === "home" ? "var(--navigation-duration)" : undefined,
            /* offsetLeft is measured from the physical left in both
               directions, so the capsule is anchored on the physical left
               too — correct in Arabic without a direction branch. */
            left: 0,
            transform: `translateX(${indicator.x}px)`,
          }}
        />
      )}
      {items.map((item, index) => {
        const selected = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${item.key}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.key)}
            onKeyDown={(event) => {
              const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
              if (event.key === "ArrowRight") move(index, rtl ? -1 : 1);
              else if (event.key === "ArrowLeft") move(index, rtl ? 1 : -1);
              else if (event.key === "Home") move(index, "first");
              else if (event.key === "End") move(index, "last");
              else return;
              event.preventDefault();
            }}
            className={cn(
              "relative inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-caption transition-colors duration-150 min-[360px]:px-3 min-[360px]:text-sm sm:px-4",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              /* Before the first measurement the capsule is not drawn yet:
                 the selected tab carries its own ground so nothing flashes. */
              selected && !indicator && "bg-primary-soft",
              selected ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="truncate">{item.label}</span>
            {item.count !== undefined && item.count > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="flex min-w-5 shrink-0 items-center justify-center rounded-full bg-foreground px-1.5 text-xs font-bold text-background"
                >
                  {item.count}
                </span>
                {item.countLabel && <span className="sr-only">{item.countLabel}</span>}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** The panel a `Segmented` controls. */
export function SegmentPanel({
  idPrefix,
  activeKey,
  children,
  className,
}: {
  idPrefix: string;
  activeKey: string;
  children: ReactNode;
  className?: string;
}) {
  /* Changing view slides the new content in from the side of the tab chosen
     (right of the old one: from the right), never a cut. The direction is read
     from where the two tabs sit, so it is right in Arabic too. First draw and
     reduced motion: no movement. */
  const shown = useRef({ key: activeKey, from: 0, swapped: false });
  if (shown.current.key !== activeKey) {
    const at = (key: string) => document.getElementById(`${idPrefix}-tab-${key}`)?.getBoundingClientRect().left ?? 0;
    // Under the page-level slide (ProfileRouter), the panel adds nothing.
    const sliding = document.documentElement.hasAttribute("data-tab-motion");
    shown.current = { key: activeKey, from: Math.sign(at(activeKey) - at(shown.current.key)) * 28, swapped: !sliding };
  }
  return (
    <div role="tabpanel" id={`${idPrefix}-panel`} aria-labelledby={`${idPrefix}-tab-${activeKey}`} className={className}>
      <div
        key={activeKey}
        className={shown.current.swapped ? "segment-panel-in" : undefined}
        style={{ "--panel-from": `${shown.current.from}px` } as CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
