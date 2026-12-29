# LifeOS refactor notes

## Included in this update
- Updated the main visual system to a restrained graphite/orange Things-inspired style.
- Added the approved flat black/orange LifeOS icon in `assets/lifeos-icon.png` and `public/lifeos-icon.png`.
- Fixed development package discovery paths and prefer native React package pages before sandbox runtime fallback; this addresses the blank development package screen path.
- Renamed built-in package screen components from `*Module.tsx` to `*Page.tsx` and updated package entry points.
- Added application settings persistence (`AppSettingsStore`), theme/font scale/accent settings, and settings export/import in the LifeOS backup.
- Added collapsible sidebar navigation.
- Added drag-and-drop ordering and two built-in dashboard widgets.
- Added a Notion package starter with local page storage, page list, editor, backup and widget.
- Added a reusable empty package template.
- Added a standard placeholder server API contract to the host and packages; server function bodies intentionally remain empty.

## Important scope notes
- The Notion package currently provides the initial page/tree and editor foundation, not feature parity with the full commercial Notion product. Advanced block types, slash-command menu, database views, relations, formulas, comments, history and collaboration still require implementation.
- Server API methods are placeholders only; no Go endpoints or synchronization logic are implemented.
- A production build could not be verified in this environment because dependency installation did not complete. Run `npm ci` then `npm run build` from the project root.
- `web/` is retained as it existed in the supplied archive; the updated canonical project files are at the archive root.

## Follow-up fixes
- Sidebar theme selector removed; theme remains available from application settings.
- Sidebar collapse keeps navigation icons at a fixed width and reduces the profile control to its avatar.
- Font scale is applied through the shared `--font-scale` token across application and package styles, including sandbox runtime styles.
- Manifest validation now accepts the standardized `server` capability section. Previously this section caused otherwise valid packages to be rejected during discovery.
- Development React entries are preferred over runtime sandbox entries when opening folder-based packages.

## 2026-12-25 — Core/Data/Dashboard stabilization

- Added `src/core/data` with declarative package data schemas and centralized export/import/reset for package-owned localStorage stores.
- Added `data/schema.json` to built-in packages. ZIP archives can carry the schema in `source/data/schema.json`; older installed ZIP packages without a schema retain a namespaced-storage compatibility path.
- Split backup operations into separate Export, Import and Reset modules under `src/core/backup`.
- Fixed Notion data backup shape and moved Notion page persistence to its declared localStorage store so app UI, runtime widget and Core backup operate on the same records.
- Fixed Dashboard catalog discovery: declared widgets no longer disappear merely because a package omitted the `dashboard.widgets` permission; installed widget metadata accepts both `title` and legacy `name`.
- Added a built-in Tasks package with a task list, task-count widget and data schema.
- Added initial shared Core UI/style primitives and widget registry/manager scaffolding. Package-specific CSS is retained for unique legacy layouts while shared tokens/components are centralized; full UI migration remains incremental.
- Fixed extension build script workspace path and made it bundle each package's `backup.ts` into ZIP capability code. ZIP runtime files containing unresolved bare React imports now receive a clear build instruction instead of failing inside the sandbox.
- Go backend and PostgreSQL sources were not changed.
