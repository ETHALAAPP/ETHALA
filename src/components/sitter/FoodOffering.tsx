import { Utensils } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import type { SitterProfile } from "@/data/types";

export default function FoodOffering({ sitter, className }: { sitter: SitterProfile; className?: string }) {
  const { t } = useTranslation();
  const provided = sitter.foodProvided ?? (sitter.care.feeding ? sitter.care.feeding === "sitterProvides" : null);
  const label = provided === true ? t("ethala14.food.provided") : provided === false ? t("ethala14.food.notProvided") : t("ethala14.food.unspecified");
  return (
    <span className={cn("flex w-fit max-w-full items-center gap-1.5 rounded-xl bg-secondary px-2.5 py-1 text-sm font-semibold text-foreground", className)}>
      <Utensils className="size-4 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
