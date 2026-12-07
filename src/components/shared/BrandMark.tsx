import { useTranslation } from "react-i18next";

import logoUrl from "@/assets/brand/ethala-logo.svg";
import { cn } from "@/lib/utils";

/**
 * The ETHALA lockup: the official mark (`src/assets/brand/ethala-logo.svg`,
 * shapes, proportions and colours untouched) and the name.
 *
 * The mark is drawn on its own beige square, shown with an app-icon corner.
 * The name comes from `common.appName`. `tone="light"` sets the name in white
 * for a dark or photographic ground (the welcome screen).
 */
export default function BrandMark({
  className,
  tone = "ink",
  size = "md",
  withName = true,
}: {
  className?: string;
  tone?: "ink" | "light";
  size?: "md" | "lg";
  withName?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img
        src={logoUrl}
        alt=""
        aria-hidden="true"
        width={size === "lg" ? 44 : 34}
        height={size === "lg" ? 44 : 34}
        decoding="async"
        className={cn(
          "shrink-0 shadow-[0_1px_2px_hsl(var(--shadow)/0.12)]",
          size === "lg" ? "size-11 rounded-[0.8rem]" : "size-[2.125rem] rounded-[0.65rem]",
        )}
      />
      {withName && (
        <span
          className={cn(
            "font-semibold tracking-[0.06em]",
            size === "lg" ? "text-xl" : "text-[1.0625rem]",
            tone === "light" ? "text-white" : "text-foreground",
          )}
        >
          {t("common.appName")}
        </span>
      )}
    </span>
  );
}
