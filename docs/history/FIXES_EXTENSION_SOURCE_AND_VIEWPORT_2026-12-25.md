# Extension source switching and viewport contract — 2026-12-25

- Added persistent per-package source preference (`development` or `zip`).
- When both package copies are available, the Extensions settings card exposes a button to switch to the other source. The button label reflects the currently selected source.
- Installing a ZIP selects the ZIP runtime. Switching source does not remove either copy.
- Removing the currently selected source falls back to the remaining copy when available.
- Added separate development/ZIP version tracking for correct version display after switching.
- Extension pages now occupy the complete LifeOS workspace. The app owns the page host dimensions and uses `ResizeObserver` to send width/height to the sandbox.
- ZIP runtime receives `viewport` in `__lifeosMount` options and a `lifeos:viewport-changed` event when the host size changes. CSS variables `--lifeos-page-width` and `--lifeos-page-height` are also exposed inside the sandbox.
- The Go backend and PostgreSQL are unchanged.

Validation: changed TypeScript/TSX files pass TypeScript transpilation syntax checks. Full `tsc --noEmit` / Vite build could not be completed because project dependencies are not installed in this working copy (`react`, `fflate`, etc. are unavailable).
