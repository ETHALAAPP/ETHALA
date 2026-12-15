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
function useFillHeight(extra: number, enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const measure = () => {
      if (el.offsetParent === null) return; // hidden behind the list
      const top = el.getBoundingClientRect().top + window.scrollY;
      const reserve = (window.matchMedia("(min-width: 768px)").matches ? GAP_PX : BAR_RESERVE_PX) + extra;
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
  }, [extra, enabled]);
  return [ref, enabled ? height : null] as const;
}

export default function ExploreMap({
  onShowList,
  preview,
  sizing = "fill",
  reserve = 0,
  onFailureChange,
  className,
  ...props
}: Omit<MapLibreMapProps, "onFailure"> & {
  /** « Voir la liste » on a failed map; left out where the list already
      stands beside it. */
  onShowList?: () => void;
  preview?: ReactNode;
  /** `fill`: as tall as the screen allows below where it starts; `parent`:
      the caller's box decides (the wide Explorer's sticky column). */
  sizing?: "fill" | "parent";
  /** Pixels kept free under the map in `fill` (what the caller draws there). */
  reserve?: number;
  /** Told when the map gives up, so the caller can drop what describes it. */
  onFailureChange?: (failed: boolean) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const [failure, setFailureState] = useState<MapFailure | null>(() => mapPrecondition());
  const setFailure = (reason: MapFailure) => {
    setFailureState(reason);
    onFailureChange?.(true);
  };
  const reported = useRef(false);
  useLayoutEffect(() => {
    if (failure && !reported.current) onFailureChange?.(true);
    reported.current = true;
    // Once, for a precondition known before the first paint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [ref, height] = useFillHeight(reserve, sizing === "fill" && !props.picker);

  return (
    <div ref={ref} style={height ? { height } : undefined} className={cn("relative overflow-hidden rounded-3xl bg-muted", sizing === "fill" && "h-[26rem]", className)}>
      {failure ? (
        <div role="status" className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-card text-muted-foreground shadow-pill">
            <MapPinOff className="size-6" aria-hidden="true" />
          </span>
          <p className="max-w-[34ch] text-ui font-semibold text-foreground">{t("map.unavailable")}</p>
          <p className="max-w-[40ch] text-sm text-muted-foreground">{t(props.picker ? "locationPicker.mapUnavailable" : `map.failure.${failure}`)}</p>
          {onShowList && (
            <Button type="button" variant="surface" onClick={onShowList}>
              {!props.picker && <List aria-hidden="true" />}
              {t(props.picker ? "needFlow.location.chooseManually" : "map.showList")}
            </Button>
          )}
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
