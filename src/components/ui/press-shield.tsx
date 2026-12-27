import * as React from "react"

/** Under a menu or a list that is open: it covers the page without being
    seen, so a press outside closes what is open and does nothing else. */
export const PressShield = React.forwardRef<HTMLDivElement>((props, ref) => (
  <div {...props} ref={ref} aria-hidden="true" className="pointer-events-auto fixed inset-0 z-50" />
))
PressShield.displayName = "PressShield"
