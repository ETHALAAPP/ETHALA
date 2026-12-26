import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { EthalaSymbol } from "@/components/icons/symbol";
import { usePaneId } from "@/components/layout/deck/pane";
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

   Navigation 2026: the same control takes two shapes from where it stands.
   Inside a screen's secondary bar (`.workspace-tabs`) it is, from md, a row
   of words on the space's ground with a 3px yellow underline sliding under
   the chosen label, and on a phone a white pill of icons with a deep-green
   capsule: no names, so the row keeps room for Back at its start and for one
   action (« + », « Filtres ») at its end. The label stays the accessible
   name. Elsewhere it keeps its soft capsule. One measurement feeds both shapes (CSS
   variables on the list; index.css draws them), so nothing here branches.
   ------------------------------------------------------------------------ */

export type SegmentItem<K extends string> = {
  key: K;
  label: string;
  /** A number of things waiting, announced in words by `countLabel`. */
  count?: number;
  countLabel?: string;
  /** Drawn before the words in a screen's secondary bar, and alone on a phone. */
  icon?: EthalaSymbol;
};

export default function Segmented<K extends string>({
  items,
  value,
  onChange,
  label,
  idPrefix: id,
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
  const idPrefix = usePaneId(id);
  const list = useRef<HTMLDivElement>(null);
  type Place = { x: number; width: number; lx: number; lw: number };
  const [indicator, setIndicator] = useState<(Place & { instant: boolean }) | null>(null);
  const placed = useRef<Place | null>(null);

  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const measure = (instant: boolean) => {
      const active = root.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!active) return;
      /* The tab, and its label (the underline's length), from the list's
         physical left. */
      /* The underline spans what is drawn: the icon (when shown) and the label. */
      const text = active.querySelector<HTMLElement>("[data-seg-label]");
      const icon = active.querySelector<SVGElement>(".seg-icon");
      const parts = [icon, text].filter((el): el is HTMLElement | SVGElement => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 1);
      const base = root.getBoundingClientRect().left + root.clientLeft - root.scrollLeft;
      const left = parts.length ? Math.min(...parts.map((el) => el.getBoundingClientRect().left)) : 0;
      const right = parts.length ? Math.max(...parts.map((el) => el.getBoundingClientRect().right)) : 0;
      const lx = parts.length ? left - base : active.offsetLeft;
      const lw = parts.length ? right - left : active.offsetWidth;
      const next = { x: active.offsetLeft, width: active.offsetWidth, lx: Math.round(lx * 10) / 10, lw: Math.round(lw * 10) / 10 };
      /* Unchanged: leave a slide in flight alone (the observer's first call
         comes a frame after the choice). */
      const p = placed.current;
      if (p && p.x === next.x && p.width === next.width && p.lx === next.lx && p.lw === next.lw) return;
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
      data-segmented=""
      data-icons={items.some((i) => i.icon) || undefined}
      style={
        indicator
          ? ({
              "--seg-n": items.length,
              "--seg-x": `${indicator.x}px`,
              "--seg-w": `${indicator.width}px`,
              "--seg-lx": `${indicator.lx}px`,
              "--seg-lw": `${indicator.lw}px`,
            } as CSSProperties)
          : undefined
      }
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
        /* offsetLeft is measured from the physical left in both directions,
           so the indicator is anchored on the physical left too — correct in
           Arabic without a direction branch (`.seg-indicator`, index.css). */
        <span
          aria-hidden="true"
          className="seg-indicator"
          data-instant={indicator.instant || undefined}
          style={{ transitionDuration: id === "home" ? "var(--navigation-duration)" : undefined }}
        >
          {/* A phone's views bar: the capsule carries the solid white icons and
              shows the one it is over, as the bottom bar's does. */}
          {items.some((i) => i.icon) && (
            <span className="seg-carried symbol-medium">
              {items.map((item) => (
                <span key={item.key}>
                  {item.icon && <item.icon className="size-[1.375rem]" filled />}
                  {!!item.count && <span data-seg-count="" className="flex items-center justify-center rounded-full bg-highlight font-semibold text-highlight-foreground">{item.count}</span>}
                </span>
              ))}
            </span>
          )}
        </span>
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
              selected ? "symbol-medium font-semibold text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.icon && <item.icon className="seg-icon size-[1.375rem] shrink-0" filled={selected} aria-hidden="true" />}
            {/* The label's footprint is its semibold width, chosen or not, so
                choosing a tab never moves its neighbours. */}
            <span data-seg-label="" className="seg-label grid min-w-0">
              <span aria-hidden="true" className="invisible col-start-1 row-start-1 truncate font-semibold">{item.label}</span>
              <span className="col-start-1 row-start-1 truncate">{item.label}</span>
            </span>
            {item.count !== undefined && item.count > 0 && (
              <>
                <span
                  aria-hidden="true"
                  data-seg-count=""
                  className="flex min-w-5 shrink-0 items-center justify-center rounded-full bg-highlight px-1.5 text-xs font-semibold text-highlight-foreground"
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
  idPrefix: id,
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
  const idPrefix = usePaneId(id);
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
