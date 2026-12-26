import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Magnifyingglass } from "@/components/icons/symbols";
import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { cn } from "@/lib/utils";
import { scrolledBy } from "@/lib/on-screen";

import "./empty-state.css";

/**
 * NOTHING HERE, OR NOT FOUND (ETHALA 2.0) — one composition everywhere, on
 * the ground itself: a picture, a short title, one sentence, one action.
 *
 * The picture is an illustration on the screens of the main tabs (Mes
 * animaux, Demandes, Messages), beside the words from 768px, and an icon
 * everywhere else. It says what is missing and what to do; it never looks
 * like an error.
 *
 * `page`: nothing else is on the screen. It then takes the room the window
 * leaves — under the bars, above the phone's navigation — and stands at its
 * optical centre, a little above the geometric one, like the card stacks.
 */
export default function EmptyState({
  title,
  body,
  action,
  icon: Icon = Magnifyingglass,
  art,
  page = false,
  stacked = false,
  className,
  headingLevel: Heading = "h2",
  id,
  ...rest
}: {
  title: string;
  body: string;
  /** One, and one that really exists. */
  action?: ReactNode;
  icon?: LucideIcon;
  art?: { src: string; /** The same, 780px wide, for a phone. */ small?: string; preview: string; width: number; height: number };
  page?: boolean;
  /** In a pane: the picture stays above the words at every width. */
  stacked?: boolean;
  className?: string;
  /** `h1` when this state IS the page: its outline then starts at level 1. */
  headingLevel?: "h1" | "h2" | "p";
  id?: string;
  "data-empty-tab"?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = box.current;
    if (!page || !node) return;
    const fit = () => {
      let around = node.getBoundingClientRect().top + scrolledBy(node);
      for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) around += parseFloat(getComputedStyle(el).paddingBottom) || 0;
      node.style.minHeight = `calc(100svh - ${Math.ceil(around)}px)`;
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [page]);

  return (
    <div ref={box} {...rest} data-art={art ? "" : undefined} data-page={page ? "" : undefined} data-stacked={stacked ? "" : undefined} className={cn("empty-state", className)}>
      {art ? (
        <ProgressiveImage
          preview={art.preview}
          src={art.src}
          srcSet={art.small && `${art.small} 780w, ${art.src} ${art.width}w`}
          sizes={art.small && "(max-width: 767px) 260px, 520px"}
          alt=""
          width={art.width}
          height={art.height}
          style={{ aspectRatio: `${art.width} / ${art.height}`, "--ratio": art.width / art.height } as CSSProperties}
          draggable={false}
          decoding="async"
          className="empty-state-art"
        />
      ) : (
        <span aria-hidden="true" className="empty-state-icon">
          <Icon className="size-7" />
        </span>
      )}
      <div className="empty-state-copy">
        <Heading id={id} className={cn("font-semibold text-foreground [text-wrap:balance]", art ? "text-h1" : "text-title")}>{title}</Heading>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
        {action && <div className="empty-state-action">{action}</div>}
      </div>
    </div>
  );
}
