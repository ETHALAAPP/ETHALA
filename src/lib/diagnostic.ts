/* ---------------------------------------------------------------------------
   MEASURING THE FLUIDITY OF THIS DEVICE — off unless asked for.

   Nobody can plug a tool into somebody's iPhone from here, so the app can
   measure itself: `?diagnostic=1` on any address, or the test tools of
   Paramètres. It lasts as long as the tab. Off, this file is all there is of
   it — one look at the address — and its code is never fetched.
   ------------------------------------------------------------------------ */
const KEY = "ethala.diagnostic";

const kept = (): boolean => {
  try { return sessionStorage.getItem(KEY) !== null; } catch { return false; }
};

export async function startDiagnostic(): Promise<void> {
  try { sessionStorage.setItem(KEY, "1"); } catch { /* For this screen only, then. */ }
  (await import("@/diagnostic/Diagnostic")).mount();
}

export function forgetDiagnostic(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* Nothing was kept. */ }
}

/** Called once, as the app starts. */
export function diagnosticIfAsked(): void {
  const asked = /[?&]diagnostic=([01])/.exec(window.location.search)?.[1];
  if (asked === "0") return forgetDiagnostic();
  if (asked === "1" || kept()) void startDiagnostic();
}
