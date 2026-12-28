import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

import { currentTheme, onTheme, type Theme } from "@/lib/theme";
import { readMapView, writeMapView } from "@/lib/view-memory";

import { ALGERIA_MAP_BOUNDS, MAP_CAMERA, lightMap, mapStyle } from "./map-config";
import { classifyMapError, type MapFailure } from "./map-support";

/* ---------------------------------------------------------------------------
   THE PERSISTENT MAPS.

   A map is expensive to start (a WebGL context, a worker, every tile) and
   cheap to keep. Leaving a screen parks its map — detached from the page, the
   instance alive — and coming back puts the same one in place before the
   browser paints: same tiles, same camera, no loading state.

   Each CONTEXT (« owner », « sitter », « picker »…) owns its camera, so the
   owner's map and the sitter's never move each other. A context gets its own
   map back when it is still parked, and otherwise borrows the one parked the
   longest: browsers allow few live WebGL contexts, so ETHALA keeps at most
   MAX_MAPS and never leaks one.
   ------------------------------------------------------------------------ */

// Vite's optimized dependency and production chunk do not sit beside the upstream worker.
maplibregl.setWorkerUrl(workerUrl);

const MAX_MAPS = 3;
/** With no tile at all after this long, the map is given up on. */
const LOAD_TIMEOUT_MS = 15_000;

type Opening = { center: [number, number]; zoom: number };

export type MapListener = {
  /** Sources and layers can be used. */
  onReady: () => void;
  /** The basemap is on screen (or as much of it as will come). */
  onDrawn: () => void;
  onFailure: (reason: MapFailure) => void;
  /** The PERSON moved the map — never a framing or an approach. */
  onUserMove: () => void;
  onMoveStart: () => void;
  onMoveEnd: () => void;
};

export type MapInstance = {
  map: maplibregl.Map;
  el: HTMLDivElement;
  context: string;
  ready: boolean;
  drawn: boolean;
  listener: MapListener | null;
  /** The box it was last sized for, and the light it is drawn in. */
  box: string;
  lit: Theme | null;
};

const parked: MapInstance[] = [];
/** Every map alive takes the light of the page: at once when it is in one,
    and as it comes back when it is parked, where it would be drawn for no one. */
const alive = new Set<MapInstance>();
const light = (instance: MapInstance) => {
  const theme = currentTheme();
  if (!instance.ready || instance.lit === theme) return;
  instance.lit = theme;
  lightMap(instance.map, theme);
};
onTheme(() => alive.forEach((instance) => { if (!parked.includes(instance)) light(instance); }));
let live = 0;

const boxOf = (el: HTMLElement) => `${el.clientWidth} ${el.clientHeight} ${window.devicePixelRatio}`;
/** The map takes the size of its box. Sized again for the one it has, it would
    throw its picture away, make another as large, and tell every pin it moved:
    shown again after the list, it only has to be there. A new size empties it:
    drawn before the page is, it never shows a frame of nothing. */
export function fitMap(instance: MapInstance) {
  const box = boxOf(instance.el);
  if (box === instance.box) return instance.map.triggerRepaint();
  instance.box = box;
  instance.map.resize();
  if (instance.ready) instance.map.redraw();
}

function create(host: HTMLElement, context: string, view: Opening, attributionLabel: string): MapInstance {
  const el = document.createElement("div");
  el.className = "size-full";
  host.append(el);
  let map: maplibregl.Map;
  try {
    map = new maplibregl.Map({
      container: el,
      style: mapStyle(),
      ...view,
      minZoom: MAP_CAMERA.minZoom,
      maxZoom: MAP_CAMERA.maxZoom,
      maxBounds: ALGERIA_MAP_BOUNDS,
      renderWorldCopies: false,
      dragRotate: false,
      maxPitch: 0,
      touchPitch: false,
      /* Sized by the component, in the very frame its box changes. */
      trackResize: false,
      attributionControl: { compact: false },
      locale: { "AttributionControl.ToggleAttribution": attributionLabel },
    });
  } catch (error) {
    el.remove();
    throw error;
  }
  live += 1;
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  const instance: MapInstance = { map, el, context, ready: false, drawn: false, listener: null, box: boxOf(el), lit: null };
  alive.add(instance);
  let failed = false;
  let tileSeen = false;
  let tileErrors = 0;
  const fail = () => {
    if (failed || instance.drawn) return;
    failed = true;
    instance.listener?.onFailure(classifyMapError());
  };
  const timer = window.setTimeout(() => {
    if (!tileSeen) fail();
  }, LOAD_TIMEOUT_MS);

  /* A raster map asks for dozens of images: one that is missing leaves its
     ground colour, and only a map with NO image at all has failed. */
  map.on("error", () => {
    tileErrors += 1;
  });
  map.on("data", (event) => {
    const { dataType, sourceId, tile } = event as { dataType?: string; sourceId?: string; tile?: { state?: string } };
    if (dataType === "source" && sourceId === "basemap" && tile?.state === "loaded") tileSeen = true;
  });
  map.on("style.load", () => {
    instance.ready = true;
    /* A style just loaded (again, after a lost context) has its first light. */
    instance.lit = null;
    light(instance);
    instance.listener?.onReady();
  });
  map.on("load", () => {
    window.clearTimeout(timer);
    if (!tileSeen && tileErrors > 0) return fail();
    instance.drawn = true;
    instance.listener?.onDrawn();
  });
  map.on("movestart", () => instance.listener?.onMoveStart());
  map.on("moveend", (event) => {
    if ((event as { originalEvent?: Event }).originalEvent) instance.listener?.onUserMove();
    instance.listener?.onMoveEnd();
  });
  return instance;
}

/** Whether `context` would be given a map that is already alive. */
export const mapKept = (context: string) =>
  live >= MAX_MAPS ? parked.length > 0 : parked.some((instance) => instance.context === context);

/**
 * The map for `context`, already in `host`. `view` is where it opens; without
 * one it opens where the context was left. Throws when WebGL refuses.
 */
export function takeMap(host: HTMLElement, context: string, listener: MapListener, attributionLabel: string, view?: Opening): MapInstance {
  const own = parked.findIndex((instance) => instance.context === context);
  const index = own >= 0 ? own : live >= MAX_MAPS ? 0 : -1;
  const kept = index >= 0 ? parked.splice(index, 1)[0] : undefined;
  const opening = view ?? readMapView(context) ?? MAP_CAMERA.start;
  const instance = kept ?? create(host, context, { center: opening.center, zoom: opening.zoom }, attributionLabel);
  if (kept) {
    host.append(kept.el);
    light(kept);
    /* Its own screen again: as it was left. The component sizes it once the
       page is laid out, should its box have changed since. */
    if (kept.context !== context || view) {
      fitMap(kept);
      kept.map.jumpTo({ center: opening.center, zoom: opening.zoom });
    }
    kept.map.redraw();
    kept.context = context;
  }
  instance.listener = listener;
  return instance;
}

/** Where the map stands, for the next time this context shows it. */
export function keepView({ map, context }: MapInstance, frame: string | null) {
  const { lng, lat } = map.getCenter();
  writeMapView(context, { center: [lng, lat], zoom: map.getZoom(), frame });
}

/** Leave the map: parked, or destroyed when it never drew. */
export function releaseMap(instance: MapInstance) {
  const { map, el } = instance;
  instance.listener = null;
  map.stop();
  el.remove();
  if (instance.drawn && live <= MAX_MAPS) {
    parked.push(instance);
    return;
  }
  live -= 1;
  alive.delete(instance);
  map.remove();
}
