# ZIP package and theme fixes — 2026-12-25

- ZIP package pages now render in a full-workspace iframe surface rather than the compact widget/card frame.
- Package navigation uses stable package IDs, so labels such as "Спорт" do not control route lookup.
- Sport ZIP runtime now supports the full package page as well as its dashboard widgets.
- Sport manifest now requests the `storage` permission required by its sandboxed localStorage bridge.
- Removed copied application-wide CSS from Timer and Sport stylesheets. They now contain package-specific styles only and inherit LifeOS theme tokens.
- Added a build-time guard that rejects global host selectors in package CSS (`html`, `body`, `:root`, `.app`, `.sidebar`, `.workspace`, etc.).
- Refreshed `dist/extensions/sport.zip` and `dist/extensions/timer.zip`.

Go backend and PostgreSQL were not modified.
