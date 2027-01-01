# Changelog

All notable changes to TimeTrack are documented here.

## [Unreleased]

## [1.5.5] - 2027-01-01

### Security
- Updated Electron from 45.8.2 to 45.8.3.
- Patched packages used to build and package the app: `minimatch` 11.0.31, `tar` 8.2.3 and `js-yaml` 4.3.3.
- The npm audit reports no known vulnerabilities.

### Validation
- The upgrade test now starts from 1.5.4.

## [1.5.4] - 2026-12-27

### Security
- Fixed: a website open in a browser on the same computer could send commands to TimeTrack while it was running, including creating or replacing `.db` files and adding data. The local server now refuses requests addressed to another host name or sent by another site or local app, and accepts only JSON.
- Opening, saving and exporting database files no longer goes through the local web server. The desktop window calls those functions directly, with the file you chose in the Windows dialog.

### Fixed
- If a file cannot be opened, TimeTrack shows an error and keeps using the previous file. Before, it could list the new file as open when it was not.
- Unknown API addresses return an error instead of the home page.

### Validation
- Added `scripts/test-desktop.cjs`, which runs the real desktop app and tests the File menu, organization export and requests from another website.
- Windows builds now run both test suites and test an upgrade from 1.5.3.

### CI
- Test installers built by GitHub are uploaded only on manual runs, kept for 1 day at most, and deleted when a newer one replaces them or a release is published. Release downloads are unchanged.

## [1.5.3] - 2026-12-27

### Security
- Updated Electron from 43.x to 45.8.2. Support for Electron 43 is scheduled to end on January 4, 2027.
- Patched Electron Builder's packaging dependencies: `minimatch` 11.0.13, `tar` 8.1.8, `cross-spawn` 7.1.2 and `semver` 7.8.6.
- Updated the bundled app's Vite, `es-toolkit` 1.53.1 and `postcss-selector-parser` 6.1.6.
- Updated the pinned setup-node and release-publishing GitHub Actions.

## [1.5.2] - 2026-11-29

### Changed
- Updated `@hookform/resolvers` to 7.0.10, `lucide-react` to 1.84.0, `recharts` to 3.11.3, and PDFKit to 0.21.0.
- Changed the nested app install step to reproducible `npm ci`, pinned GitHub Actions to verified release commit SHAs, and added a Windows API smoke test for PDF output.
- Keep PDFKit and its production dependency closure in `app/dist/node_modules` rather than inlining it into the CommonJS server bundle, preserving module-relative font and Unicode data on Windows.
- Hardened the installer repair smoke test to wait for app shutdown and retry executable removal before reinstalling.

### Validation
- Both package roots report zero npm audit vulnerabilities. Windows PDF generation, build, installer, icon, install/launch/repair, and uninstall checks run on the pull request.

## [1.5.1] - 2026-11-29

### Security
- Added Electron Builder's `minimatch` 11.0.1 override and a `postcss-selector-parser` 6.1.5 override in the nested app; preserved the existing `keyv` and `cacheable-request` pins.
- Updated the release workflow to Node.js 22 to match the Electron toolchain's declared runtime.

### Changed
- Refreshed the outdated nested-app UI/data dependencies with in-range patch and minor updates. Kept `pdfkit` at 0.19.1 because the previously observed 0.20.x runtime crash had not been resolved at that time.
- Make the Windows release fail rather than publish if the custom icon cannot be embedded in the packaged executable.

### Documentation
- Updated the README release version and installer filename.

### Validation
- Both package roots report zero audit vulnerabilities. The nested app's TypeScript check and production build pass; no automated test script is defined.

## [1.5.0] - 2026-11-26

### Added
- Search page (new Search item in the sidebar) that searches time entries (description, date, organization, department and project), organizations, departments, projects and recurring tasks. Every word you type must match, case is ignored, and results can be limited by organization and From/To dates. Pencil on an entry opens it in the Log Time edit form.
- Quick-search bar at the top of every screen; press Enter to open the Search page with your term.
- `GET /api/search?q=&organizationId=&start=&end=` endpoint (read-only; parameters validated).

### Changed
- All organization, department and project lists and dropdowns are now alphabetical (case-insensitive): Admin department form, Log Time organization, department and project choices, History and Export Report organization pickers, and the Admin lists. Sorting is applied in the database queries and again in each dropdown. Months and years keep their natural order.

### Compatibility
- No database migration. Existing data files open unchanged.

### Validation
- TypeScript check and production build passed.
- `test_suite.py` now includes a Search and Alphabetical Order section (alphabetical organizations, departments and projects; search by description, project, organization and date; organization and date filters; empty query; input validation; SQL injection and script probes). All 206 checks passed (134 functionality, 72 security).
- Browser check: the quick-search bar opens the Search page with the correct result, and the organization dropdown lists names A to Z.
- The Windows installer `TimeTrack.Setup.1.5.0.exe` was built by the release workflow (SHA-256 31ff6a70...1c23e) and is unsigned because no signing certificate is configured. Install, upgrade, repair and uninstall checks and a native Windows launch were not run for this release.

## [1.4.5] - 2026-11-24

### Fixed
- Log Time: the organization dropdown now lists organization names alphabetically, with the “Select organization…” placeholder still at the top.

### Compatibility
- Saved organization selections and History filtering are unchanged. No database migration is needed.

### Validation
- TypeScript check, production build, all 185 API checks, and all 13 browser checks passed.
- The installer passed fresh installation, upgrade from 1.4.4, reinstall to restore a missing file, and uninstall checks under Wine. Existing data was preserved. Native Windows desktop launch was not verified.

## [1.4.4] - 2026-11-03

### Fixed
- Sidebar: the navigation panel had no background, so its light-gray text was unreadable against the light page. The sidebar color setting pointed to a variable that was never defined; it now uses the dark navy sidebar color in both light and dark mode.

## [1.4.3] - 2026-11-02

### Security
- Electron 43.4.0 -> 43.8.6 (patch release on the same major; fixes advisories against 43.4.0) and electron-builder 26.15.3 -> 26.18.0.
- Root package: transitive fixes for @xmldom/xmldom, brace-expansion, fast-uri, js-yaml and undici via `npm audit fix`. `keyv` 4.5.4 and `cacheable-request` 7.0.4 overrides verified intact.
- Inner `app/` package audited for the first time: now at 0 high and 0 critical findings.

### Changed
- `app/` dependencies refreshed: React / React DOM 19.3.1, Express 5.3.0, framer-motion 14.9.0, @tanstack/react-query 5.105.3, react-hook-form 7.91.0, @hookform/resolvers 7.0.1, react-day-picker 10.0.2, react-resizable-panels 4.16.1, lucide-react 1.66.0, sql.js 1.15.2, tailwindcss and @tailwindcss/vite 4.3.4, vite 8.3.5, @vitejs/plugin-react 6.2.1, tsx 4.23.15, all Radix UI packages, and related type packages.
- Verified: TypeScript check clean, production build succeeds, server test suite 185/185 (120 functional, 65 security), and the app renders on every page without script errors.

### Notes
- pdfkit stays at 0.19.1. Version 0.20.x loads its font and color-profile data through an ESM-only URL form that crashes the bundled CommonJS server at startup.
- Remaining findings: 15 moderate in the root package (a minimatch denial-of-service advisory inside electron-builder's build-time toolchain) and 2 moderate in `app/` (`@tailwindcss/typography` build plugin). None ship in the installed app, and npm's only suggested "fixes" are downgrades.

## [1.4.2] - 2026-11-02

### Added
- History Organization dropdown with alphabetically sorted organizations and an All organizations default. Use it alone or together with either or both date bounds.
- Apply resets pagination to page one. Clear resets the organization and dates. The empty-state message now covers all filter combinations.
- Optional validated `organizationId` on `GET /api/time-entries`. Paginated queries filter in parameterized SQL before counting and paging; legacy array responses retain their shape.
- API regression tests for organization-only and combined filters, pagination, totals, empty results, clearing, and malformed/injection inputs. A Playwright UI regression script is available at `scripts/test-history-ui.cjs` (requires Playwright and a running server with an isolated disposable database).

### Compatibility
- No database migration or changes to the edit flow, delete confirmation, installer identity, or data-retention settings.

### Security
- Updated compatible locked dependencies: body-parser 2.4.0, content-type 2.1.0 (body-parser dependency), proxy-addr 2.0.8, qs 6.17.1, and zod 4.6.7.
- Production dependency audit reports zero known vulnerabilities after these updates. Existing root supply-chain protection overrides remain unchanged.

### Validation
- TypeScript check and production build pass.
- API regression suite: 185/185 passed (120 functionality and 65 security).
- Browser regression suite: 12/12 passed, including independent/combined filters, Apply/Clear, filtered pagination, no-match results, 800x600 layout, edit navigation, delete cancellation, and no uncaught browser errors.
- Native Windows installation, upgrade, repair, and uninstall execution were not tested in the Linux build environment.

---

## [1.4.1] — 2026-10-15

### Fixed
- **Log Time date default now follows the entry you just logged.** In 1.4.0, after saving a new entry the form reset to the date of the *previous* entry rather than the one just saved (the reset ran before the entry list refreshed), and the default used the latest calendar date across all entries rather than the most recently logged entry — so back-dating an entry never became the new default. The form now carries forward the date of the entry just saved, and on load it uses the date of the most recently logged entry (falling back to today when there are none). Editing an existing entry still shows that entry's own date.

### Validation
- Browser reproduction (Playwright): with entries on Oct 1 and Oct 5, logging Oct 8 then Sep 20 now leaves the form on Oct 8 then Sep 20, and Sep 20 persists after reload (previously Oct 5, Oct 8, Oct 8).
- `tsc` clean; `npm run build` passes; full test suite 163/163 (109 functionality + 54 security).

---

## [1.4.0] — 2026-08-16

### Added
- **About TimeTrack dialog** — a new Help ▸ About TimeTrack menu item opens a native dialog showing the app name, current version (read from `app.getVersion()`, never hard-coded), a short description, and the bundled Electron / Chromium / Node runtime versions.

### Changed
- **Log Time now defaults the date to your most recent entry's date** — when adding a new entry, the date field is seeded from the latest existing entry (even if that date isn't today) instead of always defaulting to today, so logging several entries for a past day no longer requires re-picking the date each time. Falls back to today when there are no entries, never overrides a date you've already changed, and does not affect editing an existing entry.

### Fixed
- **Report Project Breakdown row overlap** — when a project's department subtitle wrapped onto multiple lines, the next project's title was drawn on top of it. Rows now measure their wrapped label height and expand dynamically so titles and subtitles never collide. The Department Breakdown (wrapping titles) is handled by the same measurement logic.

### Validation
- `npm run check` (tsc) is clean and `npm run build` passes from `app/`.
- Full test suite: 163/163 passed (109 functionality + 54 security).
- Report fix verified visually by generating a report with multi-line wrapped department subtitles.

---

## [1.3.4] — 2026-08-13

### Changed
- **Full dependency modernization** — upgraded the desktop shell to Electron 43.4.0 and electron-builder 26.15.3; upgraded the bundled REST/Express app to current stable direct dependencies, including React 19, Vite 8, Tailwind CSS 4, TypeScript 7, Zod 4, Express 5.2, sql.js 1.14, current Radix UI primitives, and current React ecosystem libraries.
- Updated the Tailwind/Vite integration and migrated component/form compatibility code for the corresponding API and type changes.
- The documented development prerequisite is now Node.js 22.12 or later, which satisfies the current Electron and Vite toolchain engines.

### Security
- Retained the root lockfile overrides `keyv@4.5.4` and `cacheable-request@7.0.4`.

### Validation
- `npm run check` and `npm run build` pass from `app/`.

---

## [1.3.3] — 2026-06-06

### Fixed
- Export Report dialog is now scrollable on small screens; the content area scrolls while the header and action buttons (Cancel / Open PDF) stay pinned, so the buttons no longer disappear off the bottom of the screen.


---

## [1.3.2] — 2026-06-06

### Added
- **Confirm before deleting a time entry (and recurring task) to prevent accidental data loss.** Deleting a time entry from the **History** page or the **Log Time** recent-entries list, and deleting a **recurring task**, now open a confirmation dialog instead of deleting immediately on the first click. The dialog warns the deletion is permanent; a destructive **Delete permanently** button confirms and **Cancel** aborts. This reuses the existing shadcn `AlertDialog` pattern already used on the Database page, for visual/UX consistency.
  - Purely a client-side UX change — the `DELETE /api/time-entries/:id` and `DELETE /api/recurring/:id` endpoints are unchanged. A targeted delete still removes only the requested id, re-deleting a missing id is an idempotent `404`, and non-integer ids are rejected (verified by new regression tests).
  - Manual verification: clicking a trash button opens the dialog and does **not** delete until **Delete permanently** is clicked; **Cancel** closes the dialog with the entry intact; only one dialog is open at a time.

---

## [1.3.1] — 2026-06-05

### Added
- **PDF reports for any custom date range** — the Export Report dialog now offers a **Monthly** / **Custom range** toggle. In custom-range mode you pick an explicit start and end date, so reports are no longer limited to a calendar month (1st → end of month). Any inclusive range works, including ranges that span multiple months or a full quarter/year.
  - Custom reports render the date range in the header (e.g. `Time Report · January 5, 2026 – February 12, 2026`) and use a `TimeTrack-<org>-<start>_to_<end>.pdf` filename. Monthly reports are unchanged.
  - API: `POST /api/report/monthly` (and the new alias `POST /api/report`) accepts either `{ orgId, year, month, fields, timeFormat }` (monthly, backward-compatible) **or** `{ orgId, start, end, fields, timeFormat }` (custom range, ISO `YYYY-MM-DD`). When `start`/`end` are present they take precedence.
  - Security/validation: `start`/`end` must be strict, real `YYYY-MM-DD` dates with `start <= end` (else `400`); the storage query remains fully parameterized, so injection probes in the date fields are rejected at validation and never reach SQL.
- 157/157 tests passing.

---

## [1.3.0] — 2026-06-03

### Added
- **Edit any time entry from a new History page** — a dedicated History page lets you browse and manage every recorded entry, not just the most recent ones.
  - Date-range filter (start/end) plus pagination and a running total-count display, so large datasets stay navigable.
  - **Edit** and **Delete** actions on *every* entry, not only the recent ones surfaced on the main view.
  - Editing reuses the existing inline edit form via a `/?edit=<id>` deep link, giving a single, consistent editing experience.
  - New paginated API: `GET /api/time-entries?page=&pageSize=[&start=&end=]`. Responses remain backward-compatible plain arrays, so existing callers continue to work unchanged.
  - Security hardening: parameterized SQL (no string interpolation), bounded pagination limits, and re-validation of incoming data against the schema.
- 138/138 tests passing.

---

## [1.2.2] — 2026-05-09

### Fixed
- **Windows shortcut activation collision with Expense Track** — TimeTrack would steal a fresh launch of Expense Track and bring its own window to the foreground instead. Root cause: TimeTrack called `app.requestSingleInstanceLock()` without first setting an explicit `AppUserModelID`, so Windows could not reliably distinguish TimeTrack from another Electron app at activation time and routed the second launch into TimeTrack's running instance.

### Changed
- `main.js` now calls `app.setAppUserModelId('com.timetrack.app')` on Windows before `requestSingleInstanceLock()`. This scopes the instance lock to TimeTrack only and ensures Windows treats TimeTrack as a distinct application for taskbar grouping, jump-list, and shortcut routing.
- The matching change has shipped in Expense Track 1.0.3 (`com.expensetrack.app`). Both apps must be on these versions or later for the fix to be complete.

---
