import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent, type SVGProps } from "react";
import { createPortal } from "react-dom";
import type * as maplibregl from "maplibre-gl";

import { AnimalPortrait } from "@/components/illustrations/animals";
import type { PetCategory } from "@/data/types";
import { ExpandingContent } from "@/components/shared/ExpandingButton";
import { MOTION, motionReduced } from "@/lib/motion";
import type { PublicPoint } from "@/data/location";
import { cn } from "@/lib/utils";

import type { Hovered } from "./hovered";
import { FOCUS_ZOOM, MAP_CAMERA, focusFlight } from "./map-config";
import { groupPins, seenPins, spiderOffsets, zoomToSeparate, type PinGroup, type PinPoint } from "./pin-layout";
import "./map.css";

/* ---------------------------------------------------------------------------
   THE MAP PINS — one system for the owner's Explorer and the sitter's feed.

   A selection is an id the page owns; the card, the pin and the camera all
   read it. It is made only by a tap — on a pin or on a card; running through
   the card loop never moves the map. A tap does three things together:

     the pin opens on the name and the place (the Back button's movement),
     the camera flies there — out, across, back in — to street level (16)
     for an exact point, never closer than a wilaya or a commune allows,
     the card comes to the front (the card loop's own movement).

   Pins that would cover one another become one, with their number. A tap on
   it zooms in until they come apart; pins on the very same spot, which no
   zoom separates, spread around it on legs (spiderfying). Only the drawing
   moves: each leg ends on the real place.

   The page holds the pins that are seen, however many the results are: one
   that another hides, or that is out of the frame, is a number and no more.
   Nothing blinks in or out for it: a pin comes out from under another as the
   zoom makes room, and folds under it before it goes. Each follows the camera
   by projection, without a React render per frame.
   ------------------------------------------------------------------------ */

export type MapPin = {
  id: string;
  name: string;
  /** The place shown under the name when the pin opens. */
  place: string;
  /** Accessible name: every fact the pin stands for, in words. */
  label: string;
  position: PublicPoint["point"];
  precision: PublicPoint["precision"];
  /** The predefined illustration at the pin's centre. Never a photograph:
      a photo belongs to the card. */
  species?: PetCategory;
};

export type MapPinsConfig = {
  /** In the list's order: the first leads a shared pin. */
  pins: MapPin[];
  /** What the pins hold when they carry no illustration (the owner's
      pet-sitter mark, alone or for a group). A group of animals shows the
      « Autre animal » paw instead. */
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  selectedId: string | null;
  hovered: Hovered;
  onSelect: (id: string | null) => void;
  /** The selection the camera still has to go to. Kept by the page, so a card
      chosen before the map is shown is approached when it opens. */
  approach: { current: string | null };
  /** Accessible name of a shared pin: how many, and where. */
  groupLabel: (count: number, places: string) => string;
};

/** The person's own place, however they gave it. */
export type OwnPlace = PublicPoint & { label: string };

const SHELL_PX = 44;
/** The spread a group of pins on one spot opened into: its members. */
type Spread = string[];

/** The pins in the page, in the list's order, and the group each leads. One
    with no group is folding under another, and about to go. */
type Held = { ids: string[]; groups: Map<string, PinGroup> };
const NONE: Held = { ids: [], groups: new Map() };
/** The time a pin takes to fold, or to come back from a spread. */
const FOLD_MS = MOTION.panel + 100;

const at = ({ x, y }: { x: number; y: number }) => `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

export default function MapPins({ map, config, me }: { map: maplibregl.Map; config: MapPinsConfig; me: OwnPlace | null }) {
  const { pins, icon: Icon, selectedId, hovered, onSelect, approach, groupLabel } = config;
  const layer = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const meNode = useRef<HTMLSpanElement>(null);
  const legs = useRef(new Map<string, SVGLineElement>());
  const hub = useRef<SVGCircleElement>(null);
  const [held, setHeld] = useState<Held>(NONE);
  const byId = useMemo(() => new Map(pins.map((pin) => [pin.id, pin])), [pins]);
  /* Pins on one spot, spread around it. Let go when they are no longer all
     results, on a tap on the map, on Escape. */
  const [spreadIds, setSpread] = useState<Spread | null>(null);
  const spread = useMemo(() => spreadIds && spreadIds.every((id) => byId.has(id)) ? spreadIds : null, [spreadIds, byId]);
  if (spreadIds && !spread) setSpread(null);
  const offsets = useMemo(() => new Map(spread ? spiderOffsets(spread.length).map((offset, i) => [spread[i], offset]) : []), [spread]);
  const spreading = useRef(spread);
  spreading.current = spread;

  /* ------------------------------------------- following the camera */
  const now = useRef({ signature: "", ids: NONE.ids, leads: new Set<string>() });
  /* Where each pin in the page goes, and the real spot of one that was not in
     it a moment ago: it comes out of there. */
  const spots = useRef(new Map<string, PinPoint>());
  const coming = useRef(new Map<string, { from: PinPoint; opens: boolean }>());
  const sweep = useRef(0);
  const latest = useRef<(only: boolean) => void>();

  const look = useCallback((only: boolean) => {
    const points: PinPoint[] = [], free: PinPoint[] = [], real = new Map<string, PinPoint>();
    const groups: PinGroup[] = [];
    for (const { id, position } of pins) {
      const { x, y } = map.project([position[1], position[0]]);
      const offset = offsets.get(id);
      if (!offset) {
        const point = { id, x, y };
        points.push(point);
        free.push(point);
        continue;
      }
      const point = { id, x: x + offset[0], y: y + offset[1] }, leg = legs.current.get(id);
      points.push(point);
      real.set(id, { id, x, y });
      groups.push({ lead: id, members: [id] });
      leg?.setAttribute("x1", x.toFixed(1));
      leg?.setAttribute("y1", y.toFixed(1));
      leg?.setAttribute("x2", point.x.toFixed(1));
      leg?.setAttribute("y2", point.y.toFixed(1));
      hub.current?.setAttribute("cx", x.toFixed(1));
      hub.current?.setAttribute("cy", y.toFixed(1));
    }
    if (me && meNode.current) meNode.current.style.transform = at(map.project([me.point[1], me.point[0]]));

    groups.unshift(...groupPins(free, selectedId));
    /* The size of the picture, which costs no layout to read. */
    const { width, height } = map.getCanvas(), scale = map.getPixelRatio();
    const focused = layer.current?.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.pin : null;
    const seen = seenPins(points, groups, { width: width / scale, height: height / scale }, [selectedId, focused]);
    const { signature, ids: before, leads } = now.current;
    const kept = only ? seen : new Set([...seen, ...before]);

    const leading = new Map(groups.map((group) => [group.lead, group]));
    const next: Held = { ids: [], groups: new Map() };
    spots.current.clear();
    for (const point of points) {
      const { id } = point;
      if (!kept.has(id)) continue;
      next.ids.push(id);
      const group = leading.get(id);
      if (group) next.groups.set(id, group);
      spots.current.set(id, point);
      const node = nodes.current.get(id);
      if (node) node.style.transform = at(point);
      /* It was out of the frame: it is simply there again. It was under
         another, or this is the first look: it comes out. */
      else if (!leads.has(id)) coming.current.set(id, { from: real.get(id) ?? point, opens: id === selectedId && leads.size > 0 });
    }
    const said = next.ids.map((id) => `${id}:${next.groups.get(id)?.members.join("+") ?? ""}`).join("|");
    now.current = { signature: said, ids: next.ids, leads: new Set(leading.keys()) };
    /* What is not seen any more goes once it has folded. */
    const changed = said !== signature;
    if (next.ids.length > seen.size && (changed || !sweep.current)) {
      window.clearTimeout(sweep.current);
      sweep.current = window.setTimeout(() => {
        sweep.current = 0;
        latest.current?.(true);
      }, FOLD_MS);
    }
    if (changed) setHeld(next);
  }, [map, pins, me, selectedId, offsets]);
  latest.current = look;
  const follow = useCallback(() => look(false), [look]);

  /* What has just come into the page takes its place, and starts from what it
     would have been had it always been there: folded, closed, on its spot. */
  useLayoutEffect(() => {
    const starting = [...coming.current].flatMap(([id, how]) => {
      const node = nodes.current.get(id), shell = node?.querySelector<HTMLElement>(".map-pin-shell");
      return node && shell && held.groups.has(id) ? [{ id, node, shell, ...how }] : [];
    });
    coming.current.clear();
    for (const { node, shell, from, opens } of starting) {
      node.style.transform = at(from);
      node.dataset.under = "";
      if (opens) shell.dataset.open = "false";
    }
    if (starting.length) void layer.current?.offsetWidth;
    for (const { node, shell, opens } of starting) {
      delete node.dataset.under;
      if (opens) shell.dataset.open = "true";
    }
    for (const id of held.ids) {
      const node = nodes.current.get(id), spot = spots.current.get(id);
      if (node && spot) node.style.transform = at(spot);
    }
  }, [held]);
  useEffect(() => () => window.clearTimeout(sweep.current), []);

  /* Spreading and gathering are the one moment the pins glide on their own;
     the rest of the time they are glued to the camera. */
  useLayoutEffect(() => {
    const node = layer.current;
    if (!node || motionReduced()) return;
    node.dataset.spreading = "";
    const id = window.setTimeout(() => delete node.dataset.spreading, 320);
    return () => {
      window.clearTimeout(id);
      delete node.dataset.spreading;
    };
  }, [spread]);

  useLayoutEffect(() => {
    follow();
    map.on("move", follow);
    map.on("resize", follow);
    return () => {
      map.off("move", follow);
      map.off("resize", follow);
    };
  }, [map, follow]);

  /* ------------------------------------------------------- the approach */
  const fly = useCallback(() => {
    const pin = approach.current ? byId.get(approach.current) : null;
    const { clientWidth, clientHeight } = map.getContainer();
    if (!pin || !clientWidth || !clientHeight) return; // hidden: on the next resize
    if (!nodes.current.has(pin.id)) return; // its words are measured: once it is there
    approach.current = null;
    /* Centre the OPEN pin, not its tip: half of what unfolds goes each side. */
    const words = nodes.current.get(pin.id)?.querySelector<HTMLElement>(".map-pin-words")?.offsetWidth ?? 0;
    const center: [number, number] = [pin.position[1], pin.position[0]];
    /* Street level for an exact point; a pin of a spread is already there or
       closer, and stays (zooming out would gather it again). */
    const focus = FOCUS_ZOOM[pin.precision];
    const target = {
      center,
      zoom: spreading.current?.includes(pin.id) ? Math.max(map.getZoom(), focus) : focus,
      offset: [(document.dir === "rtl" ? 1 : -1) * Math.min(words, clientWidth - SHELL_PX) / 2, 0] as [number, number],
    };
    /* `flyTo` starts from where the camera is, so a new choice mid-flight
       simply bends it; already zoomed in elsewhere, it rises, crosses and
       comes back down. */
    map.flyTo({ ...target, ...focusFlight(map, center) });
  }, [map, byId, approach]);

  useEffect(() => {
    fly();
    map.on("resize", fly);
    return () => {
      map.off("resize", fly);
    };
  }, [map, fly, selectedId, held]);

  /* ---------------------------------------------------------- one tap */
  /* Lit with its card: the pin itself, or the one it is gathered under. */
  useLayoutEffect(() => {
    const light = () => nodes.current.forEach((node, id) =>
      node.toggleAttribute("data-hot", hovered.id !== null && Boolean(held.groups.get(id)?.members.includes(hovered.id))));
    light();
    return hovered.listen(light);
  }, [hovered, held]);

  const press = (group: PinGroup) => {
    if (group.members.length === 1) {
      const id = group.lead;
      if (spread && !spread.includes(id)) setSpread(null);
      return onSelect(id === selectedId ? null : id);
    }
    const members = group.members.flatMap((id) => byId.get(id) ?? []);
    const points = members.map((pin) => ({ id: pin.id, ...map.project([pin.position[1], pin.position[0]]) }));
    const levels = zoomToSeparate(points);
    const zoom = map.getZoom();
    /* Distinct places: closer, as far as it takes to part them — or as far as
       keeps them all in view, and the next tap goes on. */
    if (levels !== null && zoom < MAP_CAMERA.maxZoom - 0.05) {
      let [west, south, east, north] = [180, 90, -180, -90];
      for (const { position: [lat, lng] } of members) {
        west = Math.min(west, lng);
        east = Math.max(east, lng);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
      const fits = map.cameraForBounds([west, south, east, north], { padding: 72 })?.zoom ?? MAP_CAMERA.maxZoom;
      const center: [number, number] = [(west + east) / 2, (south + north) / 2];
      map.flyTo({ center, zoom: Math.min(MAP_CAMERA.maxZoom, Math.max(zoom + 1, Math.min(zoom + levels, fits))), ...focusFlight(map, center) });
      return;
    }
    /* One spot: no zoom parts them. They spread around it, in the list's order. */
    setSpread(members.map((pin) => pin.id));
  };

  const gather = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !spread) return;
    event.preventDefault();
    event.stopPropagation();
    const first = spread[0];
    setSpread(null);
    requestAnimationFrame(() => nodes.current.get(first)?.querySelector<HTMLElement>(".map-pin-shell")?.focus({ preventScroll: true }));
  };
  /* A tap on the map itself — not on a pin, not the end of a drag — gathers
     a spread and lets go of the selection. */
  const select = useRef(onSelect);
  select.current = onSelect;
  useEffect(() => {
    const clear = (event: maplibregl.MapMouseEvent) => {
      if ((event.originalEvent.target as HTMLElement | null)?.tagName !== "CANVAS") return;
      setSpread(null);
      select.current(null);
    };
    map.on("click", clear);
    return () => {
      map.off("click", clear);
    };
  }, [map]);

  /* A closed group of animals shows the « Autre animal » paw: no one animal
     stands for the others. The owner's group keeps the pet-sitter mark. */
  const picture = (pin: MapPin, gathered: boolean) => (
    <span className={cn("map-pin-art", pin.species && "animal-pin")}>
      {pin.species
        ? <AnimalPortrait species={gathered ? "other" : pin.species} tile={false} className="size-full" sizes="34px" eager />
        : <Icon />}
    </span>
  );

  /* Inside the map's own canvas container, as MapLibre's markers are: a drag
     or a wheel that starts on a pin still moves the map. */
  return createPortal(
    <div ref={layer} data-pin-layer="" onKeyDown={gather} onClick={(event) => event.stopPropagation()}
      className="pointer-events-none absolute inset-0 overflow-hidden font-sans text-base leading-normal">
      {/* The PNG's red channel separates the gold fill from the black pictogram.
          Preserve the transparent contour and tint only the light areas. */}
      <svg aria-hidden="true" className="absolute size-0 pointer-events-none">
        <defs>
          <filter id="map-pin-yellow" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="
              1.08 0 0 0 0
              1.08 0 0 0 0
              1.08 0 0 0 0
              0    0 0 1.005 0" result="art" />
            <feFlood floodColor="hsl(var(--highlight-soft))" result="yellow" />
            <feComposite in="art" in2="yellow" operator="arithmetic" k1="1" />
          </filter>
        </defs>
      </svg>
      {/* The legs of a spread: from the real spot to each pin's tip. */}
      {spread && (
        <svg aria-hidden="true" className="map-spider absolute inset-0 size-full overflow-visible">
          {spread.map((id) => (
            <line key={id} ref={(node) => { if (node) legs.current.set(id, node); else legs.current.delete(id); }} />
          ))}
          <circle ref={hub} r="4" />
        </svg>
      )}
      {me && <span ref={meNode} className="map-me" role="img" aria-label={me.label} title={me.label} />}
      {held.ids.flatMap((id) => byId.get(id) ?? []).map((pin) => {
        const group = held.groups.get(pin.id);
        const shared = (group?.members.length ?? 0) > 1;
        const open = pin.id === selectedId;
        const members = shared ? group!.members.flatMap((id) => byId.get(id) ?? []) : [];
        return (
          <div
            key={pin.id}
            ref={(node) => { if (node) nodes.current.set(pin.id, node); else nodes.current.delete(pin.id); }}
            className="map-pin"
            data-open={open || undefined}
            data-under={group ? undefined : ""}
            data-spread={offsets.has(pin.id) || undefined}
          >
            <div className="map-pin-body">
              <button
                type="button"
                data-pin={pin.id}
                data-open={open}
                data-pin-group={shared || undefined}
                aria-pressed={shared && !open ? undefined : open}
                aria-hidden={group ? undefined : true}
                tabIndex={group ? undefined : -1}
                aria-label={shared ? `${open ? `${pin.label} — ` : ""}${groupLabel(members.length, [...new Set(members.map((m) => m.place))].join(" · "))}` : pin.label}
                onClick={() => group && press(group)}
                onPointerEnter={(event) => event.pointerType === "mouse" && hovered.set(pin.id)}
                onPointerLeave={(event) => event.pointerType === "mouse" && hovered.set(null)}
                className="map-pin-shell expanding-button min-h-11"
              >
                <ExpandingContent
                  icon={picture(pin, shared && !open)}
                  labelClassName="map-pin-words"
                  label={<>
                    <bdi className="text-sm font-semibold">{pin.name}</bdi>
                    <bdi className="text-caption text-luminous dark:text-primary-foreground">{pin.place}</bdi>
                  </>}
                />
                {shared && <span className="map-pin-count" aria-hidden="true">{members.length}</span>}
              </button>
            </div>
          </div>
        );
      })}
    </div>,
    map.getCanvasContainer(),
  );
}
