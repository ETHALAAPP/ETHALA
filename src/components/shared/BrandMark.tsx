import { PawPrint } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

/**
 * The ETHALA lockup: the terracotta paw on its soft tile, and the name.
 *
 * Not a logo — PRODUCT.md records that a real brand asset set exists or is
 * being produced, and this stands in for it without inventing a mark. The paw
 * is one of the few deliberate places terracotta appears (non-interactive).
 * The name comes from `common.appName` so it reads ETHALA in Arabic.
 */
export default function BrandMark({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-full bg-brand-soft text-brand"
      >
        <PawPrint className="size-[1.125rem]" strokeWidth={2.25} />
      </span>
      <span className="text-lg font-semibold tracking-tight text-foreground">
        {t("common.appName")}
      </span>
    </span>
  );
}
