/* ---------------------------------------------------------------------------
   SIGN-IN PROVIDERS — the boundary, and nothing behind it.

   Audit 1.2 asks for a gateway offering Google, Microsoft and phone. It also
   forbids, in the same breath, faking any of them: no silently-created "Google
   verified account", no invented external token, no claim that a provider
   authenticated anybody, and no SMS that was never sent (§14, §91, §92).

   Those two requirements are only compatible one way. This module declares the
   providers ETHALA intends to support and states, per provider, that the
   integration is NOT configured. The gateway renders them from this list, so
   there is exactly one place where a provider could ever be marked available —
   and marking one available without wiring it is then a visible, deliberate
   lie rather than an accident of drift.

   WHAT DOES NOT EXIST HERE, AND MUST NOT BE ADDED WITHOUT THE REAL THING:
     - OAuth clients, redirect handling, PKCE, tokens, refresh, sessions
     - an OTP sender, an OTP store, or a code anyone could verify
     - any notion of a user proven to be who they say they are

   The one thing that does work is the local demo identity: a name typed into
   this browser. It is not authentication and no screen may present it as any.
   ------------------------------------------------------------------------ */

/* Google is the only way to open an account. Apple and the phone-number
   journey (Nidz 1.7 §3) were removed, as was Microsoft (Audit 1.2). */
export type AuthProviderId = "google";

/**
 * Why a provider cannot be used.
 *
 * A string rather than a boolean so the interface can say something true and
 * specific instead of "unavailable", which reads as a temporary outage.
 */
export type AuthUnavailableReason = "notConfigured";

export type AuthProviderDescriptor = {
  id: AuthProviderId;
  /** i18n key for the button label, e.g. "Continue with Google". */
  labelKey: string;
  /**
   * Availability is a constant, not a runtime check, and that is the point:
   * there is no configuration that could make it true, because there is no
   * integration to configure. When one is built, this becomes a real check
   * against real configuration — and the gateway needs no change.
   */
  available: false;
  reason: AuthUnavailableReason;
};

export const AUTH_PROVIDERS: readonly AuthProviderDescriptor[] = [
  { id: "google", labelKey: "register.method.google", available: false, reason: "notConfigured" },
];

/**
 * The one way of opening an account is shown as the JOURNEY it will be — the
 * screens, in order — with a prototype notice at full weight wherever the
 * real thing would contact a provider. Nothing is skipped silently and
 * nothing is claimed: the name Google would return is typed by the person
 * (« Google n'a pas été contacté »), then the phone and the code step, which
 * says no SMS was sent and accepts any six digits; the number is recorded as
 * NOT verified.
 *
 * `available` stays `false`: that is the fact the screens read.
 */
export const REGISTER_STEPS: Record<AuthProviderId, readonly RegisterStep[]> = {
  google: ["name", "phone", "code", "photo"],
};

export type RegisterStep = "name" | "phone" | "code" | "photo";
export const REGISTER_STEP_IDS: readonly RegisterStep[] = ["name", "phone", "code", "photo"];

export function isProviderId(value: unknown): value is AuthProviderId {
  return value === "google";
}
