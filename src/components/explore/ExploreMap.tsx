import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { List, MapPinOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { MAP_LAND } from "./map-config";
import { mapPrecondition, type MapFailure } from "./map-support";
import type { MapLibreMapProps } from "./MapLibreMap";

const load = () => import("./MapLibreMap");
const MapLibreMap = lazy(load);

/** Fetch the map's code ahead of the screen that shows it. */
export const prefetchMap = () => {
  if (!mapPrecondition()) void load().catch(() => {});
};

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
 * The map's frame: the land colour under it (so tiles complete a ground
 * instead of flashing over white), and what it says when there is no map
 * (WebGL, offline, network) — one line, and the way back to the list, which
 * always holds the same results. Connection back, the map is tried again.
 */
export default function ExploreMap({
  onShowList,
  onFailureChange,
  className,
  ...props
}: Omit<MapLibreMapProps, "onFailure"> & {
  /** « Voir la liste » on a failed map; left out where the list already
      stands beside it. */
  onShowList?: () => void;
  /** Told when the map gives up, so the caller can drop what describes it. */
  onFailureChange?: (failed: boolean) => void;
}) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<MapFailure | null>(() => mapPrecondition());
  useEffect(() => {
    onFailureChange?.(failure !== null);
    if (!failure || failure === "webgl") return;
    const retry = () => setFailure(mapPrecondition());
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failure]);
  const fail = (reason: MapFailure) => {
    props.picker?.onReady(false);
    setFailure(reason);
  };

  return (
    <div className={cn("relative overflow-hidden rounded-3xl", failure && "bg-muted", className)} style={failure ? undefined : { backgroundColor: MAP_LAND }}>
      {failure ? (
        <div role="status" className="flex size-full animate-fade-in flex-col items-center justify-center gap-3 p-6 text-center">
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
        <ChunkBoundary onError={() => fail("network")}>
          <Suspense fallback={null}>
            <MapLibreMap {...props} onFailure={fail} />
          </Suspense>
        </ChunkBoundary>
      )}
    </div>
  );
}
