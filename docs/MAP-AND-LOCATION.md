# Map setup and location

Every map in ETHALA — the owner's Explorer and results, the sitter's feed, the place pickers — is the same component (`ExploreMap` → `MapLibreMap`), the same basemap and the same markers. A screen says what to show; it never configures a map.

| Concern | Only place it is decided |
| --- | --- |
| Basemap, attribution, bounds, zoom levels, approach on a selection | `src/components/explore/map-config.ts` |
| Live map instances, kept between screens | `src/components/explore/map-pool.ts` |
| Markers: shape, opening, own place | `src/components/explore/MapPins.tsx`, `pin-layout.ts`, `map.css` |
| Marker ↔ card synchronisation, for both spaces | `src/components/explore/Explorer.tsx` |
| Camera, selected card, filters kept per context | `src/lib/view-memory.ts` |
| What a place is, and how precise | `src/data/location.ts` |
| Reasons a map cannot be drawn | `src/components/explore/map-support.ts` |

## Basemap: OpenStreetMap Standard

Tiles come from `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. No API key is needed. The [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) applies, and ETHALA answers it this way:

| The policy asks for | ETHALA |
| --- | --- |
| A visible « © OpenStreetMap contributors » credit, linked to the copyright page | Always drawn on the map, on every map |
| The exact tile address, no subdomain | `OSM_TILES_URL` |
| A valid `Referer` | Sent by the browser. Never add a `no-referrer` policy: the servers refuse such requests |
| HTTP caching respected | Left to the browser |
| No prefetching, no offline use, no bulk download | The service worker stores no tile; only what is in view is requested |

**Before a public launch.** These servers are run by volunteers, on donations: there is no service guarantee, and access can be withdrawn without notice. The policy asks heavy users to use another provider or their own servers. A prototype and a small beta fit; a growing marketplace does not. Two build-time variables change the source without touching a screen:

```sh
VITE_MAP_TILES_URL="https://tiles.example.com/{z}/{x}/{y}.png"
VITE_MAP_TILES_ATTRIBUTION="© Example"   # added to the OpenStreetMap credit
```

Any provider of OpenStreetMap Standard-style raster tiles works. Check its licence, its attribution and its effect on privacy, and update the sentences that name the provider (`help`, `settings.privacy`, `settings.legal` in the three locale files).

## Persistent maps

A map leaves the page without being destroyed: it is parked, and put back as it was — same tiles, same camera, no loading state. Each context (`owner`, `sitter`, `picker`…) has its own camera. At most three WebGL contexts live at once; the one parked the longest is reused. After a reload, the camera comes back from the view memory of the browser tab.

## Markers and cards

- Both spaces use one pin, yellow (`--food-provided-yellow`, #F2CD70) under one light drop shadow. In the sitter's space it carries the illustration of the species, whatever photo the owner added (the photo stays in the card). In the owner's space it carries the pet-sitter mark.
- Only a tap selects: on a pin or on a card. It does the same thing either way: the camera flies there (`flyTo`: out, across, back in — `focusFlight`, shorter for a place already in view), the pin opens on its name and its area with the Back button's own expansion (190 ms), and the matching card comes to the front of the loop. Scrolling through the cards (wheel, drag, arrows) never moves the map.
- How close the camera comes depends on how precisely the place is known (`FOCUS_ZOOM`): street level (16) for an exact point; a wilaya's or a commune's reference point is never shown at street level.
- Places closer than a pin's width are drawn as one group carrying their number: the « Autre animal » paw in the sitter's space, the pet-sitter mark in the owner's. A tap zooms in until they part (`zoomToSeparate`). Pins on the very same spot, which no zoom parts, spread around it on legs (`spiderOffsets`: an arc above the spot up to five, a circle up to nine, then a spiral); only the drawing moves. A tap on the map or Escape gathers them. There is no floating list.

## Giving a place

One control, three ways, everywhere a place is asked for (`LocationMethods`): the GPS, a point on the map, or the wilaya and the commune.

- The GPS is read once, on an explicit tap, never in the background.
- **The point given is the point.** A GPS or map point is kept exactly as chosen (`preciseLocation`, `shared: "precise"`), confirmed on a screen that says who will see it. The person chooses which point to give. The approximate area (a ~1.4 km cell drawn as a ring) was removed; a stored cell has no confirmed point and is read as the wilaya and commune.
- A point kept in the settings is never carried over as exact to a form other people will read: a request proposes its wilaya (`suggestedPlace`).
- Every place given, on any screen, is kept in Paramètres › Localisation (`rememberPlace`), and marks the person on both maps. « Toute l'Algérie » is a search, not a place, and erases nothing.
- A point given for a search is kept in memory for the visit, and in the settings as given.

**Changed from ETHALA 1.2.** A sitter's public place was administrative only. A sitter can now choose to show an approximate area or an exact point. The wilaya and commune remain available. Points stored by ETHALA 1.1 were never agreed to in this form: they are still read as the administrative area and dropped at the next write.

`src/data/algeria/boundary.ts` extracts Algeria from Natural Earth v5.1.2 at 1:10m; a selected point must fall inside it. It suits country-scale validation and can generalise coasts and borders. The wilaya of a selected point is the nearest reference town, an orientation aid rather than an administrative lookup. The small set of commune town centres comes from Natural Earth v5.1.2 Populated Places.

## Public data and enforcement

- A place is either administrative (wilaya, commune) or the exact point the person confirmed. Markers, area searches and distances read that public place.
- The prototype stores records in this browser and has no server-side access control. Before production: enforce role and consent on the server for every create, edit and read, and keep raw coordinates out of analytics and logs. An exact point must be served only to the people the sitter or owner agreed to.

## What the provider receives

The tile server receives the visitor's IP address, the site's address and the tiles in view, which can indicate where the person is looking. ETHALA sends it no record and no exact point.

## Checks

Browser tests answer tiles locally (`mockMapTiles` in `e2e/lib.mjs`), so they never load the volunteers' servers. With the dev server running, one deliberate live check:

```sh
node e2e/osm-smoke.mjs /tmp/ethala-map-smoke
```

It loads both spaces' maps from the real servers, checks the status of the tiles, the credit and its link, and saves a capture of each. Last run on 22 December 2026: 12 checks out of 12. `ETHALA_SMOKE_USE_NODE_PROXY=1 node --use-env-proxy e2e/osm-smoke.mjs` relays the tiles through Node, with TLS verification on, where Chromium cannot validate a managed proxy's certificate.
