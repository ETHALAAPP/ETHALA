import { useRef } from "react";
import { Heart } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { useFavorite } from "@/hooks/use-favorite";
import { MOTION, motionReduced } from "@/lib/motion";
import { cn } from "@/lib/utils";
import "./favorite.css";

const SPARKS = [0, 60, 120, 180, 240, 300];

/**
 * The heart at the corner of a pet-sitter's card and profile. A tap fills it:
 * it dips under the finger, comes back larger than life and settles, while a
 * ring and six sparks leave it. Taking it back is quieter: the colour drains
 * in place. Every tap starts from what is on screen, so a quick second tap
 * never waits. With reduced motion only the colour changes.
 */
export default function FavoriteButton({ favorite, className }: {
  favorite: NonNullable<ReturnType<typeof useFavorite>>;
  className?: string;
}) {
  const { t } = useTranslation();
  const box = useRef<HTMLSpanElement>(null);
  const { on, name, toggle } = favorite;

  const play = (liked: boolean) => {
    const node = box.current;
    if (!node || motionReduced()) return;
    node.getAnimations({ subtree: true }).forEach((a) => a instanceof CSSTransition || a.cancel());
    const heart = node.querySelector("svg");
    if (!liked) {
      heart?.animate([{ transform: "scale(.84)" }, { transform: "none" }], { duration: MOTION.reveal, easing: "ease-out" });
      return;
    }
    heart?.animate(
      [
        { transform: "scale(.72)", easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: "scale(1.28)", offset: 0.42, easing: "ease-in-out" },
        { transform: "scale(.94)", offset: 0.72, easing: "ease-in-out" },
        { transform: "none" },
      ],
      { duration: MOTION.sheet },
    );
    node.querySelector("[data-ring]")?.animate(
      [{ transform: "scale(.5)", opacity: 0.7 }, { transform: "scale(1.5)", opacity: 0 }],
      { duration: MOTION.sheet, easing: "cubic-bezier(.16,.84,.3,1)" },
    );
    node.querySelectorAll<HTMLElement>("[data-spark]").forEach((spark, i) => {
      const turn = `rotate(${SPARKS[i]}deg)`;
      spark.animate(
        [
          { transform: `${turn} translateY(-9px) scale(.6)`, opacity: 0 },
          { transform: `${turn} translateY(-15px) scale(1)`, opacity: 1, offset: 0.4 },
          { transform: `${turn} translateY(-21px) scale(.4)`, opacity: 0 },
        ],
        { duration: MOTION.sheet, delay: 70, easing: "ease-out" },
      );
    });
  };

  return (
    <button
      type="button"
      data-favorite=""
      aria-pressed={on}
      aria-label={t("favorites.mark", { name })}
      title={t(on ? "favorites.remove" : "favorites.add")}
      onClick={() => {
        if (!toggle()) return;
        play(!on);
        if (!on) navigator.vibrate?.(8);
      }}
      className={cn("favorite-button", className)}
    >
      <span ref={box} aria-hidden="true" className="favorite-mark">
        <i data-ring="" />
        {SPARKS.map((angle) => <i key={angle} data-spark="" />)}
        <Heart className="size-6" strokeWidth={1.9} />
      </span>
    </button>
  );
}
