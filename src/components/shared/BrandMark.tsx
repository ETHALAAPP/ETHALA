import { useTranslation } from "react-i18next";

import logoUrl from "@/assets/brand/ethala-logo-transparent.svg";
import { cn } from "@/lib/utils";

/**
 * The ETHALA lockup: the official mark and the name.
 *
 * ETHALA 1.2: the mark is TRANSPARENT — `ethala-logo-transparent.svg` is the
 * official vector with only its beige background rectangle removed (shapes,
 * proportions and colours untouched). No tile, no corner clipping, no
 * shadow: it sits directly on the ground. The square beige version stays the
 * source of the launcher icons and favicons, which are not changed here.
 * The name comes from `common.appName`. `tone="light"` sets the name in white
 * for a dark or photographic ground.
 */
export default function BrandMark({
  className,
  tone = "ink",
  size = "md",
  withName = true,
  nameClassName,
}: {
  className?: string;
  /** Extra classes for the name alone (the header lets it give way). */
  nameClassName?: string;
  tone?: "ink" | "light";
  /** `welcome`: the lockup of the first page (/welcome), reused by the
      desktop header on the Accueil screens. */
  size?: "md" | "lg" | "welcome";
  withName?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img
        src={logoUrl}
        alt=""
        aria-hidden="true"
        width={size === "welcome" ? 57 : size === "lg" ? 44 : 34}
        height={size === "welcome" ? 57 : size === "lg" ? 44 : 34}
        decoding="async"
        className={cn("brand-mark shrink-0 object-contain", size === "welcome" ? "size-[57px]" : size === "lg" ? "size-11" : "size-[2.125rem]")}
      />
      {withName && (
        <span
          className={cn(
            "font-semibold tracking-[0.06em]",
            size === "welcome" ? "text-[1.59375rem]" : size === "lg" ? "text-title" : "text-[1.0625rem]",
            tone === "light" ? "text-white" : size === "welcome" ? "text-primary" : "text-foreground",
            nameClassName,
          )}
        >
          {t("common.appName")}
        </span>
      )}
    </span>
  );
}
