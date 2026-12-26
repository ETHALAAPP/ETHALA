import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

import { themeSpaceFor, type ThemeSpace } from "@/data/workspace";
import { isAnimalVisit } from "@/data/booking-animal";
import { PALETTE, PALETTE_DARK } from "@/lib/palette";
import { useTheme, type Theme } from "@/lib/theme";
import { useDemo } from "@/state/demo/context";

/** The browser chrome colour for each ground — must track src/index.css. */
const THEME_COLOR: Record<Theme, Record<ThemeSpace, string>> = {
  light: { owner: PALETTE.warmBeige, sitter: PALETTE.pastelSage, neutral: PALETTE.neutralHover },
  dark: { owner: PALETTE_DARK.warmNight, sitter: PALETTE_DARK.sageNight, neutral: PALETTE_DARK.ivoryNight },
};

/**
 * Paints the whole document with the active space's ground (ETHALA 1.0).
 *
 * One attribute on <html>, `data-space`, switches the few tokens that differ
 * between the owner and sitter themes; every component reads the same
 * tokens, so nothing else branches on the space. Set in a layout effect so a
 * screen never paints one frame on the wrong ground. Renders nothing.
 */
export default function SpaceTheme() {
  const location = useLocation();
  const { state } = useDemo();
  const theme = useTheme();
  const space = isAnimalVisit(location) ? "owner" : themeSpaceFor(location.pathname, state.activeWorkspace);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.space !== space) root.dataset.space = space;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = THEME_COLOR[theme][space];
    /* index.html paints a reload on this ground before the app has loaded. */
    try { sessionStorage.setItem("ethala.space", space); } catch { /* The neutral ground, then. */ }
  }, [space, theme]);

  return null;
}
