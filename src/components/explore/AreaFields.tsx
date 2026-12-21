import { useState, type ComponentProps } from "react";
import { LocationFields } from "@/components/shared/fields";
import { placeName, wilayaPosition } from "@/data/algeria";
import { pointWilaya } from "@/data/location";
import LocationMethods, { type LocationMode } from "./LocationMethods";
import PointPicker from "./PointPicker";

/** Account forms store administrative codes only, regardless of the input method. */
export default function AreaFields(props: ComponentProps<typeof LocationFields>) {
  const [mode, setMode] = useState<LocationMode | null>(null);
  const [open, setOpen] = useState<LocationMode | null>(null);
  const summary = placeName(props, props.locale);
  const point = (method: "map" | "gps") => (
    <PointPicker
      mode={method}
      purpose="area"
      initial={wilayaPosition(props.wilayaCode)}
      onCancel={() => setOpen("administrative")}
      onConfirm={(picked) => {
        const wilayaCode = pointWilaya(picked);
        if (!wilayaCode) return;
        props.onChange({ wilayaCode, communeCode: null });
        setMode(method);
        setOpen(null);
      }}
    />
  );
  return (
    <div className="space-y-4">
      <LocationMethods
        value={mode}
        open={open}
        onToggle={(next) => {
          if (open === next) return setOpen(null);
          setOpen(next);
          if (next === "administrative") setMode(next);
        }}
        panels={{ gps: point("gps"), map: point("map"), administrative: <LocationFields {...props} /> }}
      />
      {open !== "administrative" && (
        <>
          {summary && <p role="status" className="text-sm">{summary}</p>}
          {props.error && <p role="alert" className="text-sm text-destructive">{props.error}</p>}
        </>
      )}
    </div>
  );
}
