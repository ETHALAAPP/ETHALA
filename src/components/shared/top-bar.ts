import { createContext } from "react";

/**
 * The top bar's geometry, shared by every screen that has one (Nidz 1.4
 * corrections, "Bouton retour — règle globale").
 *
 * Three shells draw a top bar — the browsable `Header`, the flow shell
 * `FlowScreen`, and the full-screen conversation `MessageThread` — and the
 * back control sits at the inline start of each. When the three bars had
 * different heights (56px, 64px, 64px), the same button sat 4px lower on a
 * flow step than on a profile, and appeared to jump between screens. One
 * height, one container, one sticky layer: the back button is in the same
 * place everywhere, and stays there while the page scrolls under the bar
 * instead of over it.
 */
/* ETHALA 1.6: no full-width surface. The bar is a transparent row: only its
   floating controls (logo, pills, buttons) are drawn, so the workspace ground
   and its zellige run continuously behind it. `chrome-bar` (index.css) lets
   pointer input through everywhere except on those controls. */
export const TOP_BAR = "chrome-bar sticky top-0 z-40 w-full";

/** The row inside the bar: 52px on phones, 64px from md — the 44px controls
    with a few pixels of air, nothing more (ETHALA navigation 2026). */
export const TOP_BAR_ROW = "container flex h-[3.25rem] items-center gap-3 md:h-16";

/**
 * Where a browsable screen's back control goes: an element at the inline
 * start of the sticky `Header`, provided by `Layout`. `BackButton` portals into
 * it when it exists, so a screen inside the browsable shell writes
 * `<BackButton fallback=… />` wherever it likes and the control still lands in
 * the bar — visible while the page scrolls, never on top of the content.
 * Outside the shell (flow steps, a conversation) there is no slot and the
 * control renders where it is written, which is their own bar.
 */
export const BackSlotContext = createContext<HTMLElement | null>(null);
