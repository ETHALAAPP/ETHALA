import { useContext } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ChevronBackward } from "@/components/icons/symbols";
import ExpandingButton, { ExpandingContent } from "@/components/shared/ExpandingButton";
import { BackSlotContext } from "@/components/shared/top-bar";
import { useBack } from "@/hooks/use-back";
import { cn } from "@/lib/utils";

/**
 * The one back control in ETHALA (§86) — and, since the 1.4 corrections, one
 * FORM of it: a white round button with an ink arrow, at the inline start of
 * the sticky top bar, on every secondary screen.
 *
 * Audit 1.2 requires a visible back affordance on every screen that is not a
 * root, on both sides of the marketplace. Until 1.4 it came in three shapes
 * (a bare glyph, a labelled pill in the page body, a round pill in a bar), and
 * the labelled one scrolled away with the content. Now:
 *
 *  - **One shape.** `size-11` (44px, the ETHALA floor for an important mobile
 *    action, §17), `bg-card` white, `text-foreground` black (21:1 on
 *    white), the bar-control shadow so it reads on the mist ground.
 *  - **One place.** Inside the browsable shell the control portals into the
 *    header's back slot (see `BackSlotContext`); flow steps and conversations
 *    render it in their own bar, which has the same height and container
 *    (`TOP_BAR_ROW`). Either way it is at the inline start of a sticky bar —
 *    top-left, top-right in Arabic (§34) — and never overlaps the content,
 *    which scrolls under the bar's ground rather than under the button.
 *  - **Direction.** `ArrowLeft` is mirrored under `dir="rtl"`, so it points
 *    back rather than pointing left.
 *  - **An accessible name.** The destination is announced even while the
 *    visible label is collapsed.
 *  - **Phones: the arrow alone** (`data-icon-phone`), whatever the pointer;
 *    from md the label reveals on hover and keyboard focus.
 *
 * `fallback` is required, not optional. See `useBack`: a deep link or a guard
 * redirect leaves nothing in history, and a back control that silently does
 * nothing — or silently leaves the site — is worse than none. Making it a
 * required argument means the compiler asks every screen where "back" goes.
 */
export default function BackButton({
  fallback,
  label,
  className,
}: {
  /** Where back goes when there is no ETHALA history to pop — a deep link, a
      fresh tab, or a screen arrived at through `<Navigate replace>`. */
  fallback: string;
  /** Overrides the generic name when a screen can say something better, e.g.
      "Back to results". */
  label?: string;
  className?: string;
}) {
  const goBack = useBack(fallback);
  const slot = useContext(BackSlotContext);
  const button = <BackControl onClick={goBack} label={label} className={className} />;
  return slot ? createPortal(button, slot) : button;
}

/** Local step controls stay inside their panel instead of using the header portal. */
export function BackControl(props: { label?: string; className?: string } & (
  { onClick: () => void } | { to: string; replace?: boolean }
)) {
  const { t } = useTranslation();
  const name = props.label ?? t("common.back");

  const icon = <ChevronBackward className="size-5 rtl:-scale-x-100" strokeWidth={2.25} aria-hidden="true" />;
  const appearance = cn(
    "w-fit shrink-0 justify-self-start whitespace-nowrap rounded-full bg-raised text-foreground shadow-pill",
    "transition-[transform,background-color] duration-150 ease-out hover:bg-raised-hover active:scale-[0.97]",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px]",
    props.className,
  );
  if ("to" in props) return (
    <Link to={props.to} replace={props.replace} state={{ backward: true }} aria-label={name} data-icon-phone=""
      className={cn("expanding-button min-h-11 max-w-full text-sm font-semibold", appearance)}>
      <ExpandingContent icon={icon} label={name} />
    </Link>
  );
  return <ExpandingButton icon={icon} label={t("common.back")} aria-label={name} onClick={props.onClick} className={appearance} data-icon-phone="" />;
}
