import { useSyncExternalStore } from "react";

import { getDemoAdmin, type DemoAdmin } from "./admins";

/* ---------------------------------------------------------------------------
   THE ADMIN DEMO'S SESSION (ETHALA 1.2) — separate from the user's.

   Its own localStorage key, never the demo state: signing in to `/admin`
   neither needs nor changes the person's account, and signing out of one
   leaves the other alone. It holds only which fictional administrator is
   « at the desk ». There is no password, token or expiry — there is nothing
   to secure in a browser-only prototype, and the screens say so.

   Read as untrusted input: an unknown id means signed out.
   ------------------------------------------------------------------------ */

export const ADMIN_SESSION_KEY = "ethala.admin.session";

type Stored = { adminId: string; since: string };

const listeners = new Set<() => void>();
let cached: { raw: string | null | undefined; value: (DemoAdmin & { since: string }) | null } = { raw: undefined, value: null };

function read(): (DemoAdmin & { since: string }) | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
  } catch {
    raw = null;
  }
  if (raw === cached.raw) return cached.value;
  let value: (DemoAdmin & { since: string }) | null = null;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<Stored>) : null;
    const admin = getDemoAdmin(typeof parsed?.adminId === "string" ? parsed.adminId : null);
    value = admin ? { ...admin, since: typeof parsed?.since === "string" ? parsed.since : "" } : null;
  } catch {
    value = null;
  }
  cached = { raw, value };
  return value;
}

function emit() {
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === ADMIN_SESSION_KEY || e.key === null) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/** Returns false when the browser refused the write — the screen stays put. */
export function adminSignIn(adminId: string): boolean {
  if (!getDemoAdmin(adminId)) return false;
  try {
    window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ adminId, since: new Date().toISOString() }));
  } catch {
    return false;
  }
  emit();
  return read()?.id === adminId;
}

export function adminSignOut(): void {
  try {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    /* Nothing stored, nothing to remove. */
  }
  emit();
}

export function useAdminSession(): (DemoAdmin & { since: string }) | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
