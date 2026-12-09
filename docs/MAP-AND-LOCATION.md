# Map setup and location privacy

The owner explorer, sitter feed and manual picker load the same MapLibre GL JS renderer on demand. The style is configured in `src/components/explore/map-support.ts` and defaults to [OpenFreeMap Positron](https://tiles.openfreemap.org/styles/positron). No API key is needed. Positron keeps its original colors and attribution. The camera is bounded around Algeria with margin for context. List and map use the same filtered results, and the list remains usable if the style or renderer fails.

## Selecting a location

- Choose a wilaya and optionally a commune. New entries use a sourced commune town center where available and otherwise use the wilaya reference. Legacy entries retain their existing administrative labels and wilaya marker. Town centers are approximations.
- GPS is a single request after a tap. Publication offers a preview and rejects device fixes with an accuracy radius over 250 m. A sitter explicitly confirms public visibility after granting device access.
- Select a point with the manual map crosshair and confirm it. Closing the picker preserves the previous selection. GPS or map selection in the explorer is a private search origin for the current visit. It is separate from the published service or request location.

`src/data/algeria/boundary.ts` extracts Algeria from Natural Earth v5.1.2 at 1:10m. Selected publication points must pass polygon containment. This dataset is suitable for country-scale validation and can generalize the coast or borders. Wilaya labels for selected coordinates use the nearest reference town, so they are orientation aids rather than administrative boundary lookups. The small set of sourced commune town centers comes from Natural Earth v5.1.2 Populated Places. Existing wilaya reference points are approximate and validated against the country polygon.

## Public data and enforcement

- Owner selection converts a point to a deterministic cell before saving. Only the mode and cell identifier are stored for GPS or map selections. The projected center is outside the cell and inside Algeria. A conservative geodesic radius contains the cell, is at least 500 m, and is larger in southern Algeria. Locations where a safe public center cannot be derived can use the administrative picker. Administrative values stay at their recorded precision.
- Since ETHALA 1.2 a sitter's public place is administrative only: the wilaya and, if chosen, the commune. A precise point stored by 1.1 is dropped when the record is read and refused when it is written (`sitterPublicArea`, `state/demo/reducer.ts`). GPS capture stays a search input and is never published.
- Markers, public area searches and distance calculations use projected public locations. Filters and sorting cannot distinguish owner points inside the same cell. Approximate target locations yield estimated distances. A 1 km minimum is a privacy measure and cannot guarantee anonymity, especially near borders or alongside identifying information.
- The prototype stores records in this browser and has no server-side access control. Before production, enforce role and consent on the server on every create, edit and read. Validate incoming coordinates and administrative IDs against current geographic sources, generate canonical owner cells before writing, and omit raw owner coordinates from public APIs, search indexes, analytics and logs. If a legitimate private-coordinate feature is introduced, authorize it separately and use restricted storage and retention. Review linkage and repeated-publication risks before launch.

## Provider operations and checks

OpenFreeMap receives network requests for visible map resources. Tile traffic can indicate the viewport, especially when a user centers or zooms the map. The application does not send coordinates as publication records to the provider. Availability and capacity depend on the provider. To migrate, replace the central style URL and verify its resource origins, licensing, attribution and privacy impact.

Routine browser tests intercept the style locally. With the dev server running, `node e2e/openfreemap-smoke.mjs /tmp/ethala-map-smoke` checks live assets and attribution and captures both workspaces. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for a system Chromium and `NIDZ_URL` for a custom dev URL.

If managed Chromium cannot validate the environment proxy CA, use `ETHALA_SMOKE_USE_NODE_PROXY=1 node --use-env-proxy e2e/openfreemap-smoke.mjs` with a Node version that supports `--use-env-proxy`. This smoke-only path relays live OpenFreeMap responses through Node with TLS verification enabled.
