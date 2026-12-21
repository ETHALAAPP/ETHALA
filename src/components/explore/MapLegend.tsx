import { forwardRef } from "react";
import { useTranslation } from "react-i18next";

import { FoodIcon } from "@/components/sitter/FoodOffering";
import { FOOD_LABEL_KEY, FOOD_OFFERS } from "@/data/food";
import { cn } from "@/lib/utils";

/**
 * Focusable (`tabIndex={-1}`) so « Passer la carte » can land here.
 */
const MapLegend = forwardRef<HTMLDivElement, { unplaced: number; id?: string; className?: string; food?: boolean }>(function MapLegend({ unplaced, id, className, food = true }, ref) {
  const { t } = useTranslation();
  return (
    <div
      ref={ref}
      id={id}
      tabIndex={-1}
      className={cn("flex shrink-0 flex-col items-center gap-1 px-1 text-caption text-muted-foreground focus:outline-none", className)}
    >
      {/* The food key reads the sitters' cartouches; requests carry none. */}
      {food && <ul role="list" aria-label={t("map.foodKey")} className="flex w-full items-start justify-evenly gap-2 text-center">
        {FOOD_OFFERS.map((offer) => (
          <li key={offer} className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 [overflow-wrap:anywhere] sm:flex-row sm:gap-1.5">
            <FoodIcon offer={offer} className="size-4 shrink-0" />
            {t(FOOD_LABEL_KEY[offer])}
          </li>
        ))}
      </ul>}
      {unplaced > 0 && <p>{t("map.unplacedShort", { count: unplaced })}</p>}
    </div>
  );
});

export default MapLegend;
