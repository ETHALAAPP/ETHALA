# ETHALA

ETHALA is a mobile-first pet-care marketplace prototype for Algeria: owners find a pet-sitter for their animal, sitters present how they care for animals and answer requests. French, English and Arabic (RTL).

It runs entirely in the browser. There is no backend: accounts, requests, messages and profiles are stored on the device, and every simulated step says so on screen.

## Run it

```sh
npm i
npm run dev            # http://localhost:8080
```

Explorer, the sitter feed and the location picker share one map: MapLibre GL JS over the OpenStreetMap Standard layer. See [map setup and location](docs/MAP-AND-LOCATION.md).

## Checks

```sh
npm run typecheck      # tsc -b --force (not `tsc --noEmit`, which checks nothing here)
npm run lint
npm run check:locales  # fr/en/ar parity and plural families
npm run test:unit
npm run build
npm run test:e2e       # needs a dev server on :8080
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium` to run browser checks with system Chromium. `NIDZ_URL` overrides the dev server URL.

## Where things are

- `PRODUCT.md` — product truth (who it is for, what it does and does not do).
- `DESIGN.md` — the design system as built.
- `CLAUDE.md` — working rules for agents and contributors.
- `src/data/` — domain model and demo data; `src/state/demo/` — the local store.
- `design/source/` — the supplied brand files (logo and journey illustrations), kept as delivered.

Stack: Vite 5, React 18, TypeScript, Tailwind CSS 3, shadcn/ui (Radix), react-router 6, i18next.
