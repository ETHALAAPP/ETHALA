import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { communeName, wilayaName, wilayaOfPlace } from "@/data/algeria";
import type { SitterProfile } from "@/data/types";
import { useAppLocale } from "@/hooks/use-locale";

export { initialsOf } from "@/utils/format";

/** Where a sitter said they are: the commune, else the wilaya. Never a raw id. */
export function useSitterPlace() {
  const { t } = useTranslation();
  const lng = useAppLocale();
  return useCallback(
    (sitter: SitterProfile) => communeName(sitter.communeCode, lng) ?? t("location.wilayaOnly", { name: wilayaName(wilayaOfPlace(sitter), lng) ?? "" }),
    [t, lng],
  );
}
