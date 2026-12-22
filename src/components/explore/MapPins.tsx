import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent, type SVGProps } from "react";
import { createPortal } from "react-dom";
import type * as maplibregl from "maplibre-gl";

import { ExpandingContent } from "@/components/shared/ExpandingButton";
import { motionReduced } from "@/lib/motion";
import type { PublicPoint } from "@/data/location";
import { cn } from "@/lib/utils";

import { FOCUS_FLIGHT, FOCUS_ZOOM, MAP_CAMERA } from "./map-config";
import { groupPins, separable, type PinGroup } from "./pin-layout";
import "./map.css";

/* ---------------------------------------------------------------------------
   THE MAP PINS — one system for the owner's Explorer and the sitter's feed.

   A selection is an id the page owns; the card, the pin and the camera all
   read it. Whoever made it — a tap on a pin, a tap on a card, a swipe through
   the card loop — the same three things happen together:

     the pin opens on the name and the place (the Back button's movement),
     the camera comes closer, as close as the place is precise,
     the card comes to the front (the card loop's own movement).

   Every pin stays mounted: one that would cover another folds under it and
   comes back out as the zoom makes room, so nothing blinks in or out. Each
   follows the camera by projection, without a React render per frame.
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
  art?: string;
};

export type MapPinsConfig = {
  /** In the list's order: the first leads a shared pin. */
  pins: MapPin[];
  /** What the pins hold when they carry no illustration. */
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  selectedId: string | null;
  hoverId: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  /** The selection the camera still has to go to. Kept by the page, so a card
      chosen before the map is shown is approached when it opens. */
  approach: { current: string | null };
  /** Accessible name of a shared pin: how many, and where. */
  groupLabel: (count: number, places: string) => string;
};

/** The person's own place, however they gave it. */
export type OwnPlace = PublicPoint & { label: string };

const SHELL_PX = 44;

export default function MapPins({ map, config, me }: { map: maplibregl.Map; config: MapPinsConfig; me: OwnPlace | null }) {
  const { pins, icon: Icon, selectedId, hoverId, onSelect, onHover, approach, groupLabel } = config;
  const layer = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const meNode = useRef<HTMLSpanElement>(null);
  const [groups, setGroups] = useState<PinGroup[]>([]);
  /* The shared pin whose people are listed (its lead's id). */
  const [listing, setListing] = useState<string | null>(null);
  const byId = useMemo(() => new Map(pins.map((pin) => [pin.id, pin])), [pins]);

  /* ------------------------------------------- following the camera */
  const signature = useRef("");
  const follow = useCallback(() => {
    const points = pins.map((pin) => {
      const { x, y } = map.project([pin.position[1], pin.position[0]]);
      const node = nodes.current.get(pin.id);
      if (node) node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      return { id: pin.id, x, y };
    });
    if (me && meNode.current) {
      const { x, y } = map.project([me.point[1], me.point[0]]);
      meNode.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
    const next = groupPins(points, selectedId);
    const key = next.map((group) => group.members.join("+")).join("|");
    if (key === signature.current) return;
    signature.current = key;
    setGroups(next);
  }, [map, pins, me, selectedId]);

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
    approach.current = null;
    /* Centre the OPEN pin, not its tip: half of what unfolds goes each side. */
    const words = nodes.current.get(pin.id)?.querySelector<HTMLElement>(".map-pin-words")?.offsetWidth ?? 0;
    const target = {
      center: [pin.position[1], pin.position[0]] as [number, number],
      zoom: Math.max(map.getZoom(), FOCUS_ZOOM[pin.precision]),
      offset: [(document.dir === "rtl" ? 1 : -1) * Math.min(words, clientWidth - SHELL_PX) / 2, 0] as [number, number],
    };
    /* `flyTo` starts from where the camera is, so a new choice mid-flight
       simply bends it. */
    if (motionReduced()) map.easeTo({ ...target, duration: 0 });
    else map.flyTo({ ...target, ...FOCUS_FLIGHT });
  }, [map, byId, approach]);

  useEffect(() => {
    fly();
    map.on("resize", fly);
    return () => {
      map.off("resize", fly);
    };
  }, [map, fly, selectedId]);

  /* ---------------------------------------------------------- one tap */
  const lead = useMemo(() => new Map(groups.map((group) => [group.lead, group])), [groups]);
  const listed = listing ? lead.get(listing) : undefined;
  useEffect(() => {
    if (listing && (listed?.members.length ?? 0) < 2) setListing(null);
  }, [listing, listed]);

  const press = (group: PinGroup) => {
    if (group.members.length === 1) return onSelect(group.lead === selectedId ? null : group.lead);
    if (listing === group.lead) return setListing(null);
    const places = group.members.flatMap((id) => byId.get(id)?.position ?? []);
    if (separable(places) && map.getZoom() < MAP_CAMERA.maxZoom - 1) {
      let [west, south, east, north] = [180, 90, -180, -90];
      for (const [lat, lng] of places) {
        west = Math.min(west, lng);
        east = Math.max(east, lng);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
      map.fitBounds([west, south, east, north], { padding: 72, maxZoom: Math.min(map.getZoom() + 3, 15), ...(motionReduced() ? { duration: 0 } : FOCUS_FLIGHT) });
      return;
    }
    setListing(group.lead);
  };

  useEffect(() => {
    if (!listing) return;
    const id = requestAnimationFrame(() => layer.current?.querySelector<HTMLElement>(".map-pin-list button")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [listing]);
  const closeList = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !listing) return;
    event.preventDefault();
    event.stopPropagation();
    nodes.current.get(listing)?.querySelector<HTMLElement>(".map-pin-shell")?.focus({ preventScroll: true });
    setListing(null);
  };
  /* A tap on the map itself — not on a pin, not the end of a drag — closes
     the list and lets go of the selection. */
  const select = useRef(onSelect);
  select.current = onSelect;
  useEffect(() => {
    const clear = (event: maplibregl.MapMouseEvent) => {
      if ((event.originalEvent.target as HTMLElement | null)?.tagName !== "CANVAS") return;
      setListing(null);
      select.current(null);
    };
    map.on("click", clear);
    return () => {
      map.off("click", clear);
    };
  }, [map]);

  const picture = (pin: MapPin) => (
    <span className="map-pin-art">{pin.art ? <img src={pin.art} alt="" draggable={false} /> : <Icon />}</span>
  );

  /* Inside the map's own canvas container, as MapLibre's markers are: a drag
     or a wheel that starts on a pin still moves the map. */
  return createPortal(
    <div ref={layer} data-pin-layer="" onKeyDown={closeList} onClick={(event) => event.stopPropagation()}
      className="pointer-events-none absolute inset-0 overflow-hidden font-sans text-base leading-normal">
      {me && <span ref={meNode} className="map-me" role="img" aria-label={me.label} title={me.label} />}
      {pins.map((pin) => {
        const group = lead.get(pin.id);
        const shared = (group?.members.length ?? 0) > 1;
        const open = pin.id === selectedId;
        const hot = Boolean(hoverId && group?.members.includes(hoverId));
        const showsList = shared && listing === pin.id;
        const members = shared ? group!.members.flatMap((id) => byId.get(id) ?? []) : [];
        const below = showsList && map.project([pin.position[1], pin.position[0]]).y < map.getContainer().clientHeight / 2;
        return (
          <div
            key={pin.id}
            ref={(node) => { if (node) nodes.current.set(pin.id, node); else nodes.current.delete(pin.id); }}
            className="map-pin"
            data-open={open || undefined}
            data-hot={hot || undefined}
            data-under={group ? undefined : ""}
            data-listing={showsList || undefined}
          >
            <div className="map-pin-body">
              <button
                type="button"
                data-pin={pin.id}
                data-open={open}
                data-pin-group={shared || undefined}
                aria-pressed={shared && !open ? undefined : open}
                aria-expanded={shared ? showsList : undefined}
                aria-hidden={group ? undefined : true}
                tabIndex={group ? undefined : -1}
                aria-label={shared ? `${open ? `${pin.label} — ` : ""}${groupLabel(members.length, [...new Set(members.map((m) => m.place))].join(" · "))}` : pin.label}
                onClick={() => group && press(group)}
                onPointerEnter={(event) => event.pointerType === "mouse" && onHover(pin.id)}
                onPointerLeave={(event) => event.pointerType === "mouse" && onHover(null)}
                className="map-pin-shell expanding-button min-h-11"
              >
                <ExpandingContent
                  icon={picture(pin)}
                  labelClassName="map-pin-words"
                  label={<>
                    <bdi className="text-sm font-semibold">{pin.name}</bdi>
                    <bdi className="text-caption text-primary-on-deep">{pin.place}</bdi>
                  </>}
                />
                <span className="map-pin-tip" aria-hidden="true" />
                {shared && <span className="map-pin-count" aria-hidden="true">{members.length}</span>}
              </button>
            </div>
            {showsList && (
              <ul role="list" className="map-pin-list" data-side={below ? "below" : "above"} onWheel={(event) => event.stopPropagation()}>
                {members.map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      data-pin-member={member.id}
                      data-hot={member.id === hoverId || undefined}
                      aria-pressed={member.id === selectedId}
                      aria-label={member.label}
                      onClick={() => {
                        setListing(null);
                        onSelect(member.id);
                      }}
                      onPointerEnter={(event) => event.pointerType === "mouse" && onHover(member.id)}
                      onPointerLeave={(event) => event.pointerType === "mouse" && onHover(null)}
                      className={cn("map-pin-row")}
                    >
                      {picture(member)}
                      <span className="grid min-w-0 leading-tight">
                        <bdi className="truncate text-sm font-semibold">{member.name}</bdi>
                        <bdi className="truncate text-caption text-muted-foreground">{member.place}</bdi>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>,
    map.getCanvasContainer(),
  );
}
