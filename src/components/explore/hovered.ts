/** What the pointer (or the keyboard) is on: one result, in the list or on the
    map, whose card and pin light up together. Kept beside React: a mouse
    crossing the page changes two attributes, where it had the whole explorer
    drawn again, every pin included, for each card it passed. */
export type Hovered = {
  readonly id: string | null;
  set: (id: string | null) => void;
  /** Told at every change; returns how to stop. */
  listen: (heard: () => void) => () => void;
};

export function createHovered(): Hovered {
  let id: string | null = null;
  const listeners = new Set<() => void>();
  return {
    get id() { return id; },
    set(next) {
      if (next === id) return;
      id = next;
      listeners.forEach((heard) => heard());
    },
    listen(heard) {
      listeners.add(heard);
      return () => { listeners.delete(heard); };
    },
  };
}
