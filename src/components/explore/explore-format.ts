import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { communeName, wilayaName, wilayaOfPlace } from "@/data/algeria";
import type { Proximity } from "@/data/criteria";
import { pointWilaya, type LocationPoint } from "@/data/location";
import { useAppLocale } from "@/hooks/use-locale";

export { initialsOf } from "@/utils/format";

/** A place, the same words in both spaces. Cards show the wilaya first;
    compact labels (a pin) prefer the commune. */
export function usePlaceLabel(format: "compact" | "card" = "compact") {
  const { t } = useTranslation();
  const lng = useAppLocale();
  return useCallback(
    (given: { wilayaCode?: string | null; communeCode?: string | null }) => {
      const commune = communeName(given.communeCode, lng);
      const wilaya = wilayaName(wilayaOfPlace(given), lng);
      if (!commune) return t("location.wilayaOnly", { name: wilaya ?? "" });
      return format === "card" && wilaya ? [wilaya, commune].join(lng === "ar" ? "، " : ", ") : commune;
    },
    [t, lng, format],
  );
}

export type Where = {
  /** The first line: who is in the place asked for, or how many in all. */
  countText: string;
  /** The second line: who is elsewhere, or the place itself. */
  placeText: string | null;
  /** The two lines are one answer, never put on one row. */
  split?: boolean;
};

/**
 * Where the results really are. A place orders the results and removes nobody,
 * so « 1 pet-sitter · Tamanrasset » said something false about someone who
 * lives elsewhere: the place chosen is counted first, then the others.
 */
export function useWhere(space: "explore" | "feed") {
  const { t } = useTranslation();
  const lng = useAppLocale();
  return useCallback(
    (
      results: readonly { proximity: Proximity }[],
      asked: { wilaya: string | null; commune: string | null; point: LocationPoint | null },
      { label, byPrice = false }: { label: string | null; byPrice?: boolean },
    ): Where => {
      const plain = { countText: t(`${space}.count`, { count: results.length }), placeText: label };
      const commune = communeName(asked.commune, lng);
      const place = commune ?? wilayaName(asked.wilaya ?? (asked.point ? pointWilaya(asked.point) : null), lng);
      if (!place) return plain;
      const here = results.filter((r) => r.proximity.tier <= (commune ? 0 : 1)).length;
      const elsewhere = results.length - here;
      if (elsewhere === 0) {
        return here === 0
          ? { countText: t(`${space}.where.nobody`, { place }), placeText: null }
          : { countText: t(`${space}.where.here`, { count: here, place }), placeText: label === place ? null : label };
      }
      const order = elsewhere > 1 ? t(byPrice ? "explore.where.byPrice" : `${space}.where.byDistance`) : "";
      return {
        countText: here === 0 ? t(`${space}.where.nobody`, { place }) : t(`${space}.where.here`, { count: here, place }),
        placeText: t(here === 0 ? `${space}.where.only` : `${space}.where.also`, { count: elsewhere }) + order,
        split: true,
      };
    },
    [t, lng, space],
  );
}
