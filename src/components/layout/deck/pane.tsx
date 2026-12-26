import { createContext, useContext, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";

/** Where a page of the deck stands: on screen, or waiting beside it (`beside`
    is then its key). Outside the deck a page is always on screen. */
export const PaneContext = createContext<{ beside: string | null }>({ beside: null });

/** Whether this page is the one on screen: what may speak for the app (its
    title, what it marks as seen, where the focus goes). */
export const usePaneActive = () => useContext(PaneContext).beside === null;

/** An id that stays unique while the same screen is laid out twice. */
export function usePaneId(id: string): string {
  const { beside } = useContext(PaneContext);
  return beside === null ? id : `${id}-${beside.replace(/[^a-z]+/gi, "-")}`;
}

/** The document's title and description, said by the page on screen only. */
export function PageHead({ children }: { children: ReactNode }) {
  return usePaneActive() ? <Helmet>{children}</Helmet> : null;
}
