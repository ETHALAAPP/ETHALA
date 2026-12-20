import { useState, type ComponentProps } from "react";
import { LocationFields } from "@/components/shared/fields";
import { placeName, wilayaPosition } from "@/data/algeria";
import { pointWilaya } from "@/data/location";
import LocationMethods from "./LocationMethods";
import PointLocationSheet from "./PointLocationSheet";

/** Account forms store administrative codes only, regardless of the input method. */
export default function AreaFields(props: ComponentProps<typeof LocationFields>) {
  const [mode, setMode] = useState<"administrative" | "map" | "gps" | null>(null);
  const [sheet, setSheet] = useState<"map" | "gps" | null>(null);
  const summary = placeName(props, props.locale);
  return (
    <div className="space-y-4">
      <LocationMethods value={mode} onChange={next => {
        if (next === "administrative") setMode(next);
        else setSheet(next);
      }} />
      {mode === "administrative" ? <LocationFields {...props} /> : (
        <>
          {summary && <p role="status" className="text-sm">{summary}</p>}
          {props.error && <p role="alert" className="text-sm text-destructive">{props.error}</p>}
        </>
      )}
      {sheet && (
        <PointLocationSheet
          mode={sheet}
          purpose="area"
          initial={wilayaPosition(props.wilayaCode)}
          onClose={() => setSheet(null)}
          onConfirm={point => {
            const wilayaCode = pointWilaya(point);
            if (!wilayaCode) return;
            props.onChange({ wilayaCode, communeCode: null });
            setMode(sheet);
          }}
        />
      )}
    </div>
  );
}
