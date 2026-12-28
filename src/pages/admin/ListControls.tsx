import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function Pager({ page, total, size, change }: { page: number; total: number; size: number; change: (page: number) => void }) {
  const { t } = useTranslation();
  if (total <= size) return null;
  return (
    <div className="my-3 flex flex-wrap items-center justify-center gap-3">
      <Button variant="outline" disabled={!page} onClick={() => change(page - 1)}>
        {t("ops.prev")}
      </Button>
      <span aria-live="polite">
        {page + 1} / {Math.ceil(total / size)}
      </span>
      <Button variant="outline" disabled={(page + 1) * size >= total} onClick={() => change(page + 1)}>
        {t("ops.next")}
      </Button>
    </div>
  );
}
