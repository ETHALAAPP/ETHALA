import { useTranslation } from "react-i18next";

import { FOOD_ICON } from "@/components/icons/domain-icons";
import { cn } from "@/lib/utils";
import { FOOD_LABEL_KEY, foodOffer, type FoodOffer } from "@/data/food";
import type { SitterProfile } from "@/data/types";

/** The food icon alone, decorative: the words travel beside it, or in the
    accessible name of the control that carries it (a map cartouche). */
export function FoodIcon({ offer, className }: { offer: FoodOffer; className?: string }) {
  const Icon = FOOD_ICON[offer];
  return <Icon className={cn("size-4 shrink-0", className)} aria-hidden="true" data-food={offer} />;
}

/** Whether the sitter supplies the food, as an icon and its words. */
export default function FoodOffering({ sitter, className }: { sitter: SitterProfile; className?: string }) {
  const { t } = useTranslation();
  const offer = foodOffer(sitter);
  return (
    <span
      data-food={offer}
      className={cn("flex w-fit max-w-full items-center gap-1.5 rounded-xl bg-secondary px-2.5 py-1 text-sm font-semibold text-foreground", className)}
    >
      <FoodIcon offer={offer} />
      {t(FOOD_LABEL_KEY[offer])}
    </span>
  );
}
