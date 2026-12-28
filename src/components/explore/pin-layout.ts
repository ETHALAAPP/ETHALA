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

/** Past the edge of the map: what stands there still has its body, its number
    or its shadow inside. */
const EDGE_PX = PIN_REACH_PX * 2;

/**
 * The pins that are seen: they lead their group and stand in the frame. `also`
 * is there wherever it stands (the selection, the one that has the focus).
 */
export function seenPins(points: readonly PinPoint[], groups: readonly PinGroup[], frame: { width: number; height: number }, also: readonly (string | null | undefined)[] = []): Set<string> {
  const leads = new Set(groups.map((group) => group.lead));
  const seen = new Set<string>();
  for (const { id, x, y } of points) {
    const inside = x > -EDGE_PX && x < frame.width + EDGE_PX && y > -EDGE_PX && y < frame.height + EDGE_PX;
    if ((inside && leads.has(id)) || also.includes(id)) seen.add(id);
  }
  return seen;
}

/**
 * How many zoom levels a group needs to come apart: each level doubles every
 * distance on screen, so the closest pair of DISTINCT points decides. Points
 * on the very same spot never come apart (null): they are spread instead.
 */
export function zoomToSeparate(points: readonly PinPoint[], reach = PIN_REACH_PX): number | null {
  let closest = Infinity;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
      if (d > 0.5 && d < closest) closest = d;
    }
  }
  return Number.isFinite(closest) ? Math.max(1, Math.log2((reach * 1.2) / closest)) : null;
}

/**
 * Where each pin of a spread stands, in px from the spot they share (the tip
 * of each pin, y down). Up to five on an arc ABOVE the spot — a pin's body
 * stands over its tip, so one below would cover the real place — up to nine
 * on a circle, more on a spiral, so none covers another. Only the drawing
 * moves: the places stay where they are.
 */
export function spiderOffsets(count: number, reach = PIN_REACH_PX): [number, number][] {
  if (count <= 5) {
    const span = (count === 2 ? 100 : 140) * (Math.PI / 180);
    const step = count > 1 ? span / (count - 1) : 0;
    const radius = Math.max(reach * 1.35, count > 1 ? (reach + 8) / (2 * Math.sin(step / 2)) : 0);
    return Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 - span / 2 + i * step;
      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
  }
  if (count <= 9) {
    const radius = Math.max(reach * 1.35, (count * (reach + 8)) / (2 * Math.PI));
    return Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    });
  }
  const offsets: [number, number][] = [];
  let length = reach;
  let angle = -Math.PI / 2;
  for (let i = 0; i < count; i++) {
    angle += (reach + 6) / length;
    offsets.push([length * Math.cos(angle), length * Math.sin(angle)]);
    length += ((reach + 6) * 1.35) / (2 * Math.PI) * ((reach + 6) / length);
  }
  return offsets;
}
