import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Specimen from "@/components/admission/Specimen";
import { Button } from "@/components/ui/button";
import type { Specimen as Sample } from "@/data/identity-specimens";

export default function Evidence({ sample, title }: { sample: Sample; title: string }) {
  const { t } = useTranslation();
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const view = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number }>();
  return (
    <>
      <div
        ref={view}
        tabIndex={0}
        role="region"
        aria-label={title}
        className="aspect-[3/2] overflow-auto rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
        style={{ touchAction: zoom > 1 ? "none" : "auto", cursor: zoom > 1 ? "grab" : "auto", direction: "ltr" }}
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          const node = e.currentTarget;
          node.setPointerCapture(e.pointerId);
          start.current = { x: node.scrollLeft + e.clientX, y: node.scrollTop + e.clientY };
        }}
        onPointerMove={(e) => {
          if (!start.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          e.currentTarget.scrollTo(start.current.x - e.clientX, start.current.y - e.clientY);
        }}
      >
        <div className="grid place-items-center" style={{ width: zoom * 100 + "%", aspectRatio: "3/2" }}>
          <div className="w-full" style={{ transform: "rotate(" + turn * 90 + "deg) scale(" + (turn % 2 ? 2 / 3 : 1) + ")" }}>
            <Specimen specimen={sample} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-1 text-caption">
          {t("ops.zoom")}
          <input
            className="w-16 min-w-0 flex-1 accent-primary"
            type="range"
            min={1}
            max={5}
            step={0.25}
            value={zoom}
            onChange={(e) => setZoom(e.target.valueAsNumber)}
          />
        </label>
        <Button size="sm" variant="ghost" onClick={() => setTurn((turn + 1) % 4)}>
          {t("ops.rotate")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setZoom(1);
            setTurn(0);
            view.current?.scrollTo(0, 0);
          }}
        >
          {t("ops.reset")}
        </Button>
      </div>
    </>
  );
}
