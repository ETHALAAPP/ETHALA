import { useSyncExternalStore } from "react";

/**
 * Which notifications this device has already looked at, per space.
 *
 * View state, like a social network's bell: opening Messages › Notifications
 * marks what is listed as seen, and the counts on the tab and on Messages drop.
 * A notification is keyed by its id AND its moment, so the same request
 * changing again comes back as new. Kept outside the demo record: it states
 * nothing about the marketplace, only what this person has seen here.
 */
const KEY = "ethala.notifications.seen";
type Seen = Record<string, string[]>;

const listeners = new Set<() => void>();
let cache: Seen | null = null;

function read(): Seen {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    cache = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Seen) : {};
  } catch {
    cache = {};
  }
  return cache;
}

export const notificationKey = (n: { id: string; at: string }) => `${n.id}@${n.at}`;

export function markNotificationsSeen(side: string, items: { id: string; at: string }[]) {
  const current = read();
  const before = new Set(current[side] ?? []);
  const keys = items.map(notificationKey);
  if (keys.every((k) => before.has(k))) return;
  /* Only what is listed now: an old key can never match again. */
  cache = { ...current, [side]: keys };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* Best effort: the counts simply stay until the next look. */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSeenNotifications(): Seen {
  return useSyncExternalStore(subscribe, read, read);
}

export function unseenCount(seen: Seen, side: string, items: { id: string; at: string }[]): number {
  const set = new Set(seen[side] ?? []);
  return items.filter((n) => !set.has(notificationKey(n))).length;
}
