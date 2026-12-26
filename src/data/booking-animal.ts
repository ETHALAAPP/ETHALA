/**
 * Animals are added and edited in one place: the owner's My animals. A screen
 * that needs one of the two sends the visitor there and is found again on the
 * way back. The destination is the preceding history entry, never an
 * arbitrary URL.
 */
export type BookingOrigin = { sitterId: string; search: string };
type Place = { pathname: string; search: string; state: unknown };
type VisitState = { bookingOrigin?: BookingOrigin; animalVisit?: boolean } | null;

const onAnimals = ({ pathname, search }: Place) => {
  const params = new URLSearchParams(search);
  return pathname === "/" && (params.get("panel") === "add" || params.has("animal"));
};

/** The request a visit to My animals came from. */
export function bookingOrigin(location: Place): BookingOrigin | null {
  if (!onAnimals(location)) return null;
  const origin = (location.state as VisitState)?.bookingOrigin;
  return origin && typeof origin.sitterId === "string" && origin.sitterId && typeof origin.search === "string"
    ? origin : null;
}

/** My animals opened from another screen, which closing returns to. */
export function isAnimalVisit(location: Place): boolean {
  return bookingOrigin(location) !== null || (onAnimals(location) && (location.state as VisitState)?.animalVisit === true);
}

/** Where an animal is edited. */
export const animalPath = (id: string) => `/?animal=${encodeURIComponent(id)}`;
export const ANIMAL_VISIT = { animalVisit: true } as const;

export type CarePanelStep = "needs" | "location" | "care" | "publish";

/** The care journey of one animal, open beside its card. */
export function carePath(petId: string, intent: "search" | "publish" | null, panel: CarePanelStep): string {
  return "/?" + new URLSearchParams({ pet: petId, intent: intent ?? "search", animal: petId, panel });
}
