import { useContext, useMemo, type ContextType, type ReactNode } from "react";
import { UNSAFE_LocationContext as LocationContext, UNSAFE_NavigationContext as NavigationContext, type Location } from "react-router-dom";

/* A screen that is drawn but is no longer, or not yet, the one the address
   names — a page waiting beside the current one, a sheet on its way out — reads
   the address it was opened at, and can navigate nowhere. */

type Navigation = ContextType<typeof NavigationContext>;
const nowhere = () => {};

export const quietNavigation = (navigation: Navigation): Navigation => ({
  ...navigation,
  navigator: { ...navigation.navigator, createHref: (to) => navigation.navigator.createHref(to), go: nowhere, push: nowhere, replace: nowhere },
});

/** `at`: the address to keep; without it the children are live. */
export function StillScreen({ at, children }: { at: Location | null; children: ReactNode }) {
  const live = useContext(LocationContext);
  const navigation = useContext(NavigationContext);
  const place = useMemo(() => (at ? { ...live, location: at } : live), [at, live]);
  const navigator = useMemo(() => (at ? quietNavigation(navigation) : navigation), [at, navigation]);
  return (
    <NavigationContext.Provider value={navigator}>
      <LocationContext.Provider value={place}>{children}</LocationContext.Provider>
    </NavigationContext.Provider>
  );
}
