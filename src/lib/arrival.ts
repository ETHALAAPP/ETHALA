import { createContext, useContext } from "react";

/* A screen a card opens is made out of sight before it is shown
   (`components/layout/Cover.tsx`). What it does because a person has REACHED
   it — taking the focus, standing at its request, writing a bookmark — waits
   until they have, and is never done for a screen left before that. */

type Undo = () => void;

export interface Arrival {
  /** Runs `run` once the screen is reached: now, when it is. Returns what
      undoes it, or gives it up. */
  when(run: () => void | Undo): Undo;
}

export function arrival(): Arrival & { land(): void } {
  const waiting = new Set<() => void>();
  let landed = false;
  return {
    when(run) {
      let undo: Undo | undefined;
      const go = () => { undo = run() || undefined; };
      if (landed) go();
      else waiting.add(go);
      return () => {
        waiting.delete(go);
        undo?.();
      };
    },
    land() {
      landed = true;
      const all = [...waiting];
      waiting.clear();
      all.forEach((go) => go());
    },
  };
}

/** Everywhere else a screen is reached as soon as it is made. */
export const ARRIVED: Arrival = arrival();
(ARRIVED as ReturnType<typeof arrival>).land();

export const ArrivalContext = createContext<Arrival>(ARRIVED);

/** Never changes for a screen, so landing draws nothing again. */
export const useArrival = () => useContext(ArrivalContext);
