import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import * as maplibregl from "maplibre-gl";
import { LocateFixed, Minus, Plus } from "lucide-react";

import { Magnifyingglass, ProgressIndicator } from "@/components/icons/symbols";
import { usePaneActive } from "@/components/layout/deck/pane";
import type { PositionError } from "@/hooks/use-device-position";
import type { PublicPoint } from "@/data/location";
import { afterArrival } from "@/lib/after-arrival";
import { motionReduced } from "@/lib/motion";
import { readMapView } from "@/lib/view-memory";
import { cn } from "@/lib/utils";

import MapPins, { type MapPinsConfig, type OwnPlace } from "./MapPins";
import { registerPickMap, setMapPickPoint, useMapPick } from "./map-pick";
import { FOCUS_FLIGHT, FOCUS_ZOOM, MAP_CAMERA, focusFlight } from "./map-config";
import { fitMap, keepView, mapKept, releaseMap, takeMap, type MapInstance } from "./map-pool";
import { classifyMapError, type Bbox, type MapFailure } from "./map-support";

/** The quiet « loading » word waits this long: most maps are drawn before. */
const PATIENCE_MS = 700;

export type MapLibreMapProps = {
  /** Whose camera this is (`map-pool.ts`): the map is kept for it when the
      screen is left, and comes back as it was. */
  context: string;
  /** Accessible name of the map region. */
  label: string;
  onFailure: (reason: MapFailure) => void;
  /** Results on the map: what it frames, the pins. */
  explore?: {
    places: PublicPoint[];
    pins: MapPinsConfig;
    /** Changes when the set being looked at changes (new filters): the map
        then frames it. Selection and panning never reframe. */
    frameKey: string;
    /** The person's own place, from any of the three ways to give it. */
    me: OwnPlace | null;
    /** Asks the device for the position (an explicit tap on « Ma position »). */
    onLocate: () => void;
    locating: boolean;
    /** Why the last « Ma position » gave no point (denied, timeout…), said on
        the map rather than failing silently. Null while none. */
    locateError: PositionError | null;
    onAreaSearch: (bbox: Bbox) => void;
  };
  /** Choosing one point: the map moves under a fixed mark. */
  picker?: { point: readonly [number, number]; onMove: (point: [number, number]) => void; onReady: (ready: boolean) => void; onMoving: (moving: boolean) => void };
  className?: string;
};

/** Framing a set of results: the same curve and pace as a selection. */
const flight = () => (motionReduced() ? { duration: 0 } : { curve: FOCUS_FLIGHT.curve, duration: FOCUS_FLIGHT.near });

/**
 * The one map of ETHALA: the basemap and camera limits come from
 * `map-config.ts`, the instance from `map-pool.ts` (kept across screens), the
 * markers from `MapPins.tsx`. Two uses, never both: `explore` or `picker`.
 */
export default function MapLibreMap({ context, label, onFailure, explore, picker, className }: MapLibreMapProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  /* « Choisir sur la carte » from the desktop « Filtres » panel picks on this
     map (`map-pick.ts`): the pins step back and a tap places the point. */
  const pick = useMapPick();
  const picking = Boolean(explore) && pick.active;
  useEffect(() => {
    if (!explore || !outer.current) return;
    return registerPickMap(outer.current);
  }, [explore ? 1 : 0]); // eslint-disable-line react-hooks/exhaustive-deps
  /* A kept map is ready in the layout effect that puts it back: React redraws
     before the paint, so it shows no loading state and no gap. */
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [patient, setPatient] = useState(true);
  const [moved, setMoved] = useState(false);
  const frame = useRef<string | null>(null);
  const shown = useRef<MapInstance | null>(null);

  /* The latest callbacks, read by the listener registered once. */
  const latest = useRef({ onFailure, picker });
  latest.current = { onFailure, picker };

  useLayoutEffect(() => {
    const host = container.current;
    if (!host) return;
    const start = latest.current.picker?.point;
    /* The frame this context was left with: the same results keep the camera
       where the person left it. */
    frame.current = start ? null : readMapView(context)?.frame ?? null;
    let taken: MapInstance | null = null;
    /* A picker opens on the point it is given: its camera is never kept. */
    const keep = () => {
      if (!start && taken) keepView(taken, frame.current);
    };
    const begin = () => {
      try {
        const instance = takeMap(
          host,
          context,
          {
            onReady: () => setMap(instance.map),
            onDrawn: () => {
              setDrawn(true);
              latest.current.picker?.onReady(true);
            },
            onFailure: (reason) => latest.current.onFailure(reason),
            onUserMove: () => setMoved(true),
            onMoveStart: () => latest.current.picker?.onMoving(true),
            onMoveEnd: () => {
              const { lat, lng } = instance.map.getCenter();
              latest.current.picker?.onMove([lat, lng]);
              latest.current.picker?.onMoving(false);
            },
          },
          t("map.attribution"),
          start ? { center: [start[1], start[0]], zoom: MAP_CAMERA.pickerZoom } : undefined,
        );
        taken = shown.current = instance;
      } catch {
        latest.current.onFailure(classifyMapError());
        return;
      }
      if (taken.ready) setMap(taken.map);
      if (taken.drawn) {
        setDrawn(true);
        latest.current.picker?.onReady(true);
      }
    };
    /* A kept map is back before the screen is drawn. A new one — a drawing
       context, its programs, a worker — waits for the screen to have landed. */
    let giveUp = () => {};
    if (mapKept(context)) begin();
    else giveUp = afterArrival(begin);
    window.addEventListener("pagehide", keep);
    return () => {
      giveUp();
      window.removeEventListener("pagehide", keep);
      keep();
      if (taken) releaseMap(taken);
    };
  }, [context]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    map?.getCanvas().setAttribute("aria-label", label);
  }, [map, label]);

  useEffect(() => {
    if (drawn) return;
    const timer = window.setTimeout(() => setPatient(false), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, [drawn]);

  const fit = useCallback(() => { if (shown.current) fitMap(shown.current); }, []);
  /* Sized in the same frame as its box: a panel opening beside it, or the
     phone's list giving way to it, never shows a stretched map. */
  useLayoutEffect(() => {
    const host = container.current;
    if (!host || !map) return;
    const observer = new ResizeObserver(() => {
      if (host.clientWidth && host.clientHeight) fit();
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [map, fit]);

  const onUnmoved = useCallback(() => setMoved(false), []);
  const zoom = (step: 1 | -1) => map?.easeTo({ zoom: Math.round(map.getZoom()) + step, duration: motionReduced() ? 0 : 260 });

  return (
    <div ref={outer} data-picking={(picking && pick.mode === "pick") || undefined} data-map-live={picking || undefined} className={cn("map-frame relative size-full", className)}>
      <div ref={container} role="region" aria-label={label} className="size-full" />
      {picker && drawn && (
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-primary bg-card text-primary shadow-raised">
          <LocateFixed className="size-5" />
        </span>
      )}
      <div role="status" className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
        {!drawn && !patient && (
          <span className="flex animate-fade-in items-center gap-2 rounded-full bg-raised px-4 py-2 text-sm text-foreground shadow-pill">
            <ProgressIndicator className="size-4 symbol-spin text-primary" aria-hidden="true" />
            {t("map.loading")}
          </span>
        )}
      </div>
      {map && (
        <div className="absolute end-3 top-3 grid gap-2">
          <div role="group" aria-label={t("map.zoom")} className="grid overflow-hidden rounded-full bg-raised shadow-pill">
            <MapButton label={t("map.zoomIn")} onClick={() => zoom(1)}><Plus /></MapButton>
            <MapButton label={t("map.zoomOut")} onClick={() => zoom(-1)}><Minus /></MapButton>
          </div>
          {explore && <Locate map={map} explore={explore} />}
        </div>
      )}
      {map && <Rest map={map} />}
      {map && explore && <Results map={map} fit={fit} explore={explore} frame={frame} moved={moved && !picking} onUnmoved={onUnmoved} />}
      {map && picking && <PickMark map={map} point={pick.point} mode={pick.mode} zoom={pick.zoom} mark={pick.mark} />}
    </div>
  );
}

/** The library listens to the pointer in the whole document, and measures its
    picture at each of its moves. While the page of the map waits, that would
    lay out a page nobody sees: what listens there rests with it. */
function Rest({ map }: { map: maplibregl.Map }) {
  const active = usePaneActive();
  useLayoutEffect(() => {
    if (active) return;
    const resting = [map.dragPan, map.boxZoom].filter((hand) => hand.isEnabled());
    resting.forEach((hand) => hand.disable());
    return () => resting.forEach((hand) => hand.enable());
  }, [map, active]);
  return null;
}

function MapButton({ label, busy, onClick, children, className }: { label: string; busy?: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} aria-busy={busy || undefined} onClick={onClick}
      className={cn("grid size-11 place-items-center text-primary transition-colors duration-150 ease-out active:bg-secondary [@media(hover:hover)]:hover:bg-secondary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-5", className)}>
      {children}
    </button>
  );
}

type Explore = NonNullable<MapLibreMapProps["explore"]>;

/** Picking on the explorer's map: a tap places the mark (the same mark as the
    in-panel picker), the camera glides to a point already chosen. */
function PickMark({ map, point, mode, zoom, mark }: { map: maplibregl.Map; point: readonly [number, number] | null; mode: "pick" | "show"; zoom: number | null; mark: boolean }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (mode !== "pick") return;
    const onClick = (event: maplibregl.MapMouseEvent) => setMapPickPoint([event.lngLat.lat, event.lngLat.lng]);
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [map, mode]);
  /* Picking: entering with a point already set shows it. */
  useEffect(() => {
    if (mode !== "pick" || !point) return;
    const center: [number, number] = [point[1], point[0]];
    if (!map.getBounds().contains(center)) map.easeTo({ center, duration: motionReduced() ? 0 : FOCUS_FLIGHT.near });
  }, [map, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  /* Showing: every new choice in the panel (a position found, a wilaya) is
     flown to at once, on the curve and pace of a selection. */
  useEffect(() => {
    if (mode !== "show" || !point) return;
    const center: [number, number] = [point[1], point[0]];
    map.flyTo({ center, zoom: zoom ?? map.getZoom(), ...(motionReduced() ? { duration: 0 } : focusFlight(map, center)) });
  }, [map, mode, point?.[0], point?.[1], zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!point) return setAt(null);
    const place = () => {
      const { x, y } = map.project([point[1], point[0]]);
      setAt({ x, y });
    };
    place();
    map.on("move", place);
    return () => {
      map.off("move", place);
    };
  }, [map, point]);
  if (!at || !mark) return null;
  return (
    <span
      aria-hidden="true"
      key={`${point?.[0]}:${point?.[1]}`}
      style={{ left: at.x, top: at.y }}
      className="map-pick-mark pointer-events-none absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-primary bg-card text-primary shadow-raised"
    >
      <LocateFixed className="size-5" />
    </span>
  );
}

/** « Ma position »: to the place already known, else the device is asked and
    the map goes there when it answers. */
function Locate({ map, explore }: { map: maplibregl.Map; explore: Explore }) {
  const { t } = useTranslation();
  const { me, onLocate, locating, locateError } = explore;
  const [wanted, setWanted] = useState(false);
  const go = useCallback((place: OwnPlace) => {
    const center: [number, number] = [place.point[1], place.point[0]];
    map.flyTo({ center, zoom: Math.max(map.getZoom(), FOCUS_ZOOM[place.precision]), ...focusFlight(map, center) });
  }, [map]);
  /* A locate that ended without a point leaves nothing to fly to: the next
     point, given elsewhere, must not move the map on its own. */
  useEffect(() => {
    if (locateError) setWanted(false);
  }, [locateError]);
  useEffect(() => {
    if (!wanted || !me) return;
    setWanted(false);
    go(me);
  }, [wanted, me, go]);
  return (
    <>
      <MapButton className="rounded-full bg-raised shadow-pill" label={t("map.myPosition")} busy={locating} onClick={() => {
        if (me) return go(me);
        setWanted(true);
        onLocate();
      }}>
        <LocateFixed className={locating ? "symbol-pulse" : undefined} aria-hidden="true" />
      </MapButton>
      {/* Always mounted so the message is announced when it appears. */}
      <div role="status" className="pointer-events-none absolute end-0 top-full mt-2 w-max max-w-[min(18rem,70vw)]">
        {locateError && !locating && !me && (
          <p className="animate-fade-in rounded-2xl bg-raised px-3.5 py-2.5 text-sm text-foreground shadow-pill">{t(`needFlow.location.error.${locateError}`)}</p>
        )}
      </div>
    </>
  );
}

function Results({ map, fit, explore, frame, moved, onUnmoved }: {
  map: maplibregl.Map;
  /** The map is as large as its box: what is framed is framed for that. */
  fit: () => void;
  explore: Explore;
  frame: { current: string | null };
  moved: boolean;
  onUnmoved: () => void;
}) {
  const { t } = useTranslation();
  const { places, pins, frameKey, me, onAreaSearch } = explore;


  useLayoutEffect(() => {
    if (frame.current === frameKey) return;
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    if (!width || !height || places.length === 0) return;
    const first = frame.current === null;
    frame.current = frameKey;
    fit();
    const bounds = new maplibregl.LngLatBounds();
    for (const { point: [lat, lng] } of places) bounds.extend([lng, lat]);
    /* The controls stand in a column on the inline end (left in Arabic): that
       side keeps a wider margin and no pin is framed under them. */
    const rtl = document.dir === "rtl";
    const side = Math.min(56, width * 0.12);
    map.fitBounds(bounds, {
      padding: { top: 72, bottom: 40, left: rtl ? side + 32 : side, right: rtl ? side : side + 32 },
      maxZoom: MAP_CAMERA.frameZoom,
      ...(first ? { duration: 0 } : flight()),
    });
    onUnmoved();
  }, [map, fit, frameKey, places, frame, onUnmoved]);

  return (
    <>
      <MapPins map={map} config={pins} me={me} />
      {moved && (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-16">
          <button
            type="button"
            onClick={() => {
              const b = map.getBounds();
              onAreaSearch([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
              onUnmoved();
            }}
            className="pointer-events-auto inline-flex min-h-11 animate-fade-in items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold text-foreground shadow-raised transition-transform duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <Magnifyingglass className="size-4 shrink-0" aria-hidden="true" />
            {t("map.searchArea")}
          </button>
        </div>
      )}
    </>
  );
}
