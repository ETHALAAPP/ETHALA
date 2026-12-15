import { forwardRef } from "react";
import { useTranslation } from "react-i18next";
import { MapPin } from "lucide-react";

import { FoodIcon } from "@/components/sitter/FoodOffering";
import { FOOD_LABEL_KEY, FOOD_OFFERS } from "@/data/food";
import { cn } from "@/lib/utils";

/**
 * What the owner's map shows, said UNDER it (ETHALA 1.5, Gate B Q1): nothing
 * is written over the map but the cartouches. The privacy rule (a commune or
 * a wilaya, never an address), how many results are in the list only, and
 * the three food icons with their words.
 *
 * Focusable (`tabIndex={-1}`) so « Passer la carte » can land here.
 */
const MapLegend = forwardRef<HTMLDivElement, { unplaced: number; id?: string; className?: string }>(function MapLegend({ unplaced, id, className }, ref) {
  const { t } = useTranslation();
  return (
    <div
      ref={ref}
      id={id}
      tabIndex={-1}
      className={cn("flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-1 text-caption text-muted-foreground focus:outline-none", className)}
    >
      <p className="flex max-w-[54ch] items-start gap-1.5">
        <MapPin className="mt-px size-4 shrink-0" aria-hidden="true" />
        <span>
          {t("map.privacyNote")}
          {unplaced > 0 && (
            <>
              {" "}
              <span className="font-medium text-foreground">{t("map.unplacedShort", { count: unplaced })}</span>
            </>
          )}
        </span>
      </p>
      <ul role="list" aria-label={t("map.foodKey")} className="flex flex-wrap gap-x-3.5 gap-y-0.5">
        {FOOD_OFFERS.map((offer) => (
          <li key={offer} className="inline-flex items-center gap-1.5">
            <FoodIcon offer={offer} className="size-4" />
            {t(FOOD_LABEL_KEY[offer])}
          </li>
        ))}
      </ul>
    </div>
  );
});

export default MapLegend;
