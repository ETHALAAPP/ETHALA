import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type * as maplibregl from "maplibre-gl";
import { Users } from "lucide-react";

import { FoodIcon } from "@/components/sitter/FoodOffering";
import type { FoodOffer } from "@/data/food";
import { cn } from "@/lib/utils";

import { placeCartouches, type Obstacle } from "./cartouche-layout";

/* ---------------------------------------------------------------------------
   THE MAP CARTOUCHES (ETHALA 1.5, Gate B Q1 — OWN-008, OWN-009).

   The owner's map carries only compact cartouches — initials, name, commune,
   the asked rate when a service is chosen, and the food icon — each a button
   whose name spells every fact. Details live in the list. Sitters who cannot
   all be placed without overlapping become a GROUP cartouche (how many, which
   communes, the price span) that opens as a stack of the same cartouches by
   click, Enter or Space; Escape closes it and returns to the group.

   Placement is computed at rest (`cartouche-layout.ts`) and follows the
   camera every frame by projection, so a pan never re-groups mid-gesture.
   Geography never mirrors; the words inside a cartouche follow the page.

   The layer lives inside the map's own canvas container (a portal), as
   MapLibre's markers do: a drag or a wheel that starts on a cartouche still
   moves the map, and the cartouches sit inside the labelled map region.
   ------------------------------------------------------------------------ */

export type CartoucheSitter = {
  id: string;
  name: string;
  initials: string;
  place: string;
  /** The asked rate in dinars, only when a service is chosen (no single
      price across units otherwise). */
  rate: number | null;
  /** The sitter's food offer; a published request has none. */
  food?: FoodOffer;
  /** A picture in place of the initials (a published request's animal). */
  art?: string | null;
  /** Accessible name: every fact the cartouche shows, in words. */
  label: string;
  /** [lat, lng] of the sitter's public (administrative) place. */
  position: readonly [number, number];
};

export type MapCartouchesConfig = {
  /** In the list's order: the first keeps the best spot. */
  sitters: CartoucheSitter[];
  selectedId: string | null;
  hoverId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  /** Changes when the list (or a restore) picked a sitter the map must
      show: it is brought into view, and on a wide map its group opens. */
  revealToken: number;
  /** A wide map (beside the list) may open a stack by itself; a phone never
      opens one unasked. */
  wide: boolean;
  /** Formats an amount (`formatDZD`) and a span of two (« 800 DA – 1 500 DA »). */
  formatRate: (amount: number) => string;
  priceRange: (min: string, max: string) => string;
  /** Accessible name of a group: how many, which places, the span if any. */
  groupLabel: (count: number, places: string, span: string | null) => string;
  /** What a group counts, shown on it (« 3 pet-sitters » by default). */
  countLabel?: (count: number) => string;
};

type Group = { key: string; members: string[]; anchor: [number, number]; dx: number; dy: number; w: number; h: number };

const DEFAULT_SIZE = { w: 200, h: 48 };
const GROUP_MIN_W = 220;

export default function MapCartouches({
  map,
  config,
  controlsKey,
}: {
  map: maplibregl.Map;
  config: MapCartouchesConfig;
  /** Changes when a control drawn over the map appears or leaves (« Rechercher
      dans cette zone »): the cartouches make room for it. */
  controlsKey: string;
}) {
  const { t } = useTranslation();
  const { sitters, selectedId, hoverId, onSelect, onHover, revealToken, wide, formatRate, priceRange, groupLabel, countLabel } = config;
  const layer = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const sizes = useRef(new Map<string, { w: number; h: number }>());
  const groupButtons = useRef(new Map<string, HTMLButtonElement>());
  const memberButtons = useRef(new Map<string, HTMLButtonElement>());
  const [groups, setGroups] = useState<Group[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const byId = useRef(new Map<string, CartoucheSitter>());
  byId.current = new Map(sitters.map((s) => [s.id, s]));

  /* ---------------------------------------------------------- placement */
  const layout = useCallback(() => {
    const el = layer.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (box.width === 0) return;
    const obstacles: Obstacle[] = [];
    /* The zoom group lives in the map; « Rechercher dans cette zone » and
       « Ma position » beside it, in the component that draws the map. */
    const root = map.getContainer().parentElement ?? map.getContainer();
    root.querySelectorAll<HTMLElement>(".maplibregl-ctrl-group, [data-map-control]").forEach((c) => {
      const r = c.getBoundingClientRect();
      if (r.width === 0) return;
      obstacles.push({ x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, w: r.width + 8, h: r.height + 8 });
    });
    const items = sitters.map((s) => {
      const p = map.project([s.position[1], s.position[0]]);
      const size = sizes.current.get(s.id) ?? DEFAULT_SIZE;
      return { id: s.id, x: p.x, y: p.y, ...size };
    });
    const placed = placeCartouches(items, { width: box.width, height: box.height, obstacles, groupMinWidth: GROUP_MIN_W });
    setGroups(
      placed.map((g) => {
        const lead = byId.current.get(g.members[0])!;
        const p = map.project([lead.position[1], lead.position[0]]);
        const key = g.members.length === 1 ? g.members[0] : [...g.members].sort().join("+");
        return { key, members: g.members, anchor: [lead.position[1], lead.position[0]], dx: g.x - p.x, dy: g.y - p.y, w: g.w, h: g.h };
      }),
    );
  }, [map, sitters]);

  /* At rest only: after a move, a zoom, a resize, new results. */
  useEffect(() => {
    layout();
    map.on("moveend", layout);
    map.on("resize", layout);
    return () => {
      map.off("moveend", layout);
      map.off("resize", layout);
    };
  }, [map, layout, controlsKey]);

  /* --------------------------------------------- following the camera */
  const follow = useCallback(() => {
    for (const g of groups) {
      const node = nodes.current.get(g.key);
      if (!node) continue;
      const p = map.project(g.anchor);
      node.style.transform = `translate(${Math.round(p.x + g.dx)}px, ${Math.round(p.y + g.dy)}px) translate(-50%, -50%)`;
    }
  }, [map, groups]);

  useLayoutEffect(() => {
    follow();
    map.on("move", follow);
    return () => {
      map.off("move", follow);
    };
  }, [map, follow]);

  /* The real sizes, once drawn: one more placement if they differ from the
     ones used (the first pass guesses). */
  useLayoutEffect(() => {
    let changed = false;
    for (const g of groups) {
      if (g.members.length !== 1) continue;
      const node = nodes.current.get(g.key)?.firstElementChild as HTMLElement | null;
      if (!node) continue;
      const size = { w: node.offsetWidth, h: node.offsetHeight };
      const known = sizes.current.get(g.key);
      if (!known || Math.abs(known.w - size.w) > 2 || Math.abs(known.h - size.h) > 2) {
        sizes.current.set(g.key, size);
        changed = true;
      }
    }
    if (changed) layout();
  }, [groups, layout]);

  /* A tap on the map itself closes an open stack (the selection is cleared
     by the map's own handler). */
  useEffect(() => {
    const close = (e: maplibregl.MapMouseEvent) => {
      if ((e.originalEvent.target as HTMLElement | null)?.tagName === "CANVAS") setExpanded(null);
    };
    map.on("click", close);
    return () => {
      map.off("click", close);
    };
  }, [map]);

  /* A group that no longer exists cannot stay open. */
  useEffect(() => {
    if (expanded && !groups.some((g) => g.key === expanded)) setExpanded(null);
  }, [groups, expanded]);

  /* ---------------------------------------------------------- reveal */
  const lastReveal = useRef(revealToken);
  useEffect(() => {
    if (revealToken === lastReveal.current) return;
    lastReveal.current = revealToken;
    if (!selectedId) return;
    const s = byId.current.get(selectedId);
    const el = layer.current;
    if (!s || !el) return;
    const p = map.project([s.position[1], s.position[0]]);
    const { width, height } = el.getBoundingClientRect();
    const margin = 56;
    if (p.x < margin || p.x > width - margin || p.y < margin || p.y > height - margin) {
      const reduced = document.documentElement.classList.contains("reduce-motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      map.easeTo({ center: [s.position[1], s.position[0]], ...(reduced ? { duration: 0 } : {}) });
    }
    if (wide) {
      const holder = groups.find((g) => g.members.length > 1 && g.members.includes(selectedId));
      setExpanded(holder ? holder.key : null);
    }
    // Reacts to the token alone, on purpose: a re-layout must not re-reveal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealToken]);

  /* -------------------------------------------------------------- stack */
  const open = (g: Group) => {
    if (expanded === g.key) {
      setExpanded(null);
      return;
    }
    setExpanded(g.key);
    const first = g.members.find((id) => id === selectedId) ?? g.members[0];
    requestAnimationFrame(() => memberButtons.current.get(first)?.focus({ preventScroll: true }));
  };
  const onMemberKey = (g: Group) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    setExpanded(null);
    groupButtons.current.get(g.key)?.focus({ preventScroll: true });
  };

  const height = layer.current?.getBoundingClientRect().height ?? 0;

  /* MapLibre's stylesheet sets its own font on the map: the cartouches take
     the app's back. */
  return createPortal(
    <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden font-sans text-base leading-normal" data-cartouche-layer="">
      {groups.map((g) => {
        if (g.members.length === 1) {
          const s = byId.current.get(g.members[0]);
          if (!s) return null;
          return (
            <div key={g.key} ref={(n) => (n ? nodes.current.set(g.key, n) : nodes.current.delete(g.key))} className={cn("absolute left-0 top-0", (s.id === selectedId || s.id === hoverId) && "z-10")}>
              <Cartouche sitter={s} formatRate={formatRate} selected={s.id === selectedId} hot={s.id === hoverId} onSelect={onSelect} onHover={onHover} />
            </div>
          );
        }
        const members = g.members.map((id) => byId.current.get(id)).filter((s): s is CartoucheSitter => Boolean(s));
        const isOpen = expanded === g.key;
        const holdsSelection = Boolean(selectedId && g.members.includes(selectedId));
        const places = [...new Set(members.map((m) => m.place))];
        const amounts = members.map((m) => m.rate).filter((r): r is number => r !== null);
        const low = Math.min(...amounts);
        const high = Math.max(...amounts);
        const span = amounts.length === 0 ? null : low === high ? formatRate(low) : priceRange(formatRate(low), formatRate(high));
        const below = g.dy + (map.project(g.anchor).y) < height * 0.55;
        return (
          <div
            key={g.key}
            ref={(n) => (n ? nodes.current.set(g.key, n) : nodes.current.delete(g.key))}
            className={cn("absolute left-0 top-0", (isOpen || holdsSelection || members.some((m) => m.id === hoverId)) && "z-10")}
          >
            <button
              ref={(n) => (n ? groupButtons.current.set(g.key, n) : groupButtons.current.delete(g.key))}
              type="button"
              data-cartouche-group=""
              data-hot={members.some((m) => m.id === hoverId) ? "" : undefined}
              aria-expanded={isOpen}
              aria-current={!isOpen && holdsSelection ? "true" : undefined}
              aria-label={groupLabel(members.length, places.join(" · "), span)}
              onClick={(e) => {
                e.stopPropagation();
                open(g);
              }}
              className={cn(cartoucheClass(!isOpen && holdsSelection, members.some((m) => m.id === hoverId)), "max-w-[18.75rem]", isOpen && "bg-secondary")}
            >
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                <Users className="size-[1.125rem]" />
              </span>
              <span className="grid min-w-0 leading-tight">
                <span className="text-sm font-semibold">{countLabel ? countLabel(members.length) : t("explore.count", { count: members.length })}</span>
                <span className="truncate text-caption text-muted-foreground">{places.join(" · ")}</span>
              </span>
              {span && <span className="self-stretch border-s border-border ps-2.5 text-sm font-semibold tabular-nums leading-[2rem]">{span}</span>}
            </button>
            {/* One card holding the members, at least as wide as the group, so
                no cartouche behind it shows through the gaps. */}
            {isOpen && (
              <ul
                role="list"
                className={cn(
                  "pointer-events-auto absolute start-0 flex w-max min-w-full flex-col gap-1 rounded-[1.75rem] bg-card p-1.5 animate-fade-in",
                  "shadow-[inset_0_0_0_1px_hsl(var(--input-edge)),0_10px_28px_hsl(var(--foreground)/0.18)]",
                  below ? "top-full mt-1.5" : "bottom-full mb-1.5",
                )}
              >
                {members.map((m) => (
                  <li key={m.id}>
                    <Cartouche
                      sitter={m}
                      formatRate={formatRate}
                      selected={m.id === selectedId}
                      hot={m.id === hoverId}
                      onSelect={onSelect}
                      onHover={onHover}
                      onKeyDown={onMemberKey(g)}
                      buttonRef={(n) => (n ? memberButtons.current.set(m.id, n) : memberButtons.current.delete(m.id))}
                      inStack
                    />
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


function cartoucheClass(selected: boolean, hot: boolean, inStack = false) {
  return cn(
    "pointer-events-auto relative flex min-h-12 items-center gap-2.5 whitespace-nowrap rounded-full bg-card py-1.5 pe-3 ps-[0.4375rem] text-start text-foreground",
    /* Alone on the map a cartouche needs its edge and shadow; inside a
       stack's card it is a row of it. */
    inStack ? "w-full" : "shadow-[inset_0_0_0_1px_hsl(var(--input-edge)),0_2px_8px_hsl(var(--foreground)/0.12)]",
    "transition-[transform,box-shadow,background-color] duration-150 ease-out active:scale-[0.97]",
    "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-ring",
    "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-secondary",
    /* Hover (from the map or from its list row) is a lighter edition of the
       selection — a 1.5 px ink edge — never a fill change alone
       (ETHALA 1.5 motion review: the fill step was about 1.07:1). */
    hot && (inStack ? "bg-secondary shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline))]" : "bg-secondary shadow-[inset_0_0_0_1.5px_hsl(var(--select-outline)),0_3px_10px_hsl(var(--foreground)/0.14)]"),
    selected && (inStack ? "shadow-[inset_0_0_0_2px_hsl(var(--select-outline))]" : "shadow-[inset_0_0_0_2px_hsl(var(--select-outline)),0_4px_14px_hsl(var(--foreground)/0.16)]"),
  );
}

function Cartouche({
  sitter,
  formatRate,
  selected,
  hot,
  onSelect,
  onHover,
  onKeyDown,
  buttonRef,
  inStack = false,
}: {
  sitter: CartoucheSitter;
  formatRate: (amount: number) => string;
  selected: boolean;
  hot: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  buttonRef?: (node: HTMLButtonElement | null) => void;
  inStack?: boolean;
}) {
  /* A re-layout can unmount the cartouche under the pointer, and a node that
     is gone never receives pointerleave: it lets go of the hover itself. */
  const pointed = useRef(false);
  const hover = useRef(onHover);
  hover.current = onHover;
  useEffect(
    () => () => {
      if (pointed.current) hover.current(null);
    },
    [],
  );
  return (
    <button
      ref={buttonRef}
      type="button"
      data-cartouche=""
      data-sitter-id={sitter.id}
      data-hot={hot ? "" : undefined}
      aria-pressed={selected}
      aria-label={sitter.label}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(sitter.id);
      }}
      onKeyDown={onKeyDown}
      onPointerEnter={(e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        pointed.current = true;
        onHover(sitter.id);
      }}
      onPointerLeave={(e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        pointed.current = false;
        onHover(null);
      }}
      className={cartoucheClass(selected, hot, inStack)}
    >
      {sitter.art ? (
        <img src={sitter.art} alt="" aria-hidden="true" draggable={false} className="size-8 shrink-0 rounded-full bg-brand-soft object-cover" />
      ) : (
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
          {sitter.initials}
        </span>
      )}
      <span className="grid leading-tight">
        <span className="text-sm font-semibold">
          <bdi>{sitter.name}</bdi>
        </span>
        <span className="text-caption text-muted-foreground">
          <bdi>{sitter.place}</bdi>
        </span>
      </span>
      {(sitter.rate !== null || sitter.food) && (
        <span className="flex items-center gap-1.5 self-stretch border-s border-border ps-2.5">
          {sitter.rate !== null && <span className="text-sm font-semibold tabular-nums">{formatRate(sitter.rate)}</span>}
          {sitter.food && <FoodIcon offer={sitter.food} className="size-[1.125rem] text-muted-foreground" />}
        </span>
      )}
    </button>
  );
}
