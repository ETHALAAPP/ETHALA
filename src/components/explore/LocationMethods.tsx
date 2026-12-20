import { Check, LocateFixed, Map, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

type Mode = "administrative" | "gps" | "map";

export default function LocationMethods({ value, onChange }: { value: Mode | null; onChange: (mode: Mode) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("needFlow.location.methodLabel")} className="grid gap-2">
      {([
        { value: "gps", label: t("locationPicker.gps"), icon: LocateFixed },
        { value: "map", label: t("locationPicker.map"), icon: Map },
        { value: "administrative", label: t("locationPicker.administrative"), icon: MapPin },
      ] as const).map(({ value: mode, label, icon: Icon }) => (
        <button
          key={mode}
          type="button"
          aria-pressed={value === mode}
          aria-expanded={mode === "administrative" ? value === mode : undefined}
          aria-haspopup={mode === "administrative" ? undefined : "dialog"}
          onClick={() => onChange(mode)}
          className={cn(
            "surface surface-press flex min-h-14 items-center gap-3 rounded-xl border-2 px-3 text-start text-sm font-semibold focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
            value === mode ? "border-primary" : "border-transparent",
          )}
        >
          <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <span className="flex-1">{label}</span>
          {value === mode && <Check className="size-5 shrink-0 text-primary" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}
