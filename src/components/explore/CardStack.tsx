import { useImperativeHandle, useLayoutEffect, useMemo, useRef, type ComponentProps, type MutableRefObject, type ReactNode, type Ref, type RefObject } from "react";

import type { Hovered } from "./hovered";
import { useCardStack } from "./use-sitter-loop";

/** Brings a card to the front, wherever it is in the collection. */
export type CardStackHandle = { align: (id: string, focus?: boolean) => void };

/**
 * THE CARDS OF A STACK — pet-sitters, requests, animals. It is given the whole
 * collection and draws the cards near the front one; the rest is numbers
 * (`use-sitter-loop.ts`). It draws itself again as the stack moves along, and
 * the screen around it never does.
 */
export default function CardStack<T extends { id: string }>({ items, renderCard, weigh, again, bar, front, onPick, hovered, list, handle, ...rest }: {
  items: readonly T[];
  /** With the item's own key. */
  renderCard: (item: T) => ReactNode;
  /** How much a card has to say: the tallest lays out the whole stack. */
  weigh: (item: T) => number;
  /** What stands above the cards came or went: they are placed again. */
  again?: unknown;
  bar: RefObject<HTMLDivElement>;
  /** The id of the card in front, kept by the screen. */
  front: MutableRefObject<string | undefined>;
  onPick?: (id: string) => void;
  /** The card and the pin the pointer is on light up together. */
  hovered?: Hovered;
  list?: RefObject<HTMLUListElement>;
  handle?: Ref<CardStackHandle>;
} & Pick<ComponentProps<"ul">, "aria-label" | "onAnimationEnd"> & { "data-entering"?: boolean }) {
  const own = useRef<HTMLUListElement>(null);
  const node = list ?? own;
  const stack = useMemo(() => ({ ids: items.map((item) => item.id), weights: items.map(weigh) }), [items, again]); // eslint-disable-line react-hooks/exhaustive-deps
  const { there, align } = useCardStack(stack, node, bar, front, onPick);
  useImperativeHandle(handle, () => ({ align }), [align]);

  /* A card just made may be the one. */
  useLayoutEffect(() => {
    if (!hovered) return;
    let lit: HTMLElement | undefined;
    const light = () => {
      const card = Array.from((node.current?.children ?? []) as HTMLCollectionOf<HTMLElement>).find((el) => el.dataset.rowId === hovered.id);
      if (card === lit) return;
      lit?.removeAttribute("data-hot");
      card?.setAttribute("data-hot", "");
      lit = card;
    };
    light();
    const stop = hovered.listen(light);
    return () => {
      stop();
      lit?.removeAttribute("data-hot");
    };
  }, [hovered, node, there]);

  return (
    <>
      <ul role="list" tabIndex={0} ref={node} className="sitter-list" {...rest}>
        {there.map((i) => renderCard(items[i]))}
      </ul>
      <span className="sr-only" aria-live="polite" aria-atomic="true" />
    </>
  );
}
