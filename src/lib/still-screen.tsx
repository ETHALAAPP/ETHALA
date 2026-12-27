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

/** The same for a page that takes turns: asked at the moment it navigates, so
    a page that begins or stops waiting has nothing to draw again. */
export const quietWhile = (navigation: Navigation, waiting: () => boolean): Navigation => {
  const { navigator } = navigation;
  const open = <A extends unknown[]>(go: (...args: A) => void) => (...args: A) => { if (!waiting()) go(...args); };
  return {
    ...navigation,
    navigator: {
      ...navigator,
      createHref: (to) => navigator.createHref(to),
      go: open((delta) => navigator.go(delta)),
      push: open((to, state, options) => navigator.push(to, state, options)),
      replace: open((to, state, options) => navigator.replace(to, state, options)),
    },
  };
};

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
