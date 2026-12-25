import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useMapPick, usePickOutcome } from "./map-pick";

/**
 * Phone and narrow screens, « Choisir sur la carte »: the « Filtres » panel
 * stepped aside for the screen's own map. Under the map, in the row that
 * otherwise says « Touchez un repère pour l'ouvrir » (useless while the pins
 * are hidden), only the two answers: « Annuler » reopens the panel
 * unchanged, « Confirmer le lieu » reopens it with the point in its draft —
 * enabled once a tap has placed a point in Algeria. Where the point fell is
 * still announced to assistive technology.
 */
export default function MapPickBar({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { point, handoff } = useMapPick();
  const outcome = usePickOutcome(point);
  if (!handoff) return null;
  return (
    <div className={cn("map-pick-bar flex w-full gap-2", className)}>
      <p role="status" className="sr-only">{outcome.text ?? t("explore.place.mapAside")}</p>
      <Button type="button" variant="ghost" className="text-muted-foreground" onClick={handoff.cancel}>
        {t("common.cancel")}
      </Button>
      <Button type="button" className="flex-1" disabled={!point || !outcome.ok} onClick={() => point && outcome.ok && handoff.confirm(point)}>
        {t("locationPicker.confirm")}
      </Button>
    </div>
  );
}
