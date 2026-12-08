/* ---------------------------------------------------------------------------
   DEMO ADMINISTRATORS (ETHALA 1.2) — fictional identities, no credentials.

   The admin demo opens a SEPARATE local session as one of these people. There
   is no password, no authentication and no security here, and the sign-in
   screen says so: anyone with this browser can open it, exactly like every
   other screen of the prototype. Ordinary user flows never grant it — no
   capability, workspace or account field leads to an admin role.

   The future server gives each real administrator an individual account with
   multi-factor authentication and server-side authorisation (see
   docs/ETHALA-1.2-BACKEND-HANDOFF.md).
   ------------------------------------------------------------------------ */

export type DemoAdmin = { id: string; name: string };

export const DEMO_ADMINS: readonly DemoAdmin[] = [
  { id: "admin-nadia", name: "Nadia K." },
  { id: "admin-samir", name: "Samir O." },
];

export function getDemoAdmin(id: string | null | undefined): DemoAdmin | null {
  return DEMO_ADMINS.find((admin) => admin.id === id) ?? null;
}
