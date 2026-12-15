# preflight-01 — browser render check (Phase 01)

Not a design concept. A single static page proving that this session can render real ETHALA art in Chromium, capture desktop/mobile screenshots, record video and a Playwright trace, and honour `prefers-reduced-motion`.

- Open: `index.html` directly in a browser (it loads `docs/design-studio/prototypes/shared/legacy-welcome/welcome-landscape-1280.webp` by relative path; no network, no dependency).
- Captures (Chromium 158 headless, DPR 1): `captures/static-desktop-1440.png`, `captures/static-mobile-390.png`, `captures/motion-desktop-1440.webm`, `captures/trace-desktop.zip`.
- Validation: image decoded at 1280 px natural width; reduced-motion context resolves the animation to `fade`. The recording proves capture, not frame pacing.
- Provenance: existing supplied artwork only; no generated image.
