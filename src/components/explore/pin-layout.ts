/* ---------------------------------------------------------------------------
   Which map pins stand alone and which share one.

   A pin's tip marks a place, so it is never moved aside to make room (what
   the 1.5 cartouches did): two pins that would cover each other become ONE,
   led by the first in the list's order and carrying their number. Zooming in
   separates them as soon as there is room. Pure: screen points in, groups out.
   ------------------------------------------------------------------------ */

export type PinPoint = { id: string; x: number; y: number };
export type PinGroup = { lead: string; members: string[] };

/** A collapsed pin's width: closer than this, one would cover the other. */
export const PIN_REACH_PX = 44;

/**
 * `items` in the list's order: the first keeps its place. `first` (the
 * selection) leads whatever it belongs to, so its name is the one shown.
 */
export function groupPins(items: readonly PinPoint[], first: string | null = null, reach = PIN_REACH_PX): PinGroup[] {
  const chosen = first ? items.find((item) => item.id === first) : undefined;
  const ordered = chosen ? [chosen, ...items.filter((item) => item !== chosen)] : items;
  const groups: { at: PinPoint; members: string[] }[] = [];
  for (const item of ordered) {
    /* The nearest lead within reach, not the first met: an item between two
       pins joins the one it is drawn over. */
    let best: (typeof groups)[number] | null = null;
    let distance = reach;
    for (const group of groups) {
      const d = Math.hypot(group.at.x - item.x, group.at.y - item.y);
      if (d < distance) {
        best = group;
        distance = d;
      }
    }
    if (best) best.members.push(item.id);
    else groups.push({ at: item, members: [item.id] });
  }
  return groups.map(({ at, members }) => ({ lead: at.id, members }));
}

/** Whether zooming in can separate these places, or they are one and the same
    (two people who gave the same commune). */
export function separable(points: readonly (readonly [lat: number, lng: number])[]): boolean {
  return points.some((p) => Math.abs(p[0] - points[0][0]) > 0.002 || Math.abs(p[1] - points[0][1]) > 0.002);
}
