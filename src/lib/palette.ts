/* ---------------------------------------------------------------------------
   COLOR PALETTE 2.0 — the HEX values, for the few places a CSS variable
   cannot reach: the browser chrome's colour, a canvas, an SVG built as a
   string, the web manifest. Everything else reads the tokens of
   `src/index.css` (`bg-primary`, `hsl(var(--border))`), which are these same
   colours. `npm run check:palette` compares the two and refuses any other
   colour in `src/`.
   ------------------------------------------------------------------------ */
export const PALETTE = {
  deepTeal: "#0B4B46",
  goldenAmber: "#F2A624",
  warmBeige: "#F5E7D6",
  pastelSage: "#E3EEE9",
  white: "#FFFFFF",
  balancedIvory: "#F6F5EF",
  pureBlack: "#000000",
  success: "#167044",
  functionalRed: "#B42318",
  secondaryLabel: "#525252",
  tertiaryLabel: "#6B6B6B",
  neutralHover: "#F2F2F2",
  neutralPressed: "#E6E6E6",
  softTeal: "#E2E9E9",
  disabledSurface: "#EBEBEB",
  disabledLabel: "#929292",
  primaryHover: "#0A4540",
  primaryPressed: "#093F3B",
  hairline: "#E0E0E0",
  controlBoundary: "#808080",
  successSurface: "#E8F1EC",
  errorSurface: "#F8E9E8",
  darkAmber: "#795312",
  warningSurface: "#FDF2DE",
  softAmber: "#F7CA7C",
  luminousTeal: "#B6C9C8",
  deepShadowTeal: "#041E1C",
} as const;
