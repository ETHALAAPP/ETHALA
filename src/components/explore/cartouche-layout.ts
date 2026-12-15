/* ---------------------------------------------------------------------------
   Placement of the map cartouches (ETHALA 1.5, Gate B Q1 — OWN-008/009).

   A cartouche is wide (avatar, name, commune, rate, food) and sitters share
   administrative points (two in one commune have the same coordinates), so a
   GeoJSON cluster radius cannot keep them apart. They are placed in SCREEN
   space, at rest, in the list's order (the order is the priority):

     1. at its own point, else just above or just below it (a short column
        around the commune — never far from where the sitter said they are);
     2. else, if nothing is there, pulled inside the map at its point;
     3. else it joins the cartouche it collides with: the two become a GROUP
        (opened on demand as a stack of the same cartouches).

   Nothing placed overlaps anything else, none leaves the map, none sits under
   an obstacle (the zoom control). A group that grows takes in whatever it
   would now cover. Pure: screen coordinates in, groups out.
   ------------------------------------------------------------------------ */

export type CartoucheBox = { id: string; x: number; y: number; w: number; h: number };
export type Obstacle = { x: number; y: number; w: number; h: number };
export type PlacedGroup = { x: number; y: number; w: number; h: number; members: string[] };

export type PlaceOptions = {
  width: number;
  height: number;
  /** Boxes nothing may be placed under (the map's own controls). */
  obstacles?: Obstacle[];
  /** Least width of a group's cartouche (it says « N pet-sitters » and the
      communes); a group grows to it. */
  groupMinWidth?: number;
  /** Clear space kept around every cartouche and from the map's edges. */
  gap?: number;
  edge?: number;
};

type Slot = PlacedGroup & { obstacle: boolean };

/** Offsets tried around a point, in rows: the point, one row up, one down. */
const ROWS = [0, -1, 1];

export function placeCartouches(items: readonly CartoucheBox[], options: PlaceOptions): PlacedGroup[] {
  const { width, height, obstacles = [], groupMinWidth = 0, gap = 6, edge = 8 } = options;
  const slots: Slot[] = obstacles.map((o) => ({ ...o, members: [], obstacle: true }));

  const collides = (a: { x: number; y: number; w: number; h: number }, b: Slot) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap;
  const firstHit = (a: { x: number; y: number; w: number; h: number }, except?: Slot) =>
    slots.find((s) => s !== except && collides(a, s)) ?? null;
  const inside = (x: number, y: number, w: number, h: number) =>
    x - w / 2 >= edge && x + w / 2 <= width - edge && y - h / 2 >= edge && y + h / 2 <= height - edge;
  const clampX = (x: number, w: number) => Math.max(w / 2 + edge, Math.min(width - w / 2 - edge, x));
  const clampY = (y: number, h: number) => Math.max(h / 2 + edge, Math.min(height - h / 2 - edge, y));

  /* A group that grew takes in every cartouche it now covers, until it
     covers none (each absorption can grow it no further than its widest). */
  const mate = (group: Slot) => slots.find((s) => s !== group && !s.obstacle && collides(group, s)) ?? null;
  const absorb = (group: Slot) => {
    /* Cartouches only: a control met first must not end the loop and leave
       a covered cartouche behind (ETHALA 1.5 code review). */
    for (let hit = mate(group); hit; hit = mate(group)) {
      group.members.push(...hit.members);
      group.w = Math.max(group.w, hit.w);
      group.h = Math.max(group.h, hit.h);
      slots.splice(slots.indexOf(hit), 1);
      group.x = clampX(group.x, group.w);
      group.y = clampY(group.y, group.h);
    }
  };

  for (const item of items) {
    const { w, h } = item;
    let spot: { x: number; y: number } | null = null;
    for (const row of ROWS) {
      const x = item.x;
      const y = item.y + row * (h + gap);
      if (inside(x, y, w, h) && !firstHit({ x, y, w, h })) {
        spot = { x, y };
        break;
      }
    }
    if (!spot) {
      const x = clampX(item.x, w);
      const y = clampY(item.y, h);
      if (!firstHit({ x, y, w, h })) spot = { x, y };
    }
    /* Only a control in the way: slide beside it, on the same row. */
    for (let i = 0; !spot && i < ROWS.length; i++) {
      const y = clampY(item.y + ROWS[i] * (h + gap), h);
      const hit = firstHit({ x: clampX(item.x, w), y, w, h });
      if (!hit?.obstacle) continue;
      for (const x of [hit.x - (hit.w + w) / 2 - gap, hit.x + (hit.w + w) / 2 + gap]) {
        if (inside(x, y, w, h) && !firstHit({ x, y, w, h })) {
          spot = { x, y };
          break;
        }
      }
    }
    if (spot) {
      slots.push({ x: spot.x, y: spot.y, w, h, members: [item.id], obstacle: false });
      continue;
    }
    const at = { x: clampX(item.x, w), y: clampY(item.y, h), w, h };
    const into = slots.find((s) => !s.obstacle && collides(at, s));
    if (!into) {
      /* Only an obstacle is in the way and the map has no other room: it is
         drawn where it must be rather than lost. */
      slots.push({ ...at, members: [item.id], obstacle: false });
      continue;
    }
    into.members.push(item.id);
    into.w = Math.max(into.w, w, groupMinWidth);
    into.h = Math.max(into.h, h);
    into.x = clampX(into.x, into.w);
    into.y = clampY(into.y, into.h);
    absorb(into);
  }

  return slots.filter((s) => !s.obstacle).map(({ x, y, w, h, members }) => ({ x, y, w, h, members }));
}
