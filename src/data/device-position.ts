import { pointWilaya } from "./location";

/* ---------------------------------------------------------------------------
   THE DEVICE POSITION — in memory, for this visit only (ETHALA 1.0 §3.4).

   « À proximité de moi » orders results from where the person is. The
   position the browser gives is kept HERE and nowhere else: not in a URL,
   not in a request or a published post, and ETHALA sends it to nobody. What
   the settings keep of it is the approximate area it falls in
   (`approximateLocation`), never the point. A reload forgets the point; the
   person taps again. When the map goes to that area, the tile server serves
   it, so the provider learns roughly which area is on screen — as it does
   for any area the person pans to. The point itself is never in a request.

   It is coarsened on arrival (two decimals, about a kilometre), because
   nothing ETHALA does needs more: proximity is ordered between wilaya
   chefs-lieux and the map shows approximate zones.

   This module holds no React; `use-device-position.ts` asks the browser.
   ------------------------------------------------------------------------ */

export type DevicePoint = {
  lat: number;
  lng: number;
  /** The browser's own accuracy radius, in metres. */
  accuracyM: number;
  /** The wilaya whose chef-lieu is nearest — the approximate zone a
      publication carries, never a claim about where the person lives. */
  wilayaId: string;
};

/** Beyond this radius the answer is too vague to order by (an IP-based or
    cell-tower fix): it is used, but said to be imprecise. */
export const IMPRECISE_ACCURACY_M = 10_000;

let current: DevicePoint | null = null;
const listeners = new Set<() => void>();

const coarse = (deg: number) => Math.round(deg * 100) / 100;

/** Records a browser answer; null when it falls outside the area ETHALA
    covers (no wilaya within range). */
export function rememberDevicePoint(lat: number, lng: number, accuracyM: number): DevicePoint | null {
  const wilayaId = pointWilaya([lat, lng]);
  current = wilayaId ? { lat: coarse(lat), lng: coarse(lng), accuracyM: Math.round(accuracyM), wilayaId } : null;
  listeners.forEach((l) => l());
  return current;
}

export function forgetDevicePoint(): void {
  if (!current) return;
  current = null;
  listeners.forEach((l) => l());
}

export function getDevicePoint(): DevicePoint | null {
  return current;
}

export function subscribeDevicePoint(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
