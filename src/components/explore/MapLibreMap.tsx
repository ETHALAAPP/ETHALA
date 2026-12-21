import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { Loader2, LocateFixed, Search } from "lucide-react";

import type { PositionError } from "@/hooks/use-device-position";
import { privacyRing } from "@/data/location";
import { cn } from "@/lib/utils";

import { ALGERIA_MAP_BOUNDS, MAP_STYLE_URL, classifyMapError, type Bbox, type MapFailure } from "./map-support";
import MapCartouches, { type MapCartouchesConfig } from "./MapCartouches";
import type { MapZone } from "./zones";

const START: { center: [number, number]; zoom: number } = { center: [2.6, 31.5], zoom: 3.9 };
const LOAD_TIMEOUT_MS = 15_000;

// Vite's optimized dependency and production chunk do not sit beside the upstream worker.
maplibregl.setWorkerUrl(workerUrl);

export type MapLibreMapProps = {
  zones: MapZone[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Changes when the set being looked at changes (new filters): the map
      then frames it. Selection and panning never reframe. */
  frameKey: string;
  /** The person's own coarse position, when known this visit. */
  userPoint: readonly [number, number] | null;
  /** Asks for the position (an explicit tap on « Ma position »). */
  onLocate: () => void;
  locating: boolean;
  /** Why the last « Ma position » gave no point (denied, timeout…), said on
      the map rather than failing silently. Null while none. */
  locateError: PositionError | null;
  onAreaSearch: (bbox: Bbox) => void;
  onFailure: (reason: MapFailure) => void;
  /** A private, draft-only selection mode sharing the same map configuration. */
  picker?: { point: readonly [number, number]; onMove: (point: [number, number]) => void; onReady: (ready: boolean) => void; onMoving: (moving: boolean) => void };
  /** Accessible name of the map region. */
  label: string;
  /** ETHALA 1.5 (owner Explorer): sitters drawn as cartouches instead of
      zone markers. `zones` still frame the map and draw privacy areas. */
  cartouches?: MapCartouchesConfig;
  /** ETHALA 1.6: keep this map alive when its screen is left, so a return
      shows it as it was — tiles, camera — instead of loading it again. One
      map per key; never for the picker. */
  persistKey?: string;
  className?: string;
};

/* ---- Kept maps --------------------------------------------------------
   A loaded explorer map is parked (its MapLibre container detached, the
   instance alive) when its screen unmounts, and put back by the next mount
   with the same key, direction and language. Its handlers read the mounted
   component through `bind`; a parked map has none and stays silent. */
type Binding = {
  onFailure: (reason: MapFailure) => void;
  setReady: (ready: boolean) => void;
  setMoved: (moved: boolean) => void;
};
type Parked = { signature: string; map: maplibregl.Map; el: HTMLDivElement; bind: { current: Binding | null }; frame: string | null };
const PARKED = new Map<string, Parked>();
const parkSignature = (key: string, language: string) => `${key}|${document.dir}|${language}`;
function parkedFor(key: string | undefined, language: string): Parked | null {
  if (!key) return null;
  const parked = PARKED.get(key);
  if (!parked) return null;
  if (parked.signature === parkSignature(key, language)) return parked;
  // Built for another direction or language: its controls would be wrong.
  parked.map.remove();
  PARKED.delete(key);
  return null;
}

function pointsBounds(points: readonly (readonly [number, number])[]): maplibregl.LngLatBounds | null {
  if (points.length === 0) return null;
  const bounds = new maplibregl.LngLatBounds();
  for (const [lat, lng] of points) bounds.extend([lng, lat]);
  return bounds;
}

/* Reduced motion, from the device OR from Paramètres › Préférences (the
   `reduce-motion` class): the renderer only knows the device setting, so every
   camera move asks both and jumps instead of flying when either is on. */
function motionReduced(): boolean {
  return (
    document.documentElement.classList.contains("reduce-motion") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
const stillCamera = (): { duration?: number } => (motionReduced() ? { duration: 0 } : {});
function flyOrJump(map: maplibregl.Map, target: { center: maplibregl.LngLatLike; zoom: number }) {
  if (motionReduced()) map.jumpTo(target);
  else map.flyTo(target);
}

export default function MapLibreMap({
  zones,
  selectedId,
  onSelect,
  frameKey,
  userPoint,
  onLocate,
  locating,
  locateError,
  onAreaSearch,
  onFailure,
  picker,
  label,
  cartouches,
  persistKey,
  className,
}: MapLibreMapProps) {
  const { t, i18n } = useTranslation();
  const keep = picker ? undefined : persistKey;
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>());
  const userMarker = useRef<maplibregl.Marker | null>(null);
  /* A kept map turns ready in the layout effect that puts it back: React
     redraws before paint, so it shows no loading message, no gap. */
  const [ready, setReady] = useState(false);
  /* The frame it was left with: a return with the same results keeps the
     camera where the person left it. */
  const keptFrame = useRef<string | null>(null);
  const lastFrame = useRef<string | null>(null);
  const [moved, setMoved] = useState(false);
  const wantRecenter = useRef(false);
  const zonesById = useMemo(() => new Map(zones.map((zone) => [zone.id, zone])), [zones]);

  /* The latest callbacks, read by handlers registered once at creation. */
  const latest = useRef({ onSelect, onFailure, picker, cartouches: Boolean(cartouches) });
  latest.current = { onSelect, onFailure, picker, cartouches: Boolean(cartouches) };

  /* ------------------------------------------------------------- create */
  /* Before paint, so a kept map is back in place in the very frame (and in
     the screen transition's picture of the arriving page). */
  useLayoutEffect(() => {
    const host = container.current;
    if (!host) return;
    const selection = latest.current.picker;
    const binding: Binding = {
      onFailure: (reason) => latest.current.onFailure(reason),
      setReady,
      setMoved,
    };
    const markerMap = markers.current;
    const releaseMarkers = () => {
      markerMap.forEach(({ marker }) => marker.remove());
      markerMap.clear();
      userMarker.current?.remove();
      userMarker.current = null;
    };

    const parked = parkedFor(keep, i18n.language);
    if (parked && keep) {
      PARKED.delete(keep);
      host.append(parked.el);
      parked.bind.current = binding;
      mapRef.current = parked.map;
      keptFrame.current = parked.frame;
      parked.map.getCanvas().setAttribute("aria-label", label);
      parked.map.resize();
      setReady(true);
      return () => {
        releaseMarkers();
        parked.bind.current = null;
        parked.el.remove();
        parked.frame = lastFrame.current;
        mapRef.current = null;
        PARKED.get(keep)?.map.remove();
        PARKED.set(keep, parked);
      };
    }

    const el = document.createElement("div");
    el.className = "size-full";
    host.append(el);
    const bind: { current: Binding | null } = { current: binding };
    let failed = false;
    const fail = (reason: MapFailure) => {
      if (failed) return;
      failed = true;
      bind.current?.onFailure(reason);
    };

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: el,
        style: MAP_STYLE_URL,
        center: selection ? [selection.point[1], selection.point[0]] : START.center,
        zoom: selection ? 12 : START.zoom,
        minZoom: 3,
        maxZoom: 17,
        maxBounds: ALGERIA_MAP_BOUNDS,
        renderWorldCopies: false,
        dragRotate: false,
        maxPitch: 0,
        touchPitch: false,
        cooperativeGestures: false,
        attributionControl: { compact: true },
        locale: {
          "NavigationControl.ZoomIn": t("map.zoomIn"),
          "NavigationControl.ZoomOut": t("map.zoomOut"),
        },
      });
    } catch {
      fail(classifyMapError());
      el.remove();
      return;
    }
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), document.dir === "rtl" ? "top-left" : "top-right");
    map.getCanvas().setAttribute("aria-label", label);

    const timer = window.setTimeout(() => {
      fail("network");
    }, LOAD_TIMEOUT_MS);

    let loaded = false;
    map.on("error", () => {
      if (!loaded) fail(classifyMapError());
    });

    map.on("load", () => {
      loaded = true;
      window.clearTimeout(timer);
      if (selection) {
        bind.current?.setReady(true);
        latest.current.picker?.onReady(true);
        return;
      }
      map.addSource("privacy-areas", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      const primary = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim().split(/\s+/).join(", ");
      const areaColor = `hsl(${primary})`;
      map.addLayer({ id: "privacy-fill", type: "fill", source: "privacy-areas", paint: { "fill-color": areaColor, "fill-opacity": 0.14 } });
      map.addLayer({ id: "privacy-outline", type: "line", source: "privacy-areas", paint: { "line-color": areaColor, "line-opacity": 0.8, "line-width": 1.5, "line-dasharray": [2, 2] } });
      map.addSource("zones", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterRadius: 46,
        clusterMaxZoom: 13,
        clusterProperties: { total: ["+", ["get", "count"]] },
      });
      /* Invisible: it only makes the source's features queryable. */
      map.addLayer({ id: "zones-hit", type: "circle", source: "zones", paint: { "circle-radius": 0, "circle-opacity": 0 } });
      bind.current?.setReady(true);
    });

    /* « Rechercher dans cette zone » appears after the PERSON moved the map
       — never after the map framed results itself. */
    if (selection) map.on("movestart", () => latest.current.picker?.onMoving(true));
    map.on("moveend", (event) => {
      if (selection) {
        const { lat, lng } = map.getCenter();
        latest.current.picker?.onMove([lat, lng]);
        latest.current.picker?.onMoving(false);
        return;
      }
      if ((event as { originalEvent?: Event }).originalEvent) bind.current?.setMoved(true);
    });

    return () => {
      window.clearTimeout(timer);
      releaseMarkers();
      mapRef.current = null;
      bind.current = null;
      el.remove();
      if (keep && loaded && !failed) {
        PARKED.get(keep)?.map.remove();
        PARKED.set(keep, { signature: parkSignature(keep, i18n.language), map, el, bind, frame: lastFrame.current });
      } else {
        map.remove();
      }
    };
    /* Created once per mount, on purpose (see the header). */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------- markers */
  const draw = useRef<() => void>(() => {});
  draw.current = () => {
    const map = mapRef.current;
    if (!map || !map.getSource("zones") || !map.isSourceLoaded("zones")) return;
    /* Cartouches are drawn by their own layer, not as markers. */
    if (latest.current.cartouches) {
      markers.current.forEach(({ marker }) => marker.remove());
      markers.current.clear();
      return;
    }
    const seen = new Set<string>();
    for (const raw of map.querySourceFeatures("zones")) {
      const feature = raw as unknown as { properties: Record<string, unknown> | null; geometry: { coordinates: [number, number] } };
      const props = feature.properties ?? {};
      const coords = feature.geometry.coordinates;
      const cluster = Boolean(props.cluster);
      const key = cluster ? `c:${props.cluster_id}` : `z:${props.id}`;
      if (seen.has(key)) continue;
      const zone = cluster ? null : zonesById.get(String(props.id));
      if (!cluster && !zone) continue;
      seen.add(key);
      let entry = markers.current.get(key);
      if (!entry) {
        const el = document.createElement("button");
        el.type = "button";
        /* Before the Marker: it adds role="img" to an element without one. */
        el.setAttribute("role", "button");
        el.classList.add("ethala-pin");
        const marker = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(coords).addTo(map);
        entry = { marker, el };
        markers.current.set(key, entry);
        if (cluster) {
          const clusterId = Number(props.cluster_id);
          el.addEventListener("click", async (e) => {
            e.stopPropagation();
            try {
              const source = map.getSource<maplibregl.GeoJSONSource>("zones");
              const zoom = await source?.getClusterExpansionZoom(clusterId);
              if (zoom != null && el.isConnected) map.easeTo({ center: marker.getLngLat(), zoom: zoom + 0.3, ...stillCamera() });
            } catch {
              // The source may have changed while the worker was expanding the cluster.
            }
          });
        } else {
          const id = String(props.id);
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            latest.current.onSelect(id);
            map.easeTo({ center: marker.getLngLat(), offset: [0, -60], ...stillCamera() });
          });
        }
      }
      const { el, marker } = entry;
      const previous = marker.getLngLat();
      if (previous.lng !== coords[0] || previous.lat !== coords[1]) marker.setLngLat(coords);
      if (cluster) {
        const total = Number(props.total) || 0;
        el.dataset.variant = "cluster";
        el.textContent = String(total);
        el.setAttribute("aria-label", t("map.cluster", { count: total }));
        continue;
      }
      if (!zone) continue;
      const isSelected = zone.id === selectedId;
      el.dataset.variant = zone.art ? "art" : zone.label ? "price" : zone.count > 1 ? "count" : "dot";
      el.setAttribute("aria-pressed", String(isSelected));
      el.setAttribute("aria-label", zone.name);
      el.dataset.approximate = String(Boolean(zone.approximate));
      /* Rebuilt only when what it shows changed: a marker is redrawn on every
         frame of a pan. */
      const signature = `${zone.art ?? ""}|${zone.label ?? ""}|${zone.count}`;
      if (el.dataset.sig !== signature) {
        el.dataset.sig = signature;
        el.replaceChildren();
        if (zone.art) {
          const img = document.createElement("img");
          img.src = zone.art;
          img.alt = "";
          el.append(img);
          if (zone.count > 1) {
            const badge = document.createElement("span");
            badge.className = "ethala-pin__badge";
            badge.textContent = String(zone.count);
            el.append(badge);
          }
        } else if (zone.label || zone.count > 1) {
          el.textContent = zone.label ?? String(zone.count);
        }
      }
    }
    for (const [key, { marker }] of markers.current) {
      if (!seen.has(key)) {
        marker.remove();
        markers.current.delete(key);
      }
    }
  };

  /* Markers follow the source as it re-clusters on zoom. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const onRender = () => draw.current();
    map.on("render", onRender);
    return () => {
      map.off("render", onRender);
    };
  }, [ready]);

  /* New data: the source is replaced, the clusters recomputed. */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    map.getSource<maplibregl.GeoJSONSource>("zones")?.setData({
      type: "FeatureCollection",
      features: zones.map((z) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [z.position[1], z.position[0]] },
        properties: { id: z.id, count: z.count },
      })),
    });
    map.getSource<maplibregl.GeoJSONSource>("privacy-areas")?.setData({
      type: "FeatureCollection",
      features: zones.flatMap(({ position, radiusM }) => radiusM ? [{
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [privacyRing(position, radiusM)] },
      }] : []),
    });
  }, [ready, zones]);

  /* A new selection only restyles. */
  useEffect(() => {
    if (ready) draw.current();
  }, [ready, selectedId]);

  /* -------------------------------------------------------------- framing */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const bounds = pointsBounds(zones.map((z) => z.position));
    lastFrame.current = frameKey;
    /* Back on a kept map showing the same set: keep its camera. */
    if (keptFrame.current !== null) {
      const same = keptFrame.current === frameKey;
      keptFrame.current = null;
      if (same) return;
    }
    if (!bounds) return;
    /* The controls (zoom, « Ma position ») stand in a column on the inline
       end — left in Arabic — so that side keeps a wider margin and no
       marker is framed under them. */
    const rtl = document.dir === "rtl";
    if (latest.current.cartouches) {
      /* A cartouche is drawn centred on its place and is wide: the frame
         keeps half of one clear on each side (less on a narrow map). The
         zoom stops at the same wilaya scale as the markers': most places
         are a wilaya's reference point, and a closer frame would read as
         precision there is not. */
      const side = Math.round(Math.min(130, map.getContainer().clientWidth * 0.2));
      map.fitBounds(bounds, { padding: { top: 64, bottom: 56, left: rtl ? side + 24 : side, right: rtl ? side : side + 24 }, maxZoom: 8, duration: 0 });
    } else {
      map.fitBounds(bounds, { padding: { top: 72, bottom: 160, left: rtl ? 80 : 48, right: rtl ? 48 : 80 }, maxZoom: 8, duration: 0 });
    }
    setMoved(false);
    /* Only when the set changes, not on every zone object identity. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, frameKey]);

  /* ------------------------------------------------------- own position */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (!userPoint) {
      userMarker.current?.remove();
      userMarker.current = null;
      return;
    }
    const lngLat: [number, number] = [userPoint[1], userPoint[0]];
    if (!userMarker.current) {
      const el = document.createElement("span");
      el.className = "ethala-me";
      el.setAttribute("aria-hidden", "true");
      userMarker.current = new maplibregl.Marker({ element: el }).setLngLat(lngLat).addTo(map);
    } else {
      userMarker.current.setLngLat(lngLat);
    }
    if (wantRecenter.current) {
      wantRecenter.current = false;
      flyOrJump(map, { center: lngLat, zoom: 8.5 });
    }
  }, [ready, userPoint]);

  /* A locate that ended without a point leaves nothing to fly to: the next
     point (asked from elsewhere, such as the place sheet) must not move the
     map on its own. */
  useEffect(() => {
    if (locateError) wantRecenter.current = false;
  }, [locateError]);

  /* The map is kept mounted behind the list; when it shows again its size
     may have changed. */
  useEffect(() => {
    const el = container.current;
    const map = mapRef.current;
    if (!el || !map) return;
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready]);

  const recenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (userPoint) {
      flyOrJump(map, { center: [userPoint[1], userPoint[0]], zoom: 8.5 });
    } else {
      wantRecenter.current = true;
      onLocate();
    }
  };

  const searchArea = () => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    if (!b) return;
    onAreaSearch([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
    setMoved(false);
  };

  return (
    <div className={cn("relative size-full", className)}>
      <div
        ref={container}
        role="region"
        aria-label={label}
        className="size-full"
        onClick={(e) => {
          /* A tap on the map itself, not a marker, clears the selection. */
          if ((e.target as HTMLElement).tagName === "CANVAS") onSelect(null);
        }}
      />
      {picker && ready && (
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-primary bg-card text-primary shadow-raised">
          <LocateFixed className="size-5" />
        </span>
      )}
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" role="status">
          <span className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm text-foreground shadow-pill">
            <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
            {t("map.loading")}
          </span>
        </div>
      )}
      {ready && !picker && cartouches && mapRef.current && <MapCartouches map={mapRef.current} config={cartouches} controlsKey={String(moved)} />}
      {ready && !picker && moved && (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
          <button
            type="button"
            data-map-control=""
            onClick={searchArea}
            className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold text-foreground shadow-raised transition-transform duration-150 ease-out animate-scale-in active:scale-[0.97] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <Search className="size-4" aria-hidden="true" />
            {t("map.searchArea")}
          </button>
        </div>
      )}
      {ready && !picker && (
        <button
          type="button"
          data-map-control=""
          onClick={recenter}
          aria-label={t("map.myPosition")}
          aria-busy={locating || undefined}
          className="absolute end-3 top-[6.5rem] flex size-11 items-center justify-center rounded-full bg-card text-primary shadow-pill transition-transform duration-150 ease-out active:scale-[0.95] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          {locating ? (
            <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <LocateFixed className="size-5" aria-hidden="true" />
          )}
        </button>
      )}
      {/* Always mounted so the message is announced when it appears. */}
      <div role="status" className="pointer-events-none absolute end-3 top-[10rem] max-w-[min(18rem,calc(100%-1.5rem))]">
        {ready && locateError && !locating && !userPoint && (
          <p className="rounded-2xl bg-card px-3.5 py-2.5 text-sm text-foreground shadow-pill">
            {t(`needFlow.location.error.${locateError}`)}
          </p>
        )}
      </div>
    </div>
  );
}
