import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { communeName, wilayaName, wilayaOfPlace } from "@/data/algeria";
import type { SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";

export { initialsOf } from "@/utils/format";

/** Cards show the wilaya first. Compact labels prefer the commune. */
export function useSitterPlace(format: "compact" | "card" = "compact") {
  const { t } = useTranslation();
  const lng = useAppLocale();
  return useCallback(
    (sitter: SitterProfile) => {
      const commune = communeName(sitter.communeCode, lng);
      const wilaya = wilayaName(wilayaOfPlace(sitter), lng);
      if (!commune) return t("location.wilayaOnly", { name: wilaya ?? "" });
      return format === "card" && wilaya ? [wilaya, commune].join(lng === "ar" ? "، " : ", ") : commune;
    },
    [t, lng, format],
  );
}
