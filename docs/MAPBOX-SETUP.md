# Mapbox — ETHALA development setup

React / Vite / TypeScript. Use Mapbox GL JS for the authorized shared owner/sitter map. Do not create a second app or introduce a new backend.

## Environment
Set `VITE_MAPBOX_ACCESS_TOKEN` to the supplied public `pk.` token in the Claude session environment or in an ignored root `.env.local` file. Never commit the real token, print it in logs, or use a secret `sk.` token on the client. Vite exposes VITE_ variables in the browser bundle: a public token is not a secret. Restart Vite after changing the file. If no token is provided, proceed with non-map work and keep the List view usable.

## Implementation
During the authorized map phase, install `mapbox-gl` using npm and update the package lock. Use the official React/npm example and import the required CSS. Reuse one map component for both roles. Mount only when needed; do not recreate it on every filter or marker change. Keep attribution, handle missing token, WebGL2, network and quota errors, and retain list fallback. Only display approximate public locations; never disclose another user's private coordinates. Browser geolocation is permission-based; handle refusal and manual selection. Do not invent real user positions or claim that demo data is live.

## Trial limits
No billing activation authorized. The no-payment-method trial currently lists 5,000 web map loads/month (a map initialization is a load), plus separate API usage/rate limits. Avoid unnecessary geocoding, remounts and external calls during automated tests. Trial accounts have one public token; custom URL-restricted tokens require standard access. Confirm current limits in the account console before production use; do not upgrade without permission.

## Acceptance checks
Use mocked map/network behavior in routine automated tests; use a small real-browser smoke test to verify the actual token and rendered map in the development environment (both roles, list fallback, selection, filters and geolocation permission states). Do not report real-map success unless observed. Run the project's existing typecheck, lint, locale, unit and relevant e2e checks.

References:
- https://docs.mapbox.com/mapbox-gl-js/guides/get-started/use-with-npm/
- https://docs.mapbox.com/accounts/guides/signup/
- https://docs.mapbox.com/accounts/guides/tokens/
