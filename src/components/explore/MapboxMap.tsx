import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Loader2, LocateFixed, Search } from "lucide-react";

import type { PositionError } from "@/hooks/use-device-position";
import type { AppLocale } from "@/i18n";
import { cn } from "@/lib/utils";

import { classifyMapError, mapboxToken, type Bbox, type MapFailure } from "./map-support";
import type { MapZone } from "./zones";

/* ---------------------------------------------------------------------------
   THE MAP (ETHALA 1.0 §4) — Mapbox GL JS, loaded only when a map is shown.

   ONE INSTANCE PER SCREEN. A map initialisation is a billed « load » (the
   trial allows 5 000 a month), so the map is created once when the screen
   first shows it and is then only fed new data: filters, selection and
   theme never rebuild it. The parent keeps it mounted (hidden) while the
   list is shown.

   WHAT IS DRAWN. One marker per ZONE — the wilaya, placed at its chef-lieu
   (`algeria/positions.ts`), never at anybody's address: ETHALA holds no
   other position for a profile or a request, and this map never invents
   one. Zones close together cluster (Mapbox's own GeoJSON clustering,
   drawn as HTML so every marker is a real, focusable button). A zone with
   one result shows its price when prices are comparable (one service
   chosen), its animal for a published request, or a neutral paw.

   The person's OWN position, when they asked for it this visit, is a dot —
   coarse, in memory, sent by ETHALA to nobody (`data/device-position.ts`);
   flying to it makes Mapbox serve that area's tiles, as panning does.

   WHAT MAPBOX RECEIVES. Tile and style requests for the area on screen, and
   the library's own load and performance events (events.mapbox.com, with an
   anonymous id it keeps in localStorage). None of them carries the device
   position or anything about a profile or a request.

   Attribution and the Mapbox logo stay, as the terms require.
   ------------------------------------------------------------------------ */

/** A space token as a colour Mapbox reads (`hsl(h, s%, l%)`), or null. */
function tokenColor(name: string, alpha = 1): string | null {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parts = raw.split(/\s+/);
  if (parts.length !== 3) return null;
  return alpha === 1 ? `hsl(${parts.join(", ")})` : `hsla(${parts.join(", ")}, ${alpha})`;
}

/** The map's land and water take the space's ground (owner cream, sitter
    sage), so the map sits in the screen instead of on top of it. Only the
    two base layers of the Mapbox style, and only when they exist. */
function tintGround(map: mapboxgl.Map) {
  const land = tokenColor("--card");
  const water = tokenColor("--primary-soft");
  try {
    if (land && map.getLayer("land")) map.setPaintProperty("land", "background-color", land);
    if (water && map.getLayer("water")) map.setPaintProperty("water", "fill-color", water);
  } catch {
    /* A style without these layers keeps its own colours. */
  }
}

/** Algeria, with a margin wide enough that a northern zone can sit in the
    middle of a tall phone map: the map never wanders to another continent,
    but the coast is never pinned to the top edge either. */
const BOUNDS: [[number, number], [number, number]] = [
  [-14, 14],
  [18, 44],
];
const START: { center: [number, number]; zoom: number } = { center: [2.6, 31.5], zoom: 3.9 };
const LOAD_TIMEOUT_MS = 15_000;

export type MapboxMapProps = {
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
  locale: AppLocale;
  /** Accessible name of the map region. */
  label: string;
  className?: string;
};

function pointsBounds(points: readonly (readonly [number, number])[]): mapboxgl.LngLatBounds | null {
  if (points.length === 0) return null;
  const bounds = new mapboxgl.LngLatBounds();
  for (const [lat, lng] of points) bounds.extend([lng, lat]);
  return bounds;
}

/* Reduced motion, from the device OR from Paramètres › Préférences (the
   `reduce-motion` class): Mapbox only knows the device setting, so every
   camera move asks both and jumps instead of flying when either is on. */
function motionReduced(): boolean {
  return (
    document.documentElement.classList.contains("reduce-motion") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
const stillCamera = (): { duration?: number } => (motionReduced() ? { duration: 0 } : {});
function flyOrJump(map: mapboxgl.Map, target: { center: mapboxgl.LngLatLike; zoom: number }) {
  if (motionReduced()) map.jumpTo(target);
  else map.flyTo(target);
}

export default function MapboxMap({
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
  locale,
  label,
  className,
}: MapboxMapProps) {
  const { t } = useTranslation();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markers = useRef(new Map<string, { marker: mapboxgl.Marker; el: HTMLButtonElement }>());
  const userMarker = useRef<mapboxgl.Marker | null>(null);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const wantRecenter = useRef(false);

  /* The latest callbacks, read by handlers registered once at creation. */
  const latest = useRef({ onSelect, onFailure });
  latest.current = { onSelect, onFailure };

  /* ------------------------------------------------------------- create */
  useEffect(() => {
    const token = mapboxToken();
    if (!container.current || !token) {
      latest.current.onFailure("token");
      return;
    }
    mapboxgl.accessToken = token;
    let failed = false;
    const fail = (reason: MapFailure) => {
      if (failed) return;
      failed = true;
      latest.current.onFailure(reason);
    };

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        container: container.current,
        style: "mapbox://styles/mapbox/light-v11",
        center: START.center,
        zoom: START.zoom,
        minZoom: 3,
        maxZoom: 12,
        maxBounds: BOUNDS,
        language: locale,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        cooperativeGestures: false,
        attributionControl: true,
        locale: {
          "NavigationControl.ZoomIn": t("map.zoomIn"),
          "NavigationControl.ZoomOut": t("map.zoomOut"),
        },
      });
    } catch (error) {
      fail(classifyMapError(error));
      return;
    }
    mapRef.current = map;
    /* Development only: lets the browser checks read the camera. */
    if (import.meta.env.DEV) (window as unknown as { __ethalaMap?: mapboxgl.Map }).__ethalaMap = map;
    map.touchZoomRotate.disableRotation();
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), document.dir === "rtl" ? "top-left" : "top-right");
    map.getCanvas().setAttribute("aria-label", label);

    const timer = window.setTimeout(() => {
      if (!map.loaded()) fail("network");
    }, LOAD_TIMEOUT_MS);

    map.on("error", (event) => {
      const status = (event.error as { status?: number } | undefined)?.status;
      /* Before the style is in, any error means no map. After it, a stray
         tile is not worth losing the map for — but a refused token or the
         quota is. */
      if (!map.isStyleLoaded() || status === 401 || status === 403 || status === 429) fail(classifyMapError(event.error));
    });

    map.on("load", () => {
      window.clearTimeout(timer);
      tintGround(map);
      map.addSource("zones", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterRadius: 46,
        clusterMaxZoom: 8,
        clusterProperties: { total: ["+", ["get", "count"]] },
      });
      /* Invisible: it only makes the source's features queryable. */
      map.addLayer({ id: "zones-hit", type: "circle", source: "zones", paint: { "circle-radius": 0, "circle-opacity": 0 } });
      setReady(true);
    });

    /* « Rechercher dans cette zone » appears after the PERSON moved the map
       — never after the map framed results itself. */
    map.on("moveend", (event) => {
      if ((event as { originalEvent?: Event }).originalEvent) setMoved(true);
    });

    const markerMap = markers.current;
    return () => {
      window.clearTimeout(timer);
      markerMap.forEach(({ marker }) => marker.remove());
      markerMap.clear();
      userMarker.current?.remove();
      userMarker.current = null;
      map.remove();
      mapRef.current = null;
    };
    /* Created once per mount, on purpose (see the header). */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------------------------------- markers */
  const draw = useRef<() => void>(() => {});
  draw.current = () => {
    const map = mapRef.current;
    if (!map || !map.getSource("zones") || !map.isSourceLoaded("zones")) return;
    const seen = new Set<string>();
    for (const raw of map.querySourceFeatures("zones")) {
      const feature = raw as unknown as { properties: Record<string, unknown> | null; geometry: { coordinates: [number, number] } };
      const props = feature.properties ?? {};
      const coords = feature.geometry.coordinates;
      const cluster = Boolean(props.cluster);
      const key = cluster ? `c:${props.cluster_id}` : `z:${props.id}`;
      if (seen.has(key)) continue;
      const zone = cluster ? null : zones.find((z) => z.id === String(props.id));
      if (!cluster && !zone) continue;
      seen.add(key);
      let entry = markers.current.get(key);
      if (!entry) {
        const el = document.createElement("button");
        el.type = "button";
        /* Before the Marker: it adds role="img" to an element without one. */
        el.setAttribute("role", "button");
        el.classList.add("ethala-pin");
        const marker = new mapboxgl.Marker({ element: el, anchor: "center" }).setLngLat(coords).addTo(map);
        entry = { marker, el };
        markers.current.set(key, entry);
        if (cluster) {
          const clusterId = Number(props.cluster_id);
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            (map.getSource("zones") as mapboxgl.GeoJSONSource).getClusterExpansionZoom(clusterId, (err, zoom) => {
              if (err || zoom == null) return;
              map.easeTo({ center: coords, zoom: zoom + 0.3, ...stillCamera() });
            });
          });
        } else {
          const id = String(props.id);
          el.addEventListener("click", (e) => {
            e.stopPropagation();
            latest.current.onSelect(id);
            map.easeTo({ center: coords, offset: [0, -60], ...stillCamera() });
          });
        }
      }
      const { el } = entry;
      if (cluster) {
        const total = Number(props.total) || 0;
        /* Classes are Mapbox's to manage (`mapboxgl-marker` positions the
           element); the look is driven by attributes. */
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
    (map.getSource("zones") as mapboxgl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: zones.map((z) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [z.position[1], z.position[0]] },
        properties: { id: z.id, count: z.count },
      })),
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
    if (!bounds) return;
    /* The controls (zoom, « Ma position ») stand in a column on the inline
       end — left in Arabic — so that side keeps a wider margin and no
       marker is framed under them. */
    const rtl = document.dir === "rtl";
    map.fitBounds(bounds, { padding: { top: 72, bottom: 160, left: rtl ? 80 : 48, right: rtl ? 48 : 80 }, maxZoom: 8, duration: 0 });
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
      userMarker.current = new mapboxgl.Marker({ element: el }).setLngLat(lngLat).addTo(map);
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
        /* Sized by height, not insets: mapbox-gl.css makes its container
           `position: relative`, which would cancel `absolute inset-0`. */
        className="size-full"
        onClick={(e) => {
          /* A tap on the map itself, not a marker, clears the selection. */
          if ((e.target as HTMLElement).tagName === "CANVAS") onSelect(null);
        }}
      />
      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" role="status">
          <span className="flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm text-foreground shadow-pill">
            <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
            {t("map.loading")}
          </span>
        </div>
      )}
      {ready && moved && (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
          <button
            type="button"
            onClick={searchArea}
            className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold text-foreground shadow-raised transition-transform duration-150 ease-out animate-scale-in active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="size-4" aria-hidden="true" />
            {t("map.searchArea")}
          </button>
        </div>
      )}
      {ready && (
        <button
          type="button"
          onClick={recenter}
          aria-label={t("map.myPosition")}
          aria-busy={locating || undefined}
          className="absolute end-3 top-[6.5rem] flex size-11 items-center justify-center rounded-full bg-card text-primary shadow-pill transition-transform duration-150 ease-out active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
