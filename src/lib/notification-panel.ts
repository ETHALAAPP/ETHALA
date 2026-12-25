import { useSyncExternalStore } from "react";

/**
 * A request to open the notifications panel from outside the bell — the old
 * address `/messages?tab=notifications` (bookmarks, links already shared)
 * lands on Messages and asks for the panel instead. The bell reads the
 * request and clears it; nothing is persisted.
 */
let pending = false;
const listeners = new Set<() => void>();

export function requestNotificationPanel() {
  pending = true;
  listeners.forEach((l) => l());
}

export function clearNotificationPanelRequest() {
  if (!pending) return;
  pending = false;
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => pending;

export function useNotificationPanelRequest(): boolean {
  return useSyncExternalStore(subscribe, read, read);
}
