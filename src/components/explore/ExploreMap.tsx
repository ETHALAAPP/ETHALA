import { Component, Suspense, lazy, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { List, MapPinOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { mapPrecondition, type MapFailure } from "./map-support";
import type { MapLibreMapProps } from "./MapLibreMap";

const MapLibreMap = lazy(() => import("./MapLibreMap"));

/** A failed download of the map chunk (offline) lands on the fallback, not
    on the app-wide crash screen. */
class ChunkBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Map failures (WebGL, offline, network)
 * says so in one line and hands back to the list, which always holds the
 * same results. `preview` is the card of the selected zone, laid over the
 * map's foot.
 */
/** Below md the floating tab bar covers the last 7rem (Layout's `pb-28`). */
const BAR_RESERVE_PX = 112;
const GAP_PX = 16;
const MIN_HEIGHT_PX = 320;

/** The map takes the height left between where it starts and the bottom of
    the screen (above the tab bar on a phone), measured, because what sits
    above it differs between Accueil, the results page and the sitter's feed. */
function useFillHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      if (el.offsetParent === null) return; // hidden behind the list
      const top = el.getBoundingClientRect().top + window.scrollY;
      const reserve = window.matchMedia("(min-width: 768px)").matches ? GAP_PX : BAR_RESERVE_PX;
      setHeight(Math.max(MIN_HEIGHT_PX, Math.round(window.innerHeight - top - reserve)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return [ref, height] as const;
}

export default function ExploreMap({
  onShowList,
  preview,
  className,
  ...props
}: Omit<MapLibreMapProps, "onFailure"> & { onShowList: () => void; preview?: ReactNode; className?: string }) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<MapFailure | null>(() => mapPrecondition());
  const [ref, height] = useFillHeight();

  return (
    <div ref={ref} style={height && !props.picker ? { height } : undefined} className={cn("relative h-[26rem] overflow-hidden rounded-3xl bg-muted", className)}>
      {failure ? (
        <div role="status" className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-card text-muted-foreground shadow-pill">
            <MapPinOff className="size-6" aria-hidden="true" />
          </span>
          <p className="max-w-[34ch] text-[0.9375rem] font-semibold text-foreground">{t("map.unavailable")}</p>
          <p className="max-w-[40ch] text-sm text-muted-foreground">{t(props.picker ? "locationPicker.mapUnavailable" : `map.failure.${failure}`)}</p>
          <Button type="button" variant="surface" onClick={onShowList}>
            {!props.picker && <List aria-hidden="true" />}
            {t(props.picker ? "needFlow.location.chooseManually" : "map.showList")}
          </Button>
        </div>
      ) : (
        <ChunkBoundary onError={() => setFailure("network")}>
          <Suspense
            fallback={
              <div role="status" className="flex size-full items-center justify-center text-sm text-muted-foreground">
                {t("map.loading")}
              </div>
            }
          >
            <MapLibreMap {...props} onFailure={(reason) => {
              props.picker?.onReady(false);
              setFailure(reason);
            }} />
          </Suspense>
        </ChunkBoundary>
      )}
      {!failure && preview}
    </div>
  );
}
