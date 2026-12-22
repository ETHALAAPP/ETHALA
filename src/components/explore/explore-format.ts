import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { communeName, wilayaName, wilayaOfPlace } from "@/data/algeria";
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
