import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { MapPin, X } from "lucide-react";

/** The card laid over the map's foot for the selected zone: one result, or a
    row to swipe through when the zone holds several. */
export default function ZonePreview({ name, precision, onClose, children }: { name: string | null; precision: "precise" | "area" | "commune" | "wilaya"; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    /* One panel holding the zone, its close button and its results — at a
       readable width on a wide map, so « Fermer » never drifts away from
       what it closes. */
    <div className="absolute inset-x-0 bottom-14 z-10 px-3 animate-fade-in">
      <div className="mx-auto w-full max-w-2xl rounded-3xl bg-card p-2 shadow-raised">
        <div className="flex items-center justify-between gap-2 ps-2">
          <div className="flex min-w-0 items-center gap-1.5 text-caption font-semibold text-foreground">
            <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0">
              <bdi className="block truncate">{name}</bdi>
              <span className="block font-normal text-muted-foreground">{t(`locationPicker.precision.${precision}`)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("map.closePreview")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-secondary active:scale-[0.95] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <ul role="list" className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none]">
          {children}
        </ul>
      </div>
    </div>
  );
}
