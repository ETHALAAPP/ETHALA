/** Only the add panel reached from a booking has a return destination.
 * The destination is the preceding history entry, never an arbitrary URL. */
export type BookingOrigin = { sitterId: string; search: string };

export function bookingOrigin(location: { pathname: string; search: string; state: unknown }): BookingOrigin | null {
  if (location.pathname !== "/" || new URLSearchParams(location.search).get("panel") !== "add") return null;
  const origin = (location.state as { bookingOrigin?: BookingOrigin } | null)?.bookingOrigin;
  return origin && typeof origin.sitterId === "string" && origin.sitterId && typeof origin.search === "string"
    ? origin : null;
}
