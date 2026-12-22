import { useLocation, useNavigate } from "react-router-dom";

import { lastView } from "@/lib/view-memory";

/**
 * Change the view of the current screen (`?view=`, `?tab=`) — back to how
 * that view was left: its filters, its open panel and its scroll. `first` is
 * the address of a view never opened yet. It replaces the entry, so Back
 * never walks through every view the person looked at.
 */
export function useScreenView() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (key: string, first: string) =>
    navigate({ pathname, search: lastView(pathname, key) ?? first }, { replace: true, preventScrollReset: true });
}
