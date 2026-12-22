import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  IMPRECISE_ACCURACY_M,
  getDevicePoint,
  rememberDevicePoint,
  subscribeDevicePoint,
  type DevicePoint,
} from "@/data/device-position";

/* ---------------------------------------------------------------------------
   « À PROXIMITÉ DE MOI » (ETHALA 1.0 §3.4) — the device position, on demand.

   Asked only when the person presses the button (never on arrival, never
   because « nearby » was selected), once: no watch, no background tracking.
   The answer is kept in memory for this visit (`data/device-position.ts`)
   and used to order results from where the person is — no wilaya or commune
   to confirm in this mode.

   Every outcome has its own state, and none is dressed up as success:
   unsupported (no API, or a page not served securely), denied, unavailable,
   too slow, outside the area ETHALA covers; a fix with a wide accuracy
   radius is used but said to be imprecise.
   ------------------------------------------------------------------------ */

export type PositionState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "found"; point: DevicePoint; imprecise: boolean }
  | { status: "denied" | "unavailable" | "timeout" | "unsupported" | "outside" };

export const POSITION_ERRORS = ["denied", "unavailable", "timeout", "unsupported", "outside"] as const;
export type PositionError = (typeof POSITION_ERRORS)[number];

/** The state's failure, when the last ask ended in one. */
export function positionError(state: PositionState): PositionError | null {
  return (POSITION_ERRORS as readonly string[]).includes(state.status) ? (state.status as PositionError) : null;
}

/** The remembered point, live, for screens that only read it. */
export function useDevicePoint(): DevicePoint | null {
  return useSyncExternalStore(subscribeDevicePoint, getDevicePoint, () => null);
}

const foundState = (point: DevicePoint): PositionState => ({
  status: "found",
  point,
  imprecise: point.accuracyM > IMPRECISE_ACCURACY_M,
});

/** `onFound` hears each new fix (never the one already known on arrival). */
export function useDevicePosition(onFound?: (point: DevicePoint) => void) {
  const found = useRef(onFound);
  useEffect(() => {
    found.current = onFound;
  });
  /* A point already asked for during this visit is reused, not asked again. */
  const [state, setState] = useState<PositionState>(() => {
    const known = getDevicePoint();
    return known ? foundState(known) : { status: "idle" };
  });
  const asking = useRef(false);

  const locate = useCallback(() => {
    if (asking.current) return;
    if (typeof navigator === "undefined" || !("geolocation" in navigator) || !window.isSecureContext) {
      setState({ status: "unsupported" });
      return;
    }
    asking.current = true;
    setState({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        asking.current = false;
        const point = rememberDevicePoint(position.coords.latitude, position.coords.longitude, position.coords.accuracy);
        setState(point ? foundState(point) : { status: "outside" });
        if (point) found.current?.(point);
      },
      (error) => {
        asking.current = false;
        setState({
          status: error.code === error.PERMISSION_DENIED ? "denied" : error.code === error.TIMEOUT ? "timeout" : "unavailable",
        });
      },
      /* Town-level is all that is used: no high accuracy, a recent fix is fine. */
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 10 * 60_000 },
    );
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, locate, reset };
}
