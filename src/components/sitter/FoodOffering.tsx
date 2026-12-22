import { FOOD_ICON } from "@/components/icons/domain-icons";
import { cn } from "@/lib/utils";
import type { FoodOffer } from "@/data/food";

/** The food icon alone, decorative: the words travel beside it, or in the
    accessible name of the control that carries it (a map cartouche). */
export function FoodIcon({ offer, className }: { offer: FoodOffer; className?: string }) {
  const Icon = FOOD_ICON[offer];
  return <Icon className={cn("size-4 shrink-0", className)} aria-hidden="true" data-food={offer} />;
}
