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

/* ---------------------------------------------------------------------------
   THE DARK APPEARANCE — the same roles once the light goes down. Deep teal
   cannot be read on a dark ground, so the action colour is the same hue,
   lifted; each ground keeps its space's hue; surfaces grow lighter as they
   come forward instead of casting a shadow. Golden amber, soft amber,
   luminous teal, deep shadow teal, black and white are the same in both.
   Only the `[data-theme="dark"]` tokens of `src/index.css` read these.
   ------------------------------------------------------------------------ */
export const PALETTE_DARK = {
  warmNight: "#1B1510",
  artNight: "#382D22",
  sageNight: "#0E1A17",
  ivoryNight: "#161410",
  surfaceDark: "#212120",
  raisedDark: "#2A2A28",
  fillDark: "#32322F",
  fillDarkHover: "#41413E",
  hairlineDark: "#3C3C39",
  controlBoundaryDark: "#80807A",
  trackDark: "#4C4C48",
  disabledSurfaceDark: "#2E2E2C",
  disabledLabelDark: "#73736D",
  secondaryLabelDark: "#BCBCB8",
  tertiaryLabelDark: "#9E9E99",
  liftedTeal: "#75C7BF",
  liftedTealHover: "#8FD6CF",
  liftedTealPressed: "#5DB6AD",
  softTealDark: "#21403D",
  successDark: "#75CC95",
  successSurfaceDark: "#1D3427",
  warningDark: "#E9B863",
  warningSurfaceDark: "#382C17",
  errorDark: "#F87E72",
  errorSurfaceDark: "#411D1B",
} as const;
