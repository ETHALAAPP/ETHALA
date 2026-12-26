import type { ReactNode, RefObject } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";

import { ProgressiveImage } from "@/components/shared/ProgressiveImage";
import { PREVIEW } from "@/assets/previews";
import { ChevronForward } from "@/components/icons/symbols";
import ownerArt600 from "@/assets/illustrations/journeys/owner-600.webp";
import ownerArt1200 from "@/assets/illustrations/journeys/owner-1200.webp";
import sitterArt600 from "@/assets/illustrations/journeys/sitter-600.webp";
import sitterArt1200 from "@/assets/illustrations/journeys/sitter-1200.webp";
import type { Workspace } from "@/data/workspace";
import { cn } from "@/lib/utils";
import { useTiltHover } from "@/hooks/use-tilt-hover";

import "./entry.css";

/* One picture per space, on that space's ground. Never mirrored. */
const ART: Record<Workspace, { s: string; l: string; height: number }> = {
  owner: { s: ownerArt600, l: ownerArt1200, height: 831 },
  sitter: { s: sitterArt600, l: sitterArt1200, height: 992 },
};

function SpaceArt({ space, sizes, className, imgRef }: { space: Workspace; sizes: string; className: string; imgRef?: RefObject<HTMLImageElement> }) {
  const art = ART[space];
  return (
    <ProgressiveImage
      ref={imgRef}
      preview={PREVIEW[space]}
      src={art.l}
      srcSet={`${art.s} 600w, ${art.l} 1200w`}
      sizes={sizes}
      width={1200}
      height={art.height}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      draggable={false}
      className={className}
    />
  );
}

/** Where a card leads: a link, an action (the space switch), or nowhere
    because it is the space in use. */
export type SpaceDoor = { to: string; onClick?: () => void } | { onSelect: () => void } | null;

/**
 * A space card — « Faire garder mon animal » on the owner's ground, « Devenir
 * pet-sitter » on the sitter's. One component for the two places it appears:
 *
 *   chapter   the entry screens (/welcome, /start): a large chapter whose only
 *             control is the 56 px arrow, named by its title;
 *   compact   Compte → « Vos deux espaces »: the two cards side by side, the
 *             whole card is the control (no arrow), with the welcome cards'
 *             3D tilt and amber edge on hover; the space in use is marked
 *             only by the check at its top corner.
 */
export default function SpaceCard(
  props:
    | {
        variant: "chapter";
        space: Workspace;
        title: string;
        body: string;
        titleAs: "h2" | "h3";
        door: { to: string; onClick?: () => void };
        itemRef?: RefObject<HTMLLIElement>;
        artRef?: RefObject<HTMLImageElement>;
      }
    | {
        variant: "compact";
        space: Workspace;
        title: string;
        /** One line under the title, from the tablet up. */
        line: string;
        current: boolean;
        door: SpaceDoor;
      },
) {
  const { space } = props;
  const hover = useTiltHover();

  if (props.variant === "chapter") {
    const { title, body, titleAs: Title, door, itemRef, artRef } = props;
    const titleId = `journey-${space}`;
    const copy = (
      <div className="entry-ch-copy">
        <Title id={titleId} className="text-persuade-3 font-semibold text-foreground">
          {title}
        </Title>
        <p className="text-lead font-normal text-muted-foreground">{body}</p>
        <Link to={door.to} onClick={door.onClick} aria-labelledby={titleId} className="entry-go">
          <ChevronForward aria-hidden="true" strokeWidth={2} />
        </Link>
      </div>
    );
    const art = (
      <SpaceArt
        space={space}
        imgRef={artRef}
        sizes={space === "owner" ? "(min-width: 1024px) 34vw, 92vw" : "(min-width: 1024px) 30vw, 92vw"}
        className="entry-ch-art entry-rise"
      />
    );
    return (
      <li ref={itemRef} className={`entry-chapter entry-chapter--${space}`}>
        {space === "owner" ? (
          <>
            {copy}
            {art}
          </>
        ) : (
          <>
            {art}
            {copy}
          </>
        )}
      </li>
    );
  }

  const { title, line, current, door } = props;
  const inner: ReactNode = (
    <span className="tilt-face entry-compact-face">
      <SpaceArt space={space} sizes="(min-width: 640px) 320px, 45vw" className="entry-compact-art" />
      <span className="entry-compact-foot">
        <span className="min-w-0">
          <span className="block text-balance break-words text-ui font-semibold text-foreground">{title}</span>
          {/* The space in use is named for everyone; the other card's line is
              a detail kept for wider screens. */}
          <span className={cn("mt-0.5 text-sm text-muted-foreground", current ? "sr-only sm:not-sr-only sm:block" : "hidden sm:block")}>
            {line}
          </span>
        </span>
      </span>
      {current && (
        <span aria-hidden="true" className="entry-current">
          <Check strokeWidth={2.5} />
        </span>
      )}
      <span className="tilt-glow" aria-hidden="true">
        <span><span className="tilt-spot" /></span>
      </span>
    </span>
  );

  return (
    <li className={cn("entry-chapter entry-chapter--compact", `entry-chapter--${space}`)} data-current={current || undefined}>
      {current || !door ? (
        <div className="entry-compact-hit tilt-link" aria-current={current ? "true" : undefined} {...hover}>
          {inner}
        </div>
      ) : "onSelect" in door ? (
        <button type="button" onClick={door.onSelect} className="entry-compact-hit tilt-link" {...hover}>
          {inner}
        </button>
      ) : (
        <Link to={door.to} onClick={door.onClick} className="entry-compact-hit tilt-link" {...hover}>
          {inner}
        </Link>
      )}
    </li>
  );
}
