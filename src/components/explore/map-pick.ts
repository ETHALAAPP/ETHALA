import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { wilayaName } from "@/data/algeria";
import { pointWilaya, preciseLocation, publicPoint } from "@/data/location";
import { useAppLocale } from "@/hooks/use-locale";
import { isolate } from "@/utils/format";

/**
 * « Choisir sur la carte » on desktop, beside the screen's own map.
 *
 * While the « Filtres » popover has that option open and the explorer's map
 * is on screen, the point is chosen ON that map (it is the one part of the
 * screen left sharp), not on a second, smaller map inside the panel. This
 * store is the link between the two: the panel starts and ends the choice and
 * confirms it; the map shows the mark and reports a tap. Nothing here is
 * saved — the point only becomes the search's draft on « Confirmer le lieu ».
 */
type Point = readonly [number, number];
/** Phone and narrow screens: the panel is closed while the person picks, so
    the map carries the confirmation itself and hands the point back. */
export type PickHandoff = { confirm: (point: Point) => void; cancel: () => void };
/** `pick`: a tap places the point. `show`: the map follows what the panel
    chose (the device position, a wilaya) — `zoom` says how close, `mark`
    whether the point is exact enough to mark. */
type PickState = {
  active: boolean;
  mode: "pick" | "show";
  point: Point | null;
  zoom: number | null;
  mark: boolean;
  handoff: PickHandoff | null;
};

const IDLE: PickState = { active: false, mode: "pick", point: null, zoom: null, mark: true, handoff: null };
let state: PickState = IDLE;
const listeners = new Set<() => void>();
const maps = new Set<HTMLElement>();

function set(next: PickState) {
  state = next;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useMapPick = () => useSyncExternalStore(subscribe, () => state, () => state);

export const startMapPick = (point: Point | null, handoff: PickHandoff | null = null) =>
  set({ ...IDLE, active: true, point, handoff });
export const showOnMap = (point: Point | null, zoom: number | null, mark: boolean) => {
  if (state.active && state.mode === "show" && state.point?.[0] === point?.[0] && state.point?.[1] === point?.[1] && state.zoom === zoom && state.mark === mark) return;
  set({ ...IDLE, active: true, mode: "show", point, zoom, mark });
};
export const stopMapPick = () => {
  if (state.active || state.point) set(IDLE);
};
export const setMapPickPoint = (point: Point) => {
  if (state.active && state.mode === "pick") set({ ...state, point });
};

/** The explorer's map frames register themselves; the one drawn on screen is
    the one the person can pick on. */
export function registerPickMap(frame: HTMLElement) {
  maps.add(frame);
  return () => {
    maps.delete(frame);
  };
}

export function visiblePickMap(): HTMLElement | null {
  for (const frame of maps) {
    const r = frame.getBoundingClientRect();
    if (r.width > 120 && r.height > 120) return frame;
  }
  return null;
}

/** Where the point fell, in the words of the in-panel picker; `wilaya` null
    while it cannot be confirmed (no point yet, or outside Algeria). */
export function usePickOutcome(point: Point | null): { text: string | null; ok: boolean } {
  const { t } = useTranslation();
  const locale = useAppLocale();
  if (!point) return { text: null, ok: false };
  const location = preciseLocation(point, "map", true);
  const shown = location && publicPoint({ publicLocation: location });
  const wilaya = shown ? pointWilaya(shown.point) : null;
  if (!shown || !wilaya) return { text: t("needFlow.location.error.outside"), ok: false };
  return {
    text: t("locationPicker.pointPreview", { wilaya: isolate(wilayaName(wilaya, locale) ?? ""), point: isolate(shown.point.map((c) => c.toFixed(5)).join(", ")) }),
    ok: true,
  };
}
