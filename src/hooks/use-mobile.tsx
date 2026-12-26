import * as React from "react"

/** A media query read synchronously, so the first paint already has the
    right layout, and followed as the window changes. */
export function useMediaQuery(query: string) {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", onChange)
      return () => mql.removeEventListener("change", onChange)
    },
    [query],
  )
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

/** ETHALA 1.5: a screen wide enough for a list beside its map (lg). */
export function useIsWide() {
  return useMediaQuery("(min-width: 1024px)")
}

/** ETHALA 2.0: room for one more column (the first step of `src/wide.css`). */
export function useIsRoomy() {
  return useMediaQuery("(min-width: 1800px)")
}
