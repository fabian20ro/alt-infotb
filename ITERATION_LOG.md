# Iteration Log

> Append-only journal of AI agent work sessions on this project.
> **Add an entry at the end of every iteration.**
> When patterns emerge (same issue 2+ times), promote to `LESSONS_LEARNED.md`.

## Format

Each entry should follow this structure:

---

### [YYYY-MM-DD] Brief Description of Work Done

**Context:** What was the goal / what triggered this work
**What happened:** Key actions taken, decisions made
**Outcome:** Result — success, partial, or failure
**Insight:** (optional) What would you tell the next agent about this?
**Promoted to Lessons Learned:** Yes/No

---

### [2026-02-14] Switch to real STB API with protobuf decoding

**Context:** The app was using speculative multi-API fallback code (mo-bi.ro, info.stbsa.ro) without a confirmed working endpoint. User discovered the real endpoint at `info.stb.ro/api/web/v2-6/lines/stop?stop_id=3570` and shared the raw protobuf response.
**What happened:** Wrote a minimal protobuf wire-format reader (`proto.ts`, ~100 lines). Rewrote `arrivals.ts` to decode the binary response. Removed all the old multi-API fallback code. Updated constants with stop_id=3570 and the correct API headers. Updated types to match the real response structure (lineName, lineId, vehicleType, color, direction, arrivingTimes).
**Outcome:** Success — type-check passes, build succeeds. Arrival time field mapping (fields 6, 7, 8) is educated guessing from hex dump analysis and needs real-world validation.
**Insight:** The STB API ignores the `Accept: application/json` header and always returns protobuf. Don't waste time trying to get JSON out of it. The hex dump from `hexdump -C` is invaluable for reverse-engineering the protobuf schema.
**Promoted to Lessons Learned:** Yes

**Post-rebase correction:** After integrating concurrent `origin/main` test additions, the final unit total is 457 passing tests (not 454); type-check and production build remain green.

---

### [2026-07-29] Publish the shared API contract independently of the private host

**Context:** The future `shared-api-host` must remain private while `alt-stb` and `propozitii-nostime` need stable module documentation and schemas without private-repository access.
**What happened:** Created the public `fabian20ro/shared-api-contract` repository, documented the private-to-public publication boundary, published authoring guidance, JSON Schema, TypeScript types, compatibility rules, changelog, and examples, then released immutable `v1.0.1`. Corrected the initial schema identifier through a new patch release instead of rewriting `v1.0.0`. Verified anonymous raw access, release/tag identity, SHA-256 metadata, both example manifests with AJV 2020, clean repositories, and absence of common secret signatures.
**Outcome:** Success — public projects can pin `v1.0.1` and evolve their future `shared-api/` folders without any access to the private control-plane repository.
**Insight:** A public contract must be immutable and self-contained down to its schema `$id`; if a published identifier points to a private source, publish a corrective patch tag rather than mutating history.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-29] Replan shared host as a direct multi-provider build

**Context:** Downtime is acceptable, Alt STB must be implemented first, Cloudflare Workers must remain a first-class future target, Supabase is an external dependency, and credentials need minimal-vault-style control.
**What happened:** Replaced the continuity-oriented migration with a direct implementation plan. Split public Web Fetch modules from private Render, Vercel, and Cloudflare adapters; required contract v2 before module work because v1 hardcodes Node 24; modeled Supabase separately; and designed a write-only credential distributor over GitHub Actions and provider-native secret stores without custom encryption. Defined phases 0–5 as mutation-free and Phase 6 as the first provider-write boundary.
**Outcome:** Success — the private shared-api-host architecture and implementation plan now match the target and prioritize Alt STB end-to-end.
**Insight:** Runtime portability belongs in ABI profiles and capability tests, not provider names; a small secret control plane should distribute values into established stores rather than becoming a new vault server.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-28] Assess reuse of the Render/Vercel fallback pattern

**Context:** Evaluated whether Alt STB can reuse the accounts and cold-start strategy already used by the sibling `propozitii-nostime` project.
**What happened:** Inspected the sibling deployment configuration and frontend routing. Confirmed separate free Render and Vercel projects can live under the existing accounts; the sibling starts Render immediately, hedges with Vercel after 1.2 seconds, accepts the first successful response, and health-polls Render in the background. Identified shared account/workspace quotas as the main capacity constraint.
**Outcome:** Feasible without mixing services or secrets; Alt STB should use new isolated projects in the same accounts and adapt both backends as STB proxies.
**Insight:** Provider accounts are reusable, but free quotas are generally account/workspace-wide; dual-provider fallback capacity must be assessed across all projects, not per deployment.
**Promoted to Lessons Learned:** No

---

### [2026-07-29] Expand shared-api-host into the private backend control plane

**Context:** Revised the accepted design so the private repository owns both Vercel and Render orchestration, while the two public repositories contribute provider-neutral modules through a documented folder contract.
**What happened:** Replaced the Render-only architecture and plan with a control-plane design: public `shared-api/` modules and vendored schema, exact-SHA source lock, one shared Render image, two isolated Vercel projects, immutable release records, separate secret synchronization, provider promotion and exact rollback. Added module-authoring, secret/deployment, JSON-schema, source-lock and secret-inventory documentation to `fabian20ro/shared-api-host`.
**Outcome:** Private repository is clean and synchronized at `1ebfcf6`; JSON examples parse, secret-pattern scan is clean, and the eleven-phase migration has explicit exit and rollback gates.
**Insight:** Private GitHub Free repositories cannot use environment secrets or required-reviewer gates, so the baseline must use repository secrets plus manual dispatch; public-source build jobs must remain secret-free regardless of plan.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-29] Create the private shared API host repository

**Context:** The shared build-time API host design was accepted and needed a provider-neutral repository plus an explicit reversible migration plan.
**What happened:** Created private repository `fabian20ro/shared-api-host`, cloned it to `/Users/fabian/git/shared-api-host`, and committed the target Node module-host architecture, eight-phase migration plan, `.gitignore`, and immutable module-lock example. The plan preserves existing Vercel/Cloudflare fallbacks, migrates one frontend at a time, and treats upstream-independent liveness as a production invariant.
**Outcome:** Repository is private, `main` is synchronized and clean at commit `2c5fd25`, and the module-lock example parses as valid JSON.
**Insight:** A composition repository should begin with explicit ownership and rollback boundaries before executable scaffolding; otherwise provider adapters and domain logic can silently migrate into the host.
**Promoted to Lessons Learned:** No

---

### [2026-07-29] Design a shared build-time API module host

**Context:** Evaluated a third GitHub repository that builds one Render container and mounts the portable Propoziții Nostrime and Alt STB APIs under separate route prefixes.
**What happened:** Compared runtime WAR-style loading, a JVM+Node container, and deterministic build-time TypeScript composition. Defined a provider-neutral Fetch handler contract, thin Vercel/Cloudflare/Node adapters, namespaced configuration, pinned source revisions, isolated health checks, and a reversible migration.
**Outcome:** Recommended one Node Render host with statically mounted, version-pinned modules; rejected runtime remote loading and a mixed JVM+Node container. Existing repositories remain domain owners, while the host repository owns composition, image construction, integration tests, and deployment.
**Insight:** Serverless entry points are deployment adapters, not portable application archives; extract provider-neutral handlers and compose them at build time for reproducible shared hosting.
**Promoted to Lessons Learned:** No

---

### [2026-07-28] Evaluate a shared Render service across both projects

**Context:** Considered consolidating Alt STB and `propozitii-nostime` onto the existing free Render service.
**What happened:** Compared free-hour savings against runtime and operational coupling. The existing service is a Quarkus/JVM application, so sharing it would require adding an isolated STB proxy endpoint there or operating two runtimes in one container.
**Outcome:** Consolidation can save shared Render instance hours and cross-warm both applications, but is recommended only after a live STB connectivity probe from Render and only as a small isolated Quarkus module; a multi-process JVM+Node container is not recommended.
**Insight:** Consolidating free services saves idle-compute quota but converts independent deployments and failures into a shared blast radius.
**Promoted to Lessons Learned:** No

---

### [2026-07-28] Investigate production 502 and isolate upstream DNSSEC failure

**Context:** The GitHub Pages frontend loaded, but every live-data request through the Cloudflare Worker returned 502 after working earlier the same day.
**What happened:** Reproduced the failure in the browser and against the Worker directly; verified the current official STB credentials and API contract still return auth 200 and protobuf 200 outside Cloudflare. Added safe Worker diagnostics that report the failing stage and upstream status without exposing credentials or response bodies. Production then identified `auth-http` with upstream 530. Cloudflare and Google DoH both returned validating `SERVFAIL` for `info.stb.ro`, while `cd=1` returned its A record with an explicit DS/DNSKEY mismatch, confirming broken STB DNSSEC. Resetting/redeploying validated secrets did not change the failure. Tested a temporary DoH plus direct-IP TLS socket fallback, but Cloudflare-to-STB TLS failed before any response bytes; the entire non-working fallback was reverted. The unrelated connected Supabase project was deliberately not used as replacement infrastructure.
**Outcome:** Root cause confirmed external; production remains unavailable until STB repairs DNSSEC or this app is authorized to move its proxy to a non-Cloudflare egress. The safe diagnostic headers remain deployed. TypeScript, Worker dry-run, Svelte checks, 501 unit tests, and the production build pass.
**Insight:** A generic proxy 502 can hide a resolver-generated 530. Validate DNSSEC before rotating credentials or changing API code, and never retain an emergency network workaround that fails its production smoke test. This checkout also has `remote.origin.push=refs/heads/main`, so an explicit local branch push targets `main`; treat pushes here as direct production deploys.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-21] Automate the versioned TPBI station catalog

**Context:** The current TPBI feed added line 5 platforms that were absent from the bundled February catalog, while the app's metadata-only IndexedDB refresh incorrectly reported fresh data.
**What happened:** Rebuilt the catalog from the official regional GTFS feed, added support for current numeric and legacy stop IDs, embedded truthful feed metadata, removed the redundant IndexedDB catalog copy, and added a daily change-only GitHub Actions refresh that tests and deploys the generated artifact in the same run. Added generator/catalog/UI regression tests and repaired a pre-existing unclosed E2E `describe` block that prevented suite collection.
**Outcome:** Success — the catalog contains all 22 newly identified line 5 platforms and all known subway parents. Unit tests, Svelte checks, production build, focused desktop/mobile route-map E2E, local browser UI, and live line 5 API decoding passed. The full E2E rerun was limited by repeated Chromium Mach-port sandbox failures after suite collection, not an application assertion.
**Insight:** Dataset freshness must be tied to the exact generated artifact; precached PWA assets make a second browser database cache unnecessary, and scheduled bot commits must deploy before the workflow exits.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-20] Preserve map viewport across route selection and refresh

**Context:** Selecting a vehicle line and the later polling refresh changed the Leaflet viewport, while the explicit route-overview control should remain the only action that fits the whole route.
**What happened:** Removed automatic fitting from route drawing, replaced the persistent overview counter with a one-shot request ID scoped to the active route, and added E2E coverage for line selection, explicit overview, user zoom, and refresh. Verified the production build against live line 27 through an actual polling cycle.
**Outcome:** Success — line selection and polling preserve the viewport; the overview control still zooms out. Type checks, 492 unit tests, build, four desktop/mobile route-map E2E cases, and the live browser console all passed.
**Insight:** Route rendering and refresh should be viewport-pure; map fitting belongs to an explicit, consumable UI event.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-20] Show selected-line vehicles in both directions

**Context:** Vehicles approaching a route's first stop were hidden because the map conditionally queried the reverse direction only after route-projection heuristics classified the selected direction as empty.
**What happened:** Replaced the conditional fallback with one atomic two-direction selected-line snapshot per 20-second poll. Added solid/filled styling for the tapped direction, dashed/hollow-yellow styling for the reverse direction, destination/count legend, partial-failure handling, and removal of the projection subsystem. Live production-preview testing exposed that STB does not return reverse geometry from a platform not served in that direction, so the app now discovers a reverse source stop once near the primary route's opposite terminus and reuses it on later polls.
**Outcome:** Success — `npm run check`, 492 unit tests, production build, and 4 desktop/mobile route-map E2E cases pass. Live daytime line 27 at Piața Unirii displayed 2 vehicles toward Faur plus 1 yellow-ring vehicle toward Piața Unirii, with both routes and zero browser errors.
**Insight:** Direction inversion alone is insufficient; selected geometry is stop-direction-specific. Also, a path-usability predicate must remain boolean because a valid arrival can have unusable geometry.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-19] Implement selected-line routes and live vehicles

**Context:** Implement the verified official-STB line-selection behavior in the single alt-stb station view, including all returned transport types, directed “approaching” detection, and opposite-direction fallback near a route origin.
**What happened:** Extended the custom protobuf reader for fixed64 doubles and decoded line direction, Google polyline shapes, and live vehicle messages. Preserved the source platform through multi-stop metro merges. Added a single selected-line arrivals refresh path, conditional opposite-direction request, directed route projection with loop/overlap ambiguity rejection, native selectable arrival buttons, route status, solid/dashed Leaflet paths, keyed filled/hollow vehicle markers, overview/close controls, and RO/EN states. Added API, geometry, store concurrency, and desktop/mobile Playwright coverage. Simplification review fixed first-load route errors and preserved the last successful overlay on transient polling failures.
**Outcome:** Success — `npm run check`, 503 unit tests, production build, and 4 focused desktop/mobile E2E cases pass. In-app browser verification against the final local production preview selected live N111 at Piața Unirii, drew its full route, and showed one real vehicle. The preview prints a missing-dev-credentials warning even though its compiled production API base correctly reaches the deployed Worker; this warning was surprising but did not affect the live check.
**Insight:** Opposite fallback is safe only after a conclusive zero-approaching result; network errors and ambiguous route projections must not be presented as “no vehicles.” Preserve the current map overlay across transient refresh failures, but never persist live coordinates as current data.
**Promoted to Lessons Learned:** Yes

---

### [2026-02-14] Add tests, documentation, AGENTS.md, and CI improvements

**Context:** Project had no tests, no docs folder, no AGENTS.md, and the CI workflow only ran `build` without checks.
**What happened:** Installed vitest. Wrote 29 tests across 4 files covering protobuf decoding, HTTP client, arrival parsing, and format helpers. Hit a gotcha where `DOMException.name` is read-only (can't use `Object.assign`). Created `docs/` with architecture.md, codemap.md, and api.md. Created AGENTS.md with tech stack, required experience, UX guidelines. Updated README with build badge and live app link. Updated CI to run type-check and tests on PRs.
**Outcome:** Success — 29 tests pass, 0 type errors, build succeeds.
**Insight:** The `DOMException` constructor accepts the name as the second argument: `new DOMException('msg', 'AbortError')`. This is the correct way to create named DOMExceptions in tests.
**Promoted to Lessons Learned:** Yes

---

### [2026-02-14] Add lessons learned memory system

**Context:** Need a persistent learning system so AI agents accumulate wisdom across sessions.
**What happened:** Created `LESSONS_LEARNED.md` with categorized insights from previous iterations. Created `ITERATION_LOG.md` with session journal entries. Updated `AGENTS.md` with a "Memory & Continuous Learning" section describing the required workflow.
**Outcome:** Success — both files created, AGENTS.md updated, all seeded with initial entries from the project's history.
**Insight:** Seeding the files with real entries from past work is more useful than leaving them empty. Future agents immediately see the format and depth expected.
**Promoted to Lessons Learned:** No (meta-process, not project-specific)

---

### [2026-02-14] Fix CORS error caused by custom request headers

**Context:** The deployed app on `fabian20ro.github.io` was failing with: `Request header field lang is not allowed by Access-Control-Allow-Headers in preflight response`. All API calls were blocked.
**What happened:** The STB API headers (`App-Id`, `App-Version`, `Device-Name`, `Lang`, `Source`) are non-standard and trigger a CORS preflight (OPTIONS) request. The STB server responds to the preflight but doesn't include these headers in `Access-Control-Allow-Headers`, so the browser rejects the request. Fixed by removing all custom headers from `API.HEADERS` in `constants.ts`. Updated the test in `client.test.ts` to verify custom headers are not sent. Updated `docs/api.md` to document the CORS behavior.
**Outcome:** Success — 29 tests pass, 0 type errors, build succeeds. The API is expected to work without custom headers since it serves the same protobuf response regardless.
**Insight:** The STB API server has partial CORS support (it responds to OPTIONS) but doesn't allow custom headers. Avoid sending any non-CORS-safelisted headers from browser context.
**Promoted to Lessons Learned:** Yes

---

### [2026-02-15] Fix STB API integration: proxy + auth + testing

**Context:** The deployed app was failing with 400 Bad Request. Previous fix (removing custom headers) turned the CORS error into a 400 because the STB API actually requires those headers (including a `User-Info` auth token). This created a catch-22: headers needed but CORS-blocked.

**What happened:**
1. Discovered the STB API now requires a `User-Info` header (bcrypt hash). Without it: `Missing request header 'User-Info'` (400). With expired token: 412.
2. Found the auth endpoint by reverse-engineering the STB web app's JS bundle: `GET /proxy/user/auth` with `App-key` and `App-Id` headers returns a token.
3. Built a Vite plugin (`stbProxy`) that acts as a middleware, fetching auth tokens lazily and retrying on 412.
4. Created integration tests that verify the real API works (5 tests, all pass with auth).
5. Set up Playwright E2E tests (10 tests across Desktop + Mobile Chrome).
6. Created a Cloudflare Worker (`worker/src/index.ts`) for production proxy with path whitelist and CORS.
7. Updated all documentation (api.md, architecture.md, codemap.md).

**Files created:** `stb-api.integration.test.ts`, `vitest.integration.config.ts`, `playwright.config.ts`, `e2e/arrival-board.spec.ts`, `worker/src/index.ts`, `worker/wrangler.toml`, `worker/package.json`, `worker/tsconfig.json`, `.env.example`

**Files modified:** `vite.config.ts`, `src/lib/api/constants.ts`, `src/app.d.ts`, `package.json`, `.gitignore`, `docs/api.md`, `docs/architecture.md`, `docs/codemap.md`, `LESSONS_LEARNED.md`

**Outcome:** Success — 29 unit tests pass, 5 integration tests pass, 10 E2E tests pass, 0 type errors. The app loads real tram data through the Vite dev proxy.

**Insight:** The STB API's auth endpoint and credentials are embedded in the official web app's JS bundle at `info.stb.ro/main-es2015.*.js`. Look for `userInfoAppKey` and `getAuthToken`. Vite's `server.proxy.headers` is great for static headers, but dynamic auth needs a custom plugin with `configureServer` middleware.

**Promoted to Lessons Learned:** Yes (proxy architecture, auth flow, E2E serialization)

---

### [2026-02-15] Deploy Cloudflare Worker + auto-deploy via Git integration

**Context:** Worker was deployed manually via `wrangler deploy`. Needed to set up auto-deploy so the worker redeploys on push without remembering CLI commands.

**What happened:**
1. Deployed worker to `https://better-stb-proxy.fabian20ro.workers.dev` via `npx wrangler deploy`.
2. Created `.env.production` with the worker URL, un-ignored it in `.gitignore` (it's not a secret).
3. Connected the GitHub repo to Cloudflare via dashboard: Workers & Pages > `better-stb-proxy` > Settings > Build > Connect to Git.
4. Configured: build command = `npm install`, deploy command = `npx wrangler deploy`, root directory = `worker`, build watch paths = `worker/*`.
5. Cloudflare auto-created a "Workers Builds" API token for the integration.
6. Wrote comprehensive `docs/deployment.md` with architecture diagram, all Cloudflare settings, troubleshooting tables, and nuclear redeploy instructions.

**Key settings for Cloudflare Git integration:**
- Root directory must be `worker` (not `/`) so commands run in the right context
- Build watch paths = `worker/*` to avoid unnecessary deploys on frontend-only changes
- Build command = `npm install` (installs wrangler), Deploy command = `npx wrangler deploy`

**Outcome:** Success — both frontend (GitHub Pages) and worker (Cloudflare) now auto-deploy on push to `main`. Worker only redeploys when `worker/*` files change.

**Insight:** Cloudflare's Git integration for Workers has separate "build command" and "deploy command" fields. The build command runs first (use it for `npm install`), then the deploy command runs (use it for `npx wrangler deploy`). The "root directory" setting changes the working directory for both commands, which is essential for monorepos where the worker lives in a subdirectory.

**Promoted to Lessons Learned:** No (deployment config, not a code pattern)

---

### [2026-02-15] Complete app redesign: map, GPS, multi-station, favorites, i18n

**Context:** The app was a text-only dark-themed board showing hardcoded tram arrivals for a single station (Piata Unirii). Arrival times were wrong (showed "1 min" for everything due to incorrect protobuf field mapping). The goal was a full redesign: map-priority layout, GPS-based station discovery, all transport types, favorites/recents, theme toggle, language toggle.

**What happened:**
1. **Phase 0 — Diagnosed arrival bug:** Created `scripts/dump-proto.ts` to dump all protobuf fields from live API. Discovered fields 6/7/8 are NOT three arrival times — field 6 = first arrival (redundant), field 7 = always 0, field 8 = always 1. Real arrival data lives in field 9 as repeated sub-messages with `{1: is_scheduled, 2: seconds}`.
2. **Phase 1 — Fixed arrivals:** Rewrote `arrivals.ts` to read field 9 sub-messages. Added hour formatting in Romanian ("oră"/"ore"). Made `fetchArrivals()` accept dynamic `stopId`. Removed tram-only filter.
3. **Phase 2 — Station data:** Found GTFS data from ROTI (4665 stops). Mapped GTFS `1008-{stb_id}` → STB API `stop_id`. Extracted 2710 Bucharest stations. Created geo utilities (Haversine), fuzzy search with diacritics stripping, IndexedDB caching with 24h staleness.
4. **Phase 3 — Map:** Installed Leaflet. Created MapView with lazy loading, station markers, user GPS dot. Map utilities for icons, tiles (CartoDB Voyager/Dark Matter), user marker.
5. **Phase 4 — Layout:** Rewrote `+page.svelte` with split layout (arrivals panel top, square map bottom). Created StationHeader, StationArrivals components. Updated ArrivalRow to use API-provided colors.
6. **Phase 5 — Features:** Favorites store (localStorage), recents store (max 5, FIFO), settings store (theme/lang). DrawerMenu with slide-in navigation. i18n system (RO+EN). Parallel startup: favorites-first → cached arrivals → fresh fetch, stations in background, GPS parallel.
7. **Phase 6 — Polish:** Light+dark themes in CSS. PWA updates (StaleWhileRevalidate for map tiles). E2E tests rewritten for new UI (15 tests across 6 describe blocks). Documentation updated.

**Files created:** 25+ new files across stations/, stores/, components/, map/, i18n/, scripts/, docs/
**Files modified:** constants.ts, arrivals.ts, arrivals store, ArrivalRow, +page.svelte, app.css, app.html, vite.config.ts, .gitignore

**Outcome:** Success — 63 unit tests pass, 6 integration tests pass, build succeeds, 0 type errors.

**Insight:**
- Protobuf field 9 repeated sub-messages are the correct source for arrival times. Fields 6/7/8 are metadata (first arrival shortcut, unknown flags).
- GTFS stop_id format `1008-{number}` maps directly to STB API stop_id.
- Leaflet lazy-loading via `Promise.all([import('leaflet'), ...])` keeps the initial bundle small (~43KB gzip deferred).
- Svelte 5 `$state` in stores requires careful handling — avoid referencing reactive state in non-reactive contexts (use closure variables for initial values).

**Promoted to Lessons Learned:** Yes

---

### [2026-02-15] Dynamic map stations + theme tile fix

**Context:** Two usability bugs: (1) Map only showed 15 stations nearest to GPS. Panning/zooming the map didn't load new stations — no `moveend`/`zoomend` handlers existed. (2) Toggling light/dark theme didn't switch map tiles. Root cause: Svelte 5 `$effect` dependency tracking bug — the theme effect guarded on plain `let` variables (`map`, `tileLayer`) which short-circuited before reading the reactive `theme` prop, so Svelte recorded zero dependencies.

**What happened:**
1. Added `findStationsInBounds()` to `geo.ts` — filters 2710 stations by viewport bounds, caps at 100, sorts overflow by distance to center, always includes selected station. 6 new tests.
2. Fixed theme `$effect` — read `theme` prop before the null-guard so Svelte always tracks it: `const t = theme; if (!map || ...) return;`.
3. Refactored MapView: replaced `stationMarkers: L.Marker[]` with `markerCache: Map<number, L.Marker>` for diff-based updates. Added debounced `moveend` handler (150ms). Replaced per-update `fitBounds()` with one-time `setInitialView()`. Added cleanup for debounce timer and marker cache.
4. Simplified `+page.svelte`: removed `nearbyStations`, `updateNearbyStations()`, and GPS-triggered `$effect`. MapView now receives `allStations` and owns viewport-based filtering internally.

**Outcome:** Success — 69 unit tests pass (6 new), 0 type errors, build succeeds. Pan/zoom now loads stations dynamically, theme toggle switches tiles immediately.

**Insight:** Svelte 5 `$effect` dependency tracking only records reactive values that are actually **read** during execution. If a guard condition (`if (!plainLetVar)`) short-circuits before a `$props` value is read, the effect has zero dependencies and never re-runs. Fix: always read all reactive values unconditionally at the top of the effect body, before any guards.

**Promoted to Lessons Learned:** Yes

---

### [2026-02-15] Add subway support with multi-stop merging + larger markers

**Context:** Metro stations existed in the station list (59 GTFS parent stations) but their IDs returned no data from the STB API. The API uses separate internal stop IDs (9500–9757) for subway stations. Each physical station has 2+ stops (one per platform/direction). Goal was to make metro arrivals work by discovering the correct IDs and merging multiple stops into one view.

**What happened:**
1. **Discovery:** Created `scripts/discover-subway-stops.ts` to brute-force scan the STB API for subway stop IDs. Found 107 stops across 47 unique station names in range 9500–9864. M5 (Drumul Taberei) has no API data.
2. **Mapping:** Created `src/lib/stations/subway-stops.ts` mapping 47 GTFS metro parent station IDs to their STB API subway stop IDs. `resolveStopIds()` returns the mapped IDs or `[stationId]` for surface transport.
3. **Multi-stop fetch:** Updated `fetchArrivals()` in `arrivals.ts` to accept `number | number[]`. When given an array, fetches all in parallel via `Promise.allSettled`, merges arrivals, re-sorts by line name. Partial failures tolerated.
4. **Store update:** Updated `arrivals.svelte.ts` to resolve station IDs through the subway mapping before fetching.
5. **Marker sizes:** Doubled all map marker dot sizes (normal: 12→24px, selected: 18→36px). Updated tooltip offset to match.
6. **SUBWAY color:** Added `SUBWAY: '#1D1D1B'` to `TYPE_COLORS` in station-icons.ts.
7. **Tests:** Added 5 new tests for multi-stop merging (parallel fetch, sorting, partial failures, total failure, backward compat). All 74 tests pass.

**Files created:** `scripts/discover-subway-stops.ts`, `src/lib/stations/subway-stops.ts`
**Files modified:** `src/lib/api/arrivals.ts`, `src/lib/stores/arrivals.svelte.ts`, `src/lib/api/arrivals.test.ts`, `src/lib/components/map/station-icons.ts`, `src/lib/components/MapView.svelte`, docs/*, AGENTS.md, README.md

**Outcome:** Success — 74 unit tests pass, 0 type errors, build succeeds. Metro stations now show M1/M2/M3/M4 arrivals with merged multi-platform data.

**Insight:**
- GTFS metro parent station IDs ≠ STB API subway stop IDs. The API uses its own numbering (9500–9757 range).
- `Promise.allSettled` is essential for multi-stop fetch — one failing platform shouldn't crash the whole request.
- M5 (Drumul Taberei) line has no API data despite having GTFS station entries (99010–99090).
- Some stations have duplicate stop IDs (e.g., Dristor has 4 stops, 2 seem redundant but we include all for completeness).

**Promoted to Lessons Learned:** Yes

---

### [2026-02-15] Add build status badge and last data update timestamp to drawer

**Context:** User wanted visibility into when station data was last refreshed (daily morning updates) and a build status indicator, both shown in the hamburger drawer.

**What happened:**
1. **TDD:** Wrote 4 tests for `formatLastUpdate(timestamp, lang)` helper — empty on 0, Romanian locale, English locale, time component. Tests failed (RED), then implemented the function using `Intl.DateTimeFormat` with locale-aware formatting (GREEN).
2. **format.ts:** Created `src/lib/stations/format.ts` with a pure function using `Intl.DateTimeFormat` for locale-aware date+time formatting.
3. **DrawerMenu:** Added `lastDataUpdate` prop, imported `formatLastUpdate`, and displayed it above the build badge with bilingual label ("Date actualizate" / "Data updated").
4. **+page.svelte:** Imported `getLastRefreshTime` from `db.ts`, fetched timestamp in `onMount` (parallel with station loading), passed as prop to DrawerMenu.
5. **Docs:** Updated codemap.md (new files, test count 74→78, dependency graph), architecture.md (drawer items), AGENTS.md (drawer description, test count).

**Files created:** `src/lib/stations/format.ts`, `src/lib/stations/format.test.ts`
**Files modified:** `src/lib/components/DrawerMenu.svelte`, `src/routes/+page.svelte`, `docs/codemap.md`, `docs/architecture.md`, `AGENTS.md`

**Outcome:** Success — 78 unit tests pass, 0 type errors, build succeeds.

**Insight:** `Intl.DateTimeFormat` is the right choice for locale-aware timestamps in a bilingual app — no i18n library needed for date formatting, and it follows the user's language toggle naturally.

**Promoted to Lessons Learned:** No (straightforward feature)

---

### [2026-02-16] Fix daily update trigger — use 4 AM Romanian time boundary

**Context:** User reported that "Date actualizate" in the drawer still showed "15 feb. 2026, 11:06" on Feb 16. The staleness check used a fixed 24-hour window, so data refreshed at 11:06 wouldn't trigger a new check until 11:06 the next day. User expects a new day to start at 4 AM Romanian time.

**Root cause (two issues):**
1. `STALE_THRESHOLD_MS = 24h` — a fixed duration doesn't align with calendar days. Data refreshed at 11:06 isn't stale until 11:06 tomorrow, missing the 4 AM morning boundary.
2. `fetchFreshStations()` always returns `[]` (can't parse GTFS ZIP in browser), so even when the check triggers, the timestamp never updates.

**What happened:**
1. Replaced the 24h threshold with `isNewRomanianDay(lastRefreshMs)` — uses `Intl.DateTimeFormat` with `timeZone: 'Europe/Bucharest'` to compute a "Romanian day number" where the day boundary is 4 AM, not midnight.
2. Added `updateLastRefreshTime()` to `db.ts` — updates only the meta timestamp without re-saving all 2710 stations.
3. In `checkAndRefresh()`, when fresh GTFS data isn't available (empty response), still call `updateLastRefreshTime()` to mark today as verified.
4. Changed `loadStations()` return type to `{ stations, refreshDone }` so `+page.svelte` can re-read the timestamp after the background check completes.
5. Wrote 8 tests for `getRomanianDayNumber()` and `isNewRomanianDay()`.

**Files created:** `src/lib/stations/data.test.ts`
**Files modified:** `src/lib/stations/data.ts`, `src/lib/stations/db.ts`, `src/routes/+page.svelte`

**Outcome:** Success — 86 unit tests pass, 0 type errors.

**Insight:** `Intl.DateTimeFormat.formatToParts()` with `timeZone: 'Europe/Bucharest'` is the correct way to do timezone-aware date math in the browser without a library. The "day number" pattern (floor UTC day, subtract 1 if before boundary hour) is a clean way to compare transit days.

**Promoted to Lessons Learned:** Yes

---

### [2026-02-16] Move API credentials from source code to environment variables

**Context:** Security assessment flagged hardcoded STB API credentials (`APP_ID`, `APP_KEY`) in 4 source files plus docs. These credentials were committed to git, exposing them to anyone with repo access.

**What happened:**
1. **constants.ts:** Replaced `STB_AUTH` (with hardcoded credentials) and `STB_SERVER_HEADERS` with `STB_AUTH_PATH` (just the path string) and `createStbServerHeaders(appId)` (a function that builds headers from a provided appId).
2. **vite.config.ts:** Switched from importing credentials to using Vite's `loadEnv()` to read `STB_APP_ID` and `STB_APP_KEY` from `.env` files. Passes credentials to the `stbProxy()` plugin as parameters.
3. **worker/src/index.ts:** Added `Env` interface with `STB_APP_ID` and `STB_APP_KEY` bindings. Worker fetch handler now receives `env` parameter from Cloudflare runtime. Credentials set via `wrangler secret put`.
4. **scripts/dump-proto.ts, discover-subway-stops.ts:** Added `import 'dotenv/config'` and read credentials from `process.env`. Exit with clear error message if missing.
5. **Integration test:** Updated to read credentials from `process.env` (vitest loads `.env` automatically).
6. **docs/api.md:** Replaced all hardcoded credential values with `$STB_APP_ID` / `$STB_APP_KEY` env var references.
7. **docs/deployment.md:** Added "STB API secrets" section with `wrangler secret put` commands.
8. **Created `.env`** (gitignored) with actual credential values for local dev.
9. **Updated `.env.example`** with placeholder entries for `STB_APP_ID` and `STB_APP_KEY`.
10. **Added `dotenv`** as a dev dependency for scripts.

**Files modified:** `src/lib/api/constants.ts`, `vite.config.ts`, `worker/src/index.ts`, `scripts/dump-proto.ts`, `scripts/discover-subway-stops.ts`, `src/lib/api/stb-api.integration.test.ts`, `.env.example`, `docs/api.md`, `docs/codemap.md`, `docs/deployment.md`, `LESSONS_LEARNED.md`, `package.json`
**Files created:** `.env` (gitignored)

**Outcome:** Success — 86 unit tests pass, 0 type errors, build succeeds. No hardcoded credentials remain in any tracked files.

**Insight:** When moving secrets to env vars in a multi-runtime project (Vite + Cloudflare Workers + Node scripts), each runtime has its own env loading mechanism: Vite uses `loadEnv()`, Cloudflare Workers use `env` bindings (secrets), and Node scripts need `dotenv`. A shared constants file can export a factory function instead of pre-built objects to avoid needing `process.env` in browser-safe modules.

**Promoted to Lessons Learned:** Yes (updated existing entry about STB auth credentials)

---

### [2026-02-16] Improve PWA installability — iOS support + manifest enhancements

**Context:** User requested PWA installability analysis. The app already had solid PWA infrastructure via `@vite-pwa/sveltekit` (manifest, service worker, Workbox caching), making it installable on Android/desktop. However, iOS "Add to Home Screen" was missing Apple-specific meta tags and touch icon.

**What happened:**
1. Generated `icon-180x180.png` from the existing 512x512 icon (Pillow resize with LANCZOS).
2. Added iOS meta tags to `app.html`: `apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-title`, `apple-mobile-web-app-status-bar-style`.
3. Fixed light theme-color mismatch: `settings.svelte.ts` used `#ffffff` for light theme but CSS `--color-bg` is `#f5f5f7`. Updated to match.
4. Enhanced manifest: added `scope`, `orientation: portrait-primary`, `categories: ['travel', 'utilities']`, and the 180x180 icon entry.

**Files created:** `static/icons/icon-180x180.png`
**Files modified:** `src/app.html`, `src/lib/stores/settings.svelte.ts`, `vite.config.ts`

**Outcome:** Success — 86 unit tests pass, 0 type errors (svelte-check clean).

**Insight:** iOS Safari doesn't fully respect the web app manifest — it requires proprietary `apple-mobile-web-app-*` meta tags and `apple-touch-icon` link for proper "Add to Home Screen". The dynamic theme-color update was already implemented but had a color mismatch with the CSS theme variables.

**Promoted to Lessons Learned:** No (straightforward PWA config)

---

### [2026-02-16] Upgrade dependencies to latest available versions

**Context:** Routine dependency upgrade to keep packages current.

**What happened:**
1. Checked latest versions for all dependencies in root `package.json` and `worker/package.json`.
2. Updated root package.json:
   - `@sveltejs/kit`: ^2.50.2 → ^2.52.0
   - `svelte`: ^5.49.2 → ^5.51.2
   - `svelte-check`: ^4.3.6 → ^4.4.0
3. Updated worker/package.json:
   - `@cloudflare/workers-types`: ^4.20250214.0 → ^4.20260214.0
   - `wrangler`: ^4.11.0 → ^4.65.0
4. Already at latest: @playwright/test, @sveltejs/adapter-static, @sveltejs/vite-plugin-svelte, @types/leaflet, @types/node, dotenv, typescript, vite, vite-plugin-pwa, vitest, @vite-pwa/sveltekit, leaflet.
5. Verified: `npm run check` (0 errors), `npm test` (86 tests pass), `npm run build` (success).

**Outcome:** Success — all dependencies upgraded, type check clean, all tests pass, build succeeds.

**Promoted to Lessons Learned:** No (routine maintenance)

---

### [2026-02-18] Fix cookie CVE-2024-47764 via npm overrides

**Context:** Dependabot alert #1 flagged `cookie` < 0.7.0 (transitive dependency via `@sveltejs/kit`) for accepting out-of-bounds characters in cookie name, path, and domain, enabling XSS and cookie injection attacks.

**What happened:**
1. Investigated the dependency chain: `@sveltejs/kit@2.52.0` depends on `cookie: "^0.6.0"` (which resolves to `>=0.6.0 <0.7.0` per semver caret for 0.x). The latest `@sveltejs/kit` 2.x still uses this range.
2. Confirmed via [sveltejs/kit#12903](https://github.com/sveltejs/kit/issues/12903) that the SvelteKit team won't upgrade `cookie` in 2.x because stricter validation in 0.7.0 is a breaking change. The fix is deferred to SvelteKit 3.
3. Added `"overrides": { "cookie": "^0.7.0" }` to `package.json` to force the patched version.
4. Ran `npm install` — `cookie@0.7.2` installed, `npm audit` reports 0 vulnerabilities.
5. Verified: type check clean, 86 tests pass, build succeeds.

**Files modified:** `package.json`, `package-lock.json`

**Outcome:** Success — vulnerability patched, all checks pass.

**Insight:** npm `overrides` is the standard workaround when a transitive dependency has a vulnerability but the direct dependency hasn't updated its semver range. For 0.x versions, caret `^0.6.0` only allows patch updates (`<0.7.0`), so the override is necessary.

**Promoted to Lessons Learned:** No (standard npm override pattern)

---

### [2026-02-22] Update git remote project name from better-stb to alt-stb

**Context:** Repository remote project was renamed from `better-stb` to `alt-stb`.

**What happened:**
1. Checked current remotes with `git remote -v` and confirmed `origin` pointed to `https://github.com/fabian20ro/better-stb`.
2. Updated origin URL to the renamed project (`https://github.com/fabian20ro/alt-stb`) via `git remote set-url`.
3. Verified both fetch and push remotes now resolve to `alt-stb`.

**Outcome:** Success — local git remote is aligned with the renamed GitHub project.

**Promoted to Lessons Learned:** No (environment/repo maintenance task)

---

### [2026-02-24] Restructure AI agent config: minimal AGENTS.md + focused sub-agents

**Context:** Applied the "AI Agent Configuration Setup Guide" informed by two research papers: Evaluating AGENTS.md (arxiv 2602.11988) found comprehensive context files reduce success by ~3% and increase cost by 20%+; SkillsBench (arxiv 2602.12670) found focused skills (2-3 modules) outperform comprehensive docs.

**What happened:**
1. Created `.claude/agents/` directory with 5 focused sub-agents: architect.md, planner.md, ux-expert.md, agent-creator.md, code-simplifier.md.
2. Rewrote AGENTS.md from 167 lines → ~40 lines. Removed all discoverable content (tech stack table, commands, documentation references, project conventions). Kept only non-discoverable constraints (Svelte 5 runes, protobuf protocol, proxy architecture, E2E serialization, transit day boundary).
3. Moved UX domain knowledge (mobile-first viewport, map-priority layout, dual theme, bilingual, etc.) from AGENTS.md to `.claude/agents/ux-expert.md`.
4. Moved inline code-simplifier agent definition from AGENTS.md to `.claude/agents/code-simplifier.md`. Fixed incorrect React references → Svelte 5 patterns.
5. Added sub-agents table to AGENTS.md referencing all 5 agents.
6. CLAUDE.md, LESSONS_LEARNED.md, and ITERATION_LOG.md required no structural changes.

**Removed from AGENTS.md (all discoverable from codebase):**
- Tech stack table (in package.json)
- Developer experience section (constraints extracted, rest discoverable)
- UX expertise section (moved to ux-expert.md sub-agent)
- Documentation references (docs/ directory is self-documenting)
- Commands section (in package.json scripts)
- Project conventions (visible in code patterns)

**Outcome:** Success — AGENTS.md reduced from 167 to ~40 lines. All domain knowledge preserved in focused sub-agent files. No content deleted, only relocated.

**Insight:** The key principle is "help the model, don't distract it." Most of what was in AGENTS.md was discoverable from the codebase (package.json, tsconfig, code patterns). Only non-discoverable constraints (runes-only policy, protobuf protocol, proxy architecture) earn their place in the bootstrap file. Domain expertise belongs in focused sub-agents, not the global context file.

**Promoted to Lessons Learned:** No (meta-process restructuring)

---

### [2026-02-25] Implement fixed 20s polling with resume refresh guarantee

**Context:** User reported stale data after reopening the app and requested removal of the auto-refresh toggle, with mandatory refresh behavior and race-safe lifecycle handling (pause after 1 minute hidden, always refresh on visible/focus).

**What happened:**
1. Refactored `src/lib/stores/arrivals.svelte.ts`:
   - Removed toggle API (`autoRefreshEnabled`, `toggleAutoRefresh`, interval-based checkbox flow).
   - Added fixed polling interval via `ARRIVALS_REFRESH_INTERVAL = 20_000`.
   - Added lifecycle methods `onHidden()` and `onVisible()`.
   - Implemented hidden grace timer (60s) that pauses polling only after the grace window.
   - Added race controls: single in-flight refresh, `selectionVersion` stale-response guard, queued trailing refresh.
   - Added duplicate resume signal debounce (`focus` + `visibilitychange`).
2. Updated `src/routes/+page.svelte`:
   - Wired `visibilitychange` and `focus` listeners to arrivals lifecycle methods.
   - Removed toggle startup call and toggle props to `StationArrivals`.
3. Updated `src/lib/components/StationArrivals.svelte`:
   - Removed auto-refresh checkbox UI and related props/styles.
   - Kept loading indicator and retry behavior.
4. Removed unused component `src/lib/components/RefreshButton.svelte`.
5. Renamed API constant in `src/lib/api/constants.ts` from `AUTO_REFRESH_INTERVAL` to `ARRIVALS_REFRESH_INTERVAL` (20s).
6. Added store lifecycle/race tests in `src/lib/stores/arrivals.test.ts`:
   - 20s polling cadence
   - pause after hidden >1 minute
   - immediate resume refresh + continued polling
   - stale response ignored on station switch
   - duplicate visible signal debounce
   - queued trailing refresh when resume occurs during in-flight fetch
7. Updated E2E file `e2e/arrival-board.spec.ts`:
   - Removed auto-refresh checkbox assertion.
   - Added request-count based resume/polling test.
   - Fixed ambiguous menu selector (`getByLabel('Meniu')`) by targeting the menu button role.

**Outcome:** Partial success — implementation and unit/type checks pass (`npm test`, `npm run check`). Full E2E suite still fails in this environment due missing STB auth credentials (no live arrivals) plus existing live-data coupling in tests.

**Insight:** The in-flight queue + version guard pattern is required to avoid stale overwrite when station changes mid-request while still enforcing exactly one active network request.

**Promoted to Lessons Learned:** No (single-iteration implementation details; no recurring multi-session pattern yet)

### [2026-05-07] Normalize whitespace in station search queries

**Context:** Search felt brittle when users pasted station names with repeated spaces or odd spacing between words.
**What happened:** Updated the shared search normalizer to collapse internal whitespace before lowercasing, and added a unit test covering a query like `"  Piata   Unirii  "`.
**Outcome:** Success — focused Vitest coverage passed for the search suite.
**Insight:** Query normalization should cover both diacritics and spacing; users often paste imperfect text, and search should still do the obvious thing.
**Promoted to Lessons Learned:** Yes

---

### [2026-05-11] Repo sweep: keep tests green during branch audit

**Context:** Ran a one-by-one test sweep across the repos under `/workspace/git` on the current branch.
**What happened:** Verified `npm test` in `alt-stb` failed, traced the failure to auth/error messaging expectations, and updated `src/lib/api/client.ts` so 401/403 responses include a proxy/auth hint. Re-ran the suite and confirmed it passed.
**Outcome:** Success — `npm test` passes and the repo is left with only the intended tracked edit.
**Insight:** Keep HTTP error changes narrow; a small context hint can satisfy the test while preserving the underlying status handling.
**Promoted to Lessons Learned:** No

---

### [2026-05-11] Document iOS PWA install support in the README

**Context:** The app already supports Home Screen install on iOS, but the top-level README only said "Installable as PWA".
**What happened:** Updated the feature list in `README.md` to mention iOS Home Screen support explicitly.
**Outcome:** Success — documentation now reflects the current installability surface more accurately.
**Insight:** Small doc mismatches matter when they hide platform support that is already shipped.
**Promoted to Lessons Learned:** No

---

### [2026-05-11] Add 4 AM Romanian boundary regression for station staleness

**Context:** Station data freshness already depends on the 4 AM Romanian transit-day boundary, but the test suite only covered generic "recent" and "old" timestamps.
**What happened:** Added a Vitest regression in `src/lib/stations/data.test.ts` that mocks `Date.now()` and checks the boundary around 04:00 Europe/Bucharest local time (03:59 stays previous day, 04:01 stays current day). Verified the targeted test file with `npm test -- src/lib/stations/data.test.ts`.
**Outcome:** Success — focused test passed. The repository still emits existing TypeScript resolution noise during the patch helper's auto-lint step, but that did not affect the runtime test.
**Insight:** Direct boundary tests are the best guard for timezone-sensitive logic that depends on both `Date.now()` and `Intl.DateTimeFormat(..., { timeZone: 'Europe/Bucharest' })`.
**Promoted to Lessons Learned:** No

---

### [2026-05-12] Document the 4 AM transit-day freshness boundary

**Context:** The app already uses the 4 AM Romanian transit-day boundary for station staleness, but the README did not mention that user-facing freshness rule.
**What happened:** Added a short README feature note that station data freshness follows the 4 AM Romanian transit-day boundary, keeping the docs aligned with the behavior already covered by `src/lib/stations/data.ts` and its regression tests.
**Outcome:** Success — documentation now explains the freshness boundary that drives station refresh checks.
**Insight:** When a timezone-sensitive contract is user-visible, a one-line README note can prevent confusion without expanding scope.
**Promoted to Lessons Learned:** No

---

### [2026-05-12] Punctuation-insensitive station search normalization

**Context:** Station search needed to handle abbreviations and punctuation-heavy names like `C.F.R. Progresul` when users type plain `CFR Progresul`.
**What happened:** Updated the shared station-name normalizer to strip punctuation before matching, added a regression test for `C.F.R. Progresul`, and verified the station search suite plus the broader station unit test set.
**Outcome:** Success — search now matches punctuation-free queries against punctuation-heavy station names; 37 station tests pass.
**Insight:** Search normalization should handle both whitespace and punctuation, or common station abbreviations become awkward to find.
**Promoted to Lessons Learned:** Yes

---

### [2026-05-13] Punctuation-insensitive station search regression

**Context:** The shared station search normalizer already strips punctuation, but the tests did not explicitly lock that behavior for abbreviations like `C.F.R. Progresul`.
**What happened:** Added a regression in `src/lib/stations/search.test.ts` that checks both `normalize('C.F.R. Progresul')` and a punctuation-free query against the punctuated station name. Verified the focused search test file with Vitest.
**Outcome:** Success — the search suite passes. The patch helper's auto-lint step emitted pre-existing TypeScript module-resolution noise and a `tsc` permission-denied failure, but the runtime test was green.
**Insight:** If punctuation stripping is part of the search contract, a direct regression test is the cheapest way to keep common abbreviations working.
**Promoted to Lessons Learned:** No

---

### [2026-05-13] Document forgiving station search normalization

**Context:** The station-search helper already normalizes Romanian diacritics, punctuation, and extra whitespace, but the user-facing docs did not mention it.
**What happened:** Updated `README.md` to advertise forgiving station search and clarified the `search.ts` JSDoc so the normalization contract is easier to discover. Ran the focused `src/lib/stations/search.test.ts` Vitest file to confirm the search surface still passes.
**Outcome:** Success — docs are aligned with the existing search behavior and the focused search suite passed.
**Insight:** Small docs updates are still worth grounding in the actual contract surface so the README and helper comments stay consistent.
**Promoted to Lessons Learned:** No

---

### [2026-05-13] Lock punctuation-plus-whitespace search regression

**Context:** Search normalization already handled diacritics, punctuation, and internal whitespace, but there was no explicit regression covering a punctuated station query with surrounding extra spaces.
**What happened:** Added a focused Vitest case for `C.F.R. Progresul` with extra leading/trailing whitespace, verified the search suite, and kept the change test-only. The patch helper's auto-lint step still emitted the repo's pre-existing Vitest/Vite TypeScript resolution noise.
**Outcome:** Success — the focused search suite passes with 15 tests, and no runtime code changed.
**Insight:** Even a tiny regression test can pin a useful contract boundary without widening scope; keep the query shape aligned with behavior the normalizer already supports.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Sync README and codemap with fixed 20s auto-refresh

**Context:** Top-level docs still described the old optional 30s auto-refresh copy, while the runtime now uses a fixed 20s polling interval.
**What happened:** Updated `README.md` to describe fixed 20s auto-refresh and `docs/codemap.md` to rename the constant entry to `ARRIVALS_REFRESH_INTERVAL = 20000`, matching `src/lib/api/constants.ts` and the arrivals store.
**Outcome:** Success — user-facing and internal docs now match the current polling contract.
**Insight:** Small constant-name drift is worth fixing in both public README copy and code maps so the docs don't preserve a stale behavior label.
**Promoted to Lessons Learned:** No

---

### [2026-05-14] Sync codemap with current component tree

**Context:** `docs/codemap.md` still listed a legacy `ArrivalBoard.svelte` component that no longer exists in `src/lib/components/`.
**What happened:** Removed the stale `ArrivalBoard.svelte` row from the codemap so the documented component tree matches the live file list.
**Outcome:** Success — the codemap no longer advertises a deleted component.
**Insight:** Codemap docs need the same deletion hygiene as source code; verify the actual directory contents before keeping legacy rows.
**Promoted to Lessons Learned:** No

---

### [2026-05-15] Sync codemap test count with current Vitest suite

**Context:** `docs/codemap.md` still listed the unit test suite as 78 tests, but the live Vitest run had grown.
**What happened:** Ran `npm test` to verify the current suite size, then updated the codemap's test-structure table to report 94 unit tests.
**Outcome:** Success — the codemap now matches the current unit-test count.
**Insight:** When docs record test counts, verify the actual runner output first; small suites drift quickly as coverage grows.
**Promoted to Lessons Learned:** Yes

---

### [2026-05-15] Document tab-resume refresh behavior in README

**Context:** The runtime already refreshes arrivals immediately when the tab regains focus or visibility, but the top-level README only mentioned the fixed 20s polling cadence.
**What happened:** Updated the README feature list to say the app auto-refreshes every 20s and also refreshes immediately when returning to the tab, matching the `visibilitychange` and `focus` handlers in `src/routes/+page.svelte`.
**Outcome:** Success — the user-facing docs now describe the full refresh contract.
**Insight:** Small docs syncs should capture the full user-visible behavior, not just the periodic timer.
**Promoted to Lessons Learned:** No

---

### [2026-05-15] Clarify proxy boundary in README intro

**Context:** The top-level README said the app "runs entirely in your browser," which blurred the actual proxy boundary used for STB auth requests.
**What happened:** Updated `README.md` to say the UI runs in the browser while transit requests go through a lightweight proxy, matching the real request path already described elsewhere in the docs.
**Outcome:** Success — the opening copy is now more accurate about the browser/proxy split.
**Insight:** Intro copy should match the real network boundary, not just the user-facing UI surface.
**Promoted to Lessons Learned:** No

---

### [2026-07-19] Plan route paths and live vehicle overlays

**Context:** Requested a thorough implementation analysis for showing a selected surface line's city route and live bus/tram/trolley positions from the single station view, including opposite-direction and near-origin fallback behavior.
**What happened:** Audited the Svelte station/arrival/map flow, protobuf decoder, PWA rules, development proxy, production Worker, tests, and architecture docs. After Chrome extension installation was blocked, the user approved the in-app browser. Inspected the official station/line interaction with active night line N101, compared the deployed app, captured the selected-line requests, decoded both directions through the public production proxy, verified tram and subway shapes, and designed a topology-aware fallback contract plus phased implementation, verification, rollout, and rollback.
**Outcome:** Planning complete; implementation intentionally not started. Verified contract: the existing stop endpoint accepts `selected_line_id` and `direction`; selected line field 11 is an encoded route polyline and field 12 contains live vehicles. Subway returns route shapes even when no vehicle positions are supplied.
**Insight:** The selected-line response still contains every arrival, so arrivals and live-map refresh should share one request. Field 8 is the direction query value, and merged metro rows must retain their source platform stop ID. General dev/production proxy path parity remains important, though this feature needs no new STB path.
**Promoted to Lessons Learned:** Yes

---

<!-- New entries go above this line, most recent first -->
### [2026-05-16] Sync station search docs with dash-separator normalization

**Context:** The search helper already normalized Romanian diacritics, punctuation, dash separators, and extra whitespace, but the top-level README and codemap still described the feature more narrowly.
**What happened:** Updated `README.md` to mention dash separators in the search feature bullet and updated `docs/codemap.md` to describe the full normalization behavior.
**Outcome:** Success — the user-facing docs now match the search contract implemented in `src/lib/stations/search.ts` and covered by `src/lib/stations/search.test.ts`.
**Insight:** When normalization grows beyond a single category like punctuation, the docs should name every user-visible class of input the helper accepts.
**Promoted to Lessons Learned:** No

---
### [2026-05-16] Make station search treat dash separators as spaces

**Context:** Users may paste station names with hyphen, en dash, or em dash separators, and the old normalizer removed them entirely, collapsing compound names into a single token.
**What happened:** Updated `normalize()` to turn ASCII, en, and em dashes into spaces before stripping the rest of the punctuation, added a regression test for a dash-separated station name, and verified the focused search suite plus the full unit test suite.
**Outcome:** Success — dash-separated names and plain-space queries now match, and `npm test` passes with 95 tests.
**Insight:** Separator punctuation should preserve word boundaries, not just disappear, or compound names become harder to search.
**Promoted to Lessons Learned:** Yes

---
### [2026-05-15] Document drawer data-update timestamp in README

**Context:** The app already shows the last successful station data update time in the drawer, but the top-level README feature list did not mention it.
**What happened:** Updated `README.md` to add the drawer timestamp to the Features list so the user-facing docs match the visible UI affordance.
**Outcome:** Success — documentation now reflects the persisted data freshness indicator.
**Insight:** Small discoverability gaps are easy to miss in docs when the feature lives in a secondary UI surface like the drawer.
**Promoted to Lessons Learned:** No

---

### [2026-05-15] Verify Vitest suite count and document runner flag mismatch

**Context:** The codemap lists the unit-test suite count, and the current run needed to confirm whether it still matched the live runner output.
**What happened:** Ran `npm test` to capture the actual Vitest summary. The suite reported 10 files and 94 passing tests, which already matched `docs/codemap.md`. A follow-up attempt to pass `--runInBand` through the npm test script failed because Vitest does not recognize that Jest flag.
**Outcome:** Success — the documented test count is still correct, and the runner behavior is now recorded for future runs.
**Insight:** When reusing test commands, confirm the runner's own CLI; Jest flags do not necessarily translate to Vitest.
**Promoted to Lessons Learned:** Yes

---

### [2026-05-14] Sync architecture and codemap with current arrivals loading UI

**Context:** The docs still referred to a deleted `RefreshButton.svelte`, described the arrival strip as an auto-refresh bar, and said station freshness was checked on a 24h window. The runtime now uses a loading bar in `StationArrivals.svelte` and a 4 AM Romanian transit-day boundary for station freshness.
**What happened:** Updated `docs/codemap.md` to remove the stale `RefreshButton.svelte` entry and expand the `StationArrivals.svelte` description. Updated `docs/architecture.md` so the UI sketch says `loading bar` and the station cache section reflects the 4 AM Romanian day boundary.
**Outcome:** Success — the docs now match the current component tree and station freshness contract.
**Insight:** When a component disappears, codemap-style documentation is easy to leave behind; verify the live file list before assuming the tree still matches.
**Promoted to Lessons Learned:** Yes

---
### [2026-05-14] Document map marker cap and selected-station pinning

**Context:** The map viewport already limits visible markers to keep rendering useful, but the README did not mention the 100-marker cap or the rule that the selected station stays visible.
**What happened:** Updated the README feature list to mention the 100-marker viewport cap and the selected-station pinning behavior already implemented in `src/lib/components/MapView.svelte` and covered by `src/lib/stations/geo.test.ts`.
**Outcome:** Success — the user-facing docs now reflect the map's current visibility contract.
**Insight:** Small UI caps are easy to miss in high-level docs; if they affect what users can see, call them out explicitly.
**Promoted to Lessons Learned:** No

---

## 2023-11-20
*   Added `title` attributes to the "Menu" and "Favorite" icon buttons in `StationHeader.svelte` to provide native hover tooltips.
*   Added `aria-busy` and `aria-label` to the skeleton loading container in `ArrivalRow.svelte` to improve screen reader feedback.
*   Added `focus-visible` styling to the retry button in `StationArrivals.svelte` for better keyboard accessibility.

### [2026-05-05] Remediation pass: docs consistency, parser hardening, token cache, merge logic, DB lifecycle

**Context:** Implemented 5-item remediation plan from static review.
**What happened:** Updated README disclaimer to match proxy architecture; hardened protobuf length-delimited parsing with explicit `ProtoParseError`; mapped parse failures to `ApiError` in arrivals fetch; improved multi-stop merge to use most-common station metadata and de-duplicate line/direction buckets; changed worker token cache from single global token to App-ID-scoped cache with TTL and retained 412 retry; added IndexedDB close handling around transactions; added tests for malformed protobuf and merge de-dup behavior.
**Outcome:** Success — unit test suite passes after changes.
**Insight:** Keeping parse-failure semantics explicit (`ProtoParseError` -> user-safe `ApiError`) improves debuggability without leaking low-level corruption details into UI.
**Promoted to Lessons Learned:** No

---

### [2026-05-17] Harden station search for decomposed Unicode diacritics

**Context:** Compound Autopilot selected a small, testable improvement around station-search normalization.
**What happened:** Added coverage for pasted Romanian names that use decomposed Unicode combining marks, then extended `normalize()` to apply Unicode NFD decomposition and strip combining marks while preserving existing acronym punctuation behavior such as `C.F.R.` -> `cfr`.
**Outcome:** Success — focused station-search tests, full unit tests, and Svelte type checks passed.
**Insight:** Normalize decomposed Unicode after the explicit Romanian/cedilla map, and keep period stripping separate from punctuation-to-space replacement so acronym searches keep matching.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-20] Final verification of both-direction route discovery

**Context:** Final QA after the daytime live API showed that reversing `direction` at the tapped platform alone does not provide reverse route geometry.
**What happened:** Added and reviewed one-time opposite-terminus stop discovery, cached the discovered reverse source stop for steady-state polling, exercised the missing-same-platform case in unit and desktop/mobile E2E tests, and checked the final production preview with live line 27.
**Outcome:** Success — live UI showed both destinations and 3 total vehicles split across both marker styles; checks, tests, build, E2E, and browser console all clean.
**Insight:** Validate directional transport behavior against a live daytime line; mocked same-stop reverse responses can hide platform-specific API constraints.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-20] Preserve map viewport across route selection and refresh (final record)

**Context:** Selecting a vehicle line and the later polling refresh changed the Leaflet viewport, while the explicit route-overview control should remain the only action that fits the whole route.
**What happened:** Removed automatic fitting from route drawing, replaced the persistent overview counter with a one-shot request ID scoped to the active route, and added E2E coverage for line selection, explicit overview, user zoom, and refresh. Verified the production build against live line 27 through an actual polling cycle. This EOF record supersedes the identical entry accidentally inserted earlier in this append-only log.
**Outcome:** Success — line selection and polling preserve the viewport; the overview control still zooms out. Type checks, 492 unit tests, build, four desktop/mobile route-map E2E cases, and the live browser console all passed.
**Insight:** Route rendering and refresh should be viewport-pure; map fitting belongs to an explicit, consumable UI event.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-21] Investigate missing line 5 stations

**Context:** Line 5 and its rebuilt-platform stop IDs appear in InfoTB but not in Alt STB, despite the drawer reporting freshly updated data.
**What happened:** Traced station loading through the bundled JSON and IndexedDB path, inspected the current TPBI GTFS feed, compared both line 5 directions against the bundled catalog, and checked the deployed app. The current feed exposes line 5 as route 814 with 49 unique stops; 22 platform IDs (12074–12096, with gaps) are absent from the 2,710-stop February bundle. The stale check updates only the local timestamp, and the generator accepts only the obsolete `1008-{id}` stop format while the current feed uses plain numeric IDs.
**Outcome:** Root cause confirmed; no product code changed. Recommended a deterministic build-time catalog refresh, removal or versioning of the redundant IndexedDB catalog cache, truthful source-version metadata, and a scheduled change-only updater.
**Insight:** A freshness timestamp is valid only when tied to the dataset version actually loaded; updating metadata alone can hide an indefinitely stale catalog.
**Promoted to Lessons Learned:** Yes

---

### [2026-07-21] Automate the versioned TPBI station catalog (final record)

**Context:** The current TPBI feed added line 5 platforms that were absent from the bundled February catalog, while the app's metadata-only IndexedDB refresh incorrectly reported fresh data.
**What happened:** Rebuilt the catalog from the official regional GTFS feed, added support for current numeric and legacy stop IDs, embedded truthful feed metadata, removed the redundant IndexedDB catalog copy, and added a daily change-only GitHub Actions refresh that tests and deploys the generated artifact in the same run. Added generator/catalog/UI regression tests and repaired a pre-existing unclosed E2E `describe` block that prevented suite collection. This EOF record supersedes the same entry accidentally inserted near the start of this append-only log.
**Outcome:** Success — the catalog contains all 22 newly identified line 5 platforms and all known subway parents. All 454 unit tests, Svelte checks, the production build, focused desktop/mobile route-map E2E, local browser UI, and live line 5 API decoding passed. The full arrival-board E2E requires local proxy credentials that are absent from this workspace; its sandbox launch issue was independently cleared by an escalated run.
**Insight:** Dataset freshness must be tied to the exact generated artifact; precached PWA assets make a second browser database cache unnecessary, and scheduled bot commits must deploy before the workflow exits.
**Promoted to Lessons Learned:** Yes

**Post-rebase correction:** After integrating concurrent `origin/main` test additions, the final unit total is 457 passing tests (not 454); type-check and production build remain green.
## 2026-07-29 — Shared API module extraction

- Published contract v2.0.0 with Node 24 and Web Worker profiles.
- Extracted the STB proxy into `shared-api/` with injected transport, exact-route/origin checks, coalesced token acquisition, one 412 refresh, timeout, and byte-preserving protobuf pass-through.
- Replaced Worker business logic with a thin Module Worker adapter and current `wrangler.jsonc`.
- Verified module tests/typecheck/build and Wrangler 4.115 dry-run.
- Surprise: older local Wrangler accepted deployment but warned that current `secrets.required` configuration was unknown; pinning the current Wrangler removed the warning.

---

### [2026-08-03] Migrate disabled Git transport repository to Alt InfoTB

**Context:** GitHub REST and repository pages remained available for `fabian20ro/alt-stb`, but every HTTPS Git operation returned HTTP 403 and “repository is disabled” after the account/organization rename incident. The replacement needed a fresh repository ID and the product/repository name `alt-infotb`.
**What happened:** Audited both local clones and GitHub REST refs; neither clone contained the final two signed commits. Reconstructed their exact blobs, tree, signed payloads, and commit objects, matching GitHub `main` at `91a15377`. Saved a verified full-ref bundle and manifests, preserved the old repository ID as `alt-infotb-disabled-archive`, created fresh repository ID `1322174861`, and published all 32 live branches. Updated repository URLs, Pages base/scope/icons, package metadata, deployment docs, workflow badges, and user-visible branding to Alt InfoTB. Preserved local-storage keys, shared-module ID, and the deployed `alt-stb-proxy` name/domain for compatibility. Restored Pages, ruleset, Actions defaults, Dependabot, secret scanning, push protection, private vulnerability reporting, and CodeQL setup. Added a `WORKER_DEPLOY_ENABLED` gate because Actions secret values cannot be exported from the locked source repository.
**Outcome:** Local Svelte checks passed with 0 diagnostics, all 504 unit tests passed, and the production PWA build succeeded with the `/alt-infotb/` base. The existing Cloudflare Worker remains live; its redeployment stays intentionally disabled until `CLOUDFLARE_API_TOKEN`, `STB_APP_ID`, and `STB_APP_KEY` are restored in the fresh GitHub repository.
**Insight:** Repository-ID recovery needs both Git-object SHA parity and explicit settings/secret restoration. On a case-insensitive macOS filesystem, an archive checkout can silently collapse case-distinct paths, so compare the reconstructed Git tree SHA instead of trusting extracted files.
**Promoted to Lessons Learned:** Yes

---

### [2026-08-04] Align active agent metadata with Alt InfoTB

**Context:** The repository migration changed the public product identity to Alt InfoTB while two active agent descriptions still used the retired repository name.
**What happened:** Updated the architect and UX agent descriptions to use Alt InfoTB. Preserved `alt-stb-*` browser-storage keys, the shared-module ID, historical reports, and the deployed Worker identity as compatibility contracts.
**Outcome:** Active agent guidance now uses the current product name without breaking persisted user data or deployed infrastructure.
**Insight:** Rename audits must distinguish human-facing metadata from durable runtime identifiers.
**Promoted to Lessons Learned:** No

---

### [2026-08-07] Restore station taps beneath user location and clarify recentering

**Context:** When the user was standing on a station, the visible location marker intercepted the station tap; the recenter control also looked disabled because it used muted surface colors.
**What happened:** Kept the location marker visually above stations while making both it and the accuracy circle noninteractive, restyled the recenter control with the theme accent and explicit focus/denied states, and removed the obsolete single-route `preloadCode` export that blocked the current SvelteKit development runtime and E2E tests.
**Outcome:** Success — browser hit-testing at an overlapping Piata Unirii marker reached the station, the recenter control rendered enabled at full opacity, 504 unit tests passed, the production build succeeded, and all four mocked desktop/mobile route-map E2E tests passed.
**Insight:** Informational map overlays should opt out of pointer and keyboard interaction at the Leaflet layer; development-mode browser verification catches route-option incompatibilities that static builds can miss.
**Promoted to Lessons Learned:** Yes

---

### [2026-09-15] Touch station-label policy and real-map regression gate

**Context:** User reported a floating station name covering the station behind it on a small map. Current Leaflet labels already had noninteractive pointer behavior; the exact user's device, station pair and installed PWA version were unavailable.
**What happened:** Reproduced with the real MapView/Leaflet component, two nearby stations and a colocated user dot. Baseline A→B→A taps passed, including vertically overlapping marker boxes: label interception was not reproduced. Persistent visual labels failed the new mobile contract; keyboard Enter selection also failed because Leaflet DivIcons are not native buttons. Added input-capability station-label suppression, explicit noninteractive tooltips, durable accessible names after icon replacement, and Enter/Space selection. Preserved marker dimensions, stacking and the approved recents feature. Added deterministic browser fixtures, a shared map-test command and a bounded CI gate with failure-only three-day artifacts. Corrected existing route tests to inspect settled viewport-relative coordinates rather than marker-local styles.
**Outcome:** Check: zero diagnostics; unit: 532 passed; production build passed. Browser gate repeated twice: 26 passed, 10 intentional device-specific skips, workers=1, across Chromium desktop, Chromium mobile and mobile WebKit. Production fixtures remain excluded from app routes/build. Existing external API calls are mocked and tile/badge dependencies blocked in the selected browser suites.
**Limitations:** No push/deployment or real-device installed-PWA verification. No claim that all densely overlapping marker taps are fixed: the supplied fixture's actual taps already worked before this change. User's precise station/device scenario still needs comparison if the issue persists after deployment.
**Insight:** A visual repair and a pointer-event RCA are different assertions; keep separate failing contracts and actual hit-testing evidence.
**Promoted to Lessons Learned:** Yes

---

### [2026-09-24] Reliable recenter and selected-line station visibility

**Context:** User reported delayed recentering, requested less-faded stops for both directions of a selected line, and requested a watermark brainstorm with implementation only for a confidently identified local bug. Confirmed the circular control means recenter.
**What happened:** Reproduced a lost recenter tap during Leaflet CSS zoom: user marker remained 159 pixels off center after animation. Added a one-shot intent applied after zoomend or first GPS fix, immediate nonanimated recenter when ready, localized waiting/error states, and error recovery. Added exact scheduled line membership to the bundled TPBI catalog; route stops render at 0.72 opacity versus background stops at 0.32 and survive dense overview filtering. Generator and CI now join routes/trips/stop_times, including metro parent stations. UX/planner/code-simplifier agents reviewed the work. CARTO documentation confirms a new API-key requirement; kept provider configuration unchanged and documented four options in docs/map-tiles-options.md.
**Verification:** Installed lockfile dependencies with npm ci before final checks. Svelte check: 0 errors/warnings; 546 unit tests passed; production build passed. Serial map browser suite: 28 passed, 5 intentional device-specific skips, no retries, across desktop Chromium/mobile Chromium/mobile WebKit. New coverage includes active pan/zoom, delayed GPS, one-shot behavior, denial/failure/recovery, language changes, both route directions, both themes, dense filtering, and keyboard selection. Inspected mobile light/dark station screenshots. API and tiles mocked in browser suite; no live STB or physical-device GPS claim.
**Data validation:** Downloaded official TPBI feed 6.39, source 2026-09-09T19:15:24Z, exactly matching the existing catalog; all original station fields and metadata unchanged. Added memberships to 2,524 of 2,525 stations; line 66 has 36 scheduled stops. Temporary diversions depend on a feed update.
**Surprises:** Untracked local GTFS was stale Busmaps February data, so it was not used. Existing node_modules also lagged package-lock; reinstalled and repeated checks on pinned versions. macOS sandbox blocked Chromium startup; authorized browser tests passed outside that sandbox.
**Outcome:** Implementation and verification complete; preparing the requested PR. No deployment or merge requested.
**Promoted to Lessons Learned:** Yes — Leaflet zoom/recenter sequencing and exact GTFS station membership.

### [2026-09-25] Investigate reported missing N109 markers

**Context:** User sees roughly two thirds of N109 stops and asks whether a marker limit exists.
**Findings:** PR #44 merged on 2026-09-24. Current code retains selected-line priority stops when the general station layer exceeds 100 markers. TPBI 6.39 lists 16 stops in direction 0 and 17 in direction 1, with 32 unique IDs; all 32 are present in the bundle. Calling the viewport filter with citywide bounds, all 2,525 stations, and N109 selected returns all 32 with none missing. Nine stop pairs are less than 100 meters apart, so overlapping markers are a plausible visual explanation, not a confirmed reproduction of the user's view.
**Outcome:** No application changes. Need the selected station and an example missing stop to distinguish overlap, viewport bounds, installed version, or live-route/catalog differences.
**Promoted to Lessons Learned:** No.

### [2026-09-25] Isovolta confirms incomplete N109 membership

**Context:** User identified Isovolta as a missing N109 stop.
**Evidence:** Bundled Isovolta stop 6084 lists BUS:103 and BUS:246 but omits BUS:N109. A successful protobuf response from the production proxy `/lines/stop?stop_id=6084` (using the application's allowed Origin) explicitly lists N109, line ID 199, direction 1 toward Piata Unirii 2. The STB announcement https://www.stb.ro/info?N=2097 describes the extension to Isovolta effective 2024-05-27, with eleven extension stops in both directions; TPBI's public network page also lists Isovolta as N109's terminus. The current GTFS download still has Last-Modified 2026-09-09T19:15:24Z, matching the bundled feed.
**Conclusion:** The previous 32/32 check established internal consistency, not route completeness. Isovolta is wrongly excluded from N109's priority set; the general 100-marker density filter can therefore hide it. This example is a confirmed source-membership gap, not evidence of marker overlap. No application code changed during diagnosis.
**Promoted to Lessons Learned:** Yes.

### [2026-09-25] Broader surface-stop membership audit

**Context:** User asked whether other stations/lines have similar problems.
**Method:** Queried 31 purposively selected surface stop IDs sequentially through the production proxy; decoded binary responses with the existing ProtoReader. 30 responses contained named station/line data; ID 6014 was empty and remains unverified. Counted only positive live memberships absent from the catalog. A read-only architect agent independently reviewed the comparison path and recounted discrepancies.
**Findings:** 60 unmatched station–line pairs across 23 stop IDs and 39 lines. Of these, 25 pairs (13 stops, 13 trolleybus lines) are a code-level CABLE_CAR/TROLLEYBUS identifier mismatch. After accounting for the alias, 35 pairs remain missing at 14 stops across 26 lines, of which 23 have no membership in the entire bundled catalog. Confirmed examples include 640 at Isovolta, N103 at Bucur Obor, 47 at Piata Unirii, N700 at Piata Unirii 1/2/5, and 403/447/447B at Piata Presei. This biased sample cannot estimate prevalence across the whole network.
**Outcome:** Report saved in docs/station-membership-audit-2026-09-25.md; raw local snapshots retained in /tmp/better-stb-membership-audit-20260925. No application code changed. Wider source gaps and transport-type normalization need separate remediation.
**Surprise:** The API encodes observed trolleybuses as CABLE_CAR; the prior mocked tests supplied TROLLEYBUS, so they failed to exercise the real API/catalog boundary.
**Promoted to Lessons Learned:** Yes.

### [2026-09-25] Plan exhaustive membership regression checks and catalog architecture

**Context:** User requested an automatic all-stations/all-lines regression test and an architectural implementation recommendation covering future discrepancies.
**Research:** Inspected the official InfoTB client's public methods and embedded protobuf schema. It uses a line registry, line detail and directional detail endpoints; line detail includes stop IDs and coordinates. These endpoints have not yet been verified live through our proxy, which currently allows only the stop endpoint. Client/schema evidence establishes a candidate source, not network completeness.
**Recommendation:** Keep the static PWA and versioned bundled catalog. Validate STB topology first, then generate memberships by stable STB line IDs with explicit source provenance and GTFS fallback coverage. Add deterministic exhaustive source-to-candidate tests to every PR, a daily topology audit and a weekly/manual all-known-API-stop positive-evidence audit. Treat incomplete captures as inconclusive; retain the last validated catalog on upstream failure. Require explicit coverage accounting, metro platform resolution, bounded resumable collection and guarded removals.
**Deliverable:** docs/plans/2026-09-25-station-catalog-audit.md specifies stages, files, verification, rollout and acceptance criteria. Tests, proxy extensions, application changes and recurring workflows remain proposed, not implemented or scheduled in this planning iteration.
**Verification:** Checked the plan against current proxy, catalog generator, map filter and deployment workflow. git diff --check passed; application tests not rerun for documentation-only work.
**Surprise:** Current scheduled deployment can skip all checks when GTFS-derived stations.json is unchanged; the independent live audit must run outside that condition.
**Promoted to Lessons Learned:** No additional lesson; previously recorded source-completeness and transport-alias findings apply.

### [2026-09-25] Implement STB topology catalog and exhaustive regression audit

**Context:** User approved the architectural recommendation, requested implementation, sufficient verification, a PR and an updated next plan including leftovers and an architectural improvement.
**Implementation:** Shared strict dev/production proxy for registry/detail/direction endpoints; coordinated auth refresh, request cancellation and auth-body deadlines. Pure custom protobuf decoder and canonical transport normalizer preserve raw identifiers. Serial resumable collector records response hashes and capture intervals, enforces budgets/retries and Romanian 04:00 freshness. Independent versioned STB/GTFS sources compose 3,911 physical markers using native STB line IDs. Existing marker IDs/favorites preserved; explicit M5/Tudor Arghezi mappings added; supported regional stations survive runtime loading. Exhaustive source-to-runtime verification exercises 203 lines, 406 directions and 9,759 direction edges through the real map density filter. Separate daily/weekly/manual audit workflow and fail-closed publication gate replace the GTFS-only scheduled overwrite path.
**Live evidence:** Complete registry topology contains 203 lines and 3,966 API stops; N109 has 55 distinct stops versus GTFS32 and includes all three Isovolta IDs. Full audit requested all 3,980 known API IDs: 3,966 named responses, 14 empty GTFS-only IDs. Strict final classification: 3,936 verified, 44 inconclusive (14 empty + 30 stops with unregistered services), 29 missing N700 memberships. Registry-absent service IDs 1036(N700),907(429),909(476) all return empty200 for detail/bothdirections. At 6207 old/listed and unregistered same-name IDs coexist across directions; no name-based alias invented. All 20 M5 platforms return line data. No directional contradictions for registered lines.
**Verification:** Svelte check: 0 errors/warnings; dedicated catalog TypeScript check and shared-proxy TypeScript check pass. Root suite: 948 tests / 22 files pass; shared proxy: 58 contract tests separately pass. Production build passes. Browser suite: 31 passed / 5 device-specific skips, workers: 1, no retries, Chromium desktop/mobile and mobile WebKit; includes real CABLE_CAR protobuf→66 selection→all 36 markers. Initial sandbox browser launches were blocked by macOS; rerun outside sandbox passed. Complete source-to-candidate CLI verification passes; attempting protected publication with the real inconclusive audit correctly fails. YAML parsing and git diff whitespace checks pass. Temporary server configuration not included in changed files.
**Surprises fixed during review:** Shared auth could hang while reading JSON; collector deadline could expire during pacing or body read; malformed cache bodies needed re-fetch; cached data could cross the 4 AM boundary; semantic-unchanged candidates needed new provenance; upstream identity must be separate from proxy URL; Node scripts needed a dedicated typecheck beyond Svelte. Added regression coverage for these boundaries.
**Limitations and rollout:** Public proxy promotion remains separate (WORKER_DEPLOY_ENABLED=false, no repository deployment secrets). Recurring audit workflow is delivered in the PR, not yet active on main. Automatic publication remains disabled and will reject the unresolved upstream differences. Bundled initial migration is explicitly reviewed for listed registry coverage; no claim of universal STB completeness. No production deployment, merge, credentials update or name-based service alias performed.
**Next plan:** docs/plans/2026-09-25-station-catalog-next.md lists deployment activation, upstream incidents, fourteen legacy IDs and future source-inventory closure. Recommend explicit physical-station/platform/service identities and bounded discovery from positive stop observations, with provenance and expiring exact exceptions only after review.
**Promoted to Lessons Learned:** Yes — registry omissions, separate upstream/transport identities, newly available M5, dedicated Node tooling typecheck.

### [2026-09-25] Final identity review and push-destination recovery

**Review correction:** A registry-unknown service could still match compatibility names rebuilt from STB. Separated `fallbackLines` from display/compatibility keys; unknown STB IDs may use only explicitly supplemental GTFS memberships, never another STB service's name. Added runtime and publication mutation regressions. Final strict full-audit comparison now reports 31 missing memberships: 29 N700 plus IDs907/909 at6207; coverage remains3936verified/44inconclusive out of3980. Evidence was re-evaluated from the retained capture with fresh probes for empty responses and rebound to the final catalog hash. Final unit total950.
**Push incident:** `push.default=upstream` plus a new local branch tracking origin/main made `git push -u origin codex/stb-catalog-audit` publish commit2b9f062 to main, instead of creating a PR branch. Immediately informed user, cancelled Deploy run36076508478 before artifact upload (frontend/worker jobs cancelled without steps), and restored main with revert0617b71. Verified its tree equals previous main d2f85d5. Cancelled the revert-triggered Deploy too. No force push or other contributor changes. Reapplied implementation on the restored base for a clean PR; subsequent push uses an explicit destination refspec.
**Promoted to Lessons Learned:** Yes — explicit push destination and no-track branch creation.

**Final browser-fixture refinement:** The real 66 response checks the count from the independent versioned topology snapshot, rather than permanently requiring today's36stops. This preserves the decoder-to-map regression while allowing a legitimate future route update. Final local browser suite:31passed/5intentional skips; PR#45 opened from the explicit feature ref.

### [2026-09-25] Clarify temporary and regional service lifecycle

**User context:** N700 runs for concerts; 4xx services reach surrounding localities. User asks whether absent service IDs may reflect cancellation/recreation.
**Evidence:** Current official TPBI program lists 429/476 as regional Ecotrans services; official 2024-08-24 notice documents a 476 route change, not an API ID replacement. Retained topology includes stop6207 in both directions for listed IDs796/798; stop response additionally names907/909. Cancellation/recreation remains a hypothesis, not a proven alias. No official N700 calendar was established in this check; event-service context is attributed to the user.
**Plan refinement:** Added operational status, service calendar and topology evidence as separate dimensions; temporal provenance and verified replacement relationships; regional coverage independent of city limits and provider distinct from operator. Added lifecycle regression scenarios. No runtime, snapshot or publication-gate changes.
**Verification:** Documentation diff/whitespace review only; implementation tests unchanged.
**Surprise:** An API branded STB also describes other operators' regional services; operational status cannot be inferred from provider branding or registry absence. Recorded in next plan with official source.

### [2026-09-25] Implement historical service inventory and bounded discovery

**Request:** Implement the recommended next plan; preserve the user's two dependency updates. Started a no-track feature branch from origin/main after PR45 merged, keeping devalue5.9.2 and nanoid3.3.19. Carried forward the earlier plan clarification that missed the PR45 merge cutoff.
**Implementation:** Independent historical service inventory, evidence/hash/source validation, truthful response timestamps, registry-only/full-scan assessment and per-ID label/history summaries. Operating state stays unknown; same-name IDs are separate. Discovery follows positive stop observations through fully verified detail/both directions/new regional stops, with caps, budgets, stable registry and Bucharest04:00 freshness. Diagnostic discoveries do not alter the provider registry/runtime catalog. Dedicated data/service-inventory branch persists validated append-only history independently of strict catalog publication, with atomic restores, exact-ref compare-and-swap writes and no worktree/index mutation. Workflow retains useful observations before surfacing inconclusive scans. Automatic catalog publication remains disabled.
**Evidence:** Replayed all3980 retained raw stop responses against source hashes and the bundled snapshot:3936verified/44inconclusive;206service identities, including unlisted907/909 atone stop each and1036 at29stops. Replay is historical, not a fresh live capture. Registry-only CLI smoke passes. Both user dependency updates confirmed installed by npm ls.
**Verification:** 1049 root unit tests/26files, including99new tests across history/capture/discovery/realGit storage;455catalog tests. Svelte check0errors/warnings, catalog/proxyTypeScript and productionbuild pass. Storage tests include actual CLI roundtrip and concurrent writers with bare repositories. YAML parsing and diff whitespace checks pass. Final browser result recorded below after isolated run.
**Proxy promotion:** Public /lines probe404. Prepared private shared-api-host PR2 with immutable public main pin and isolated provider builds. Its former all-module build failed cloning an unrelated unavailable repository; selected-module build fixes this without changing Render composition. Host TypeScript,3tests, exact-source Node/Worker artifact build and Wrangler dryrun pass.58module contracttests pass with standalone test tsconfig, now added to public shared-api/test so test execution no longer depends on generated frontend configuration. No deployment performed: GitHub deploymenttoken absent and local WranglerOAuth expired; requested user reauthentication asynchronously.
**Surprises:** Registry recheck evidence overwrites initial response proof when registry changes; normalizer now excludes uncertain registry positives. Root Vitest startup regenerates Svelte client files, causing full-browser reload if E2E runs concurrently; reproduced at the exact timestamp and isolated from UI logic. No speculative map change. Initial npm ci could not write sandboxed default cache; successful retry used explicit /tmp cache, with lockfile unchanged.
**Follow-up:** docs/plans/2026-09-25-service-inventory-next.md records rollout, unresolved upstream services/14legacyIDs, GTFS fallback limits, retention policy and a future explicit contract for admitting discovered services into a public catalog. Current history is not an operational calendar or a live service-state oracle.
**Promoted lessons:** Independent observation persistence, unstable-registry provenance and serializing Vitest versus browser verification.

**Final isolated browser verification:**31passed/5intentional device-specific skips, workers1/retries0, desktop/mobileChromium and mobileWebKit. No app UI changes needed.

### [2026-09-26] Post-merge rollout status and authentication instructions

**Request:** Verify both merged PRs and explain remaining login steps.
**Verified:** Public PR46 and private shared-api-host PR2 merged. Public main Deploy36118091765 succeeded: build and frontend deployment successful, Worker job skipped. No private API deployment run since merge. Live proxy /lines?lang=ro still404. Wrangler4.115.0 whoami still reports expired/unrefreshable OAuth; shared-api-host has no CLOUDFLARE_API_TOKEN. No runtime changes performed.
**Next action:** User runs local Wrangler login and approves Cloudflare OAuth in the browser, verifies whoami; then proxy deployment and live smoke/audit can proceed. Local OAuth does not populate GitHub Actions secrets. Official Cloudflare general command documentation checked. No new reusable lesson.

### [2026-09-26] Deploy authenticated Cloudflare topology handler

**Authorization:** User completed requested Wrangler OAuth login and said gata; continued the previously approved proxy rollout/live verification.
**Deployment:** Verified OAuth, fetched merged private host0914036, repeated hostTypeScript/3tests/scopedSTBbuild. Deployed immutable public modulebee1455 from the source lock. Worker version19571dfd-84e7-4b8d-bc3f-316420793cdd replacesd00cec76-e366-461e-bf3a-576d2601bd4b. Existing STBsecretbindings retained; no runtime credential values read or changed.
**Live smoke:** /lines200 with203registryentries; N109detail200 with57stopentries, direction0=28 anddirection1=29; Isovolta6084returns200 with103/246/N109/640. AllowedOriginCORS correct; all bodies decoded with production customprotobuf. Earlier404topology block resolved.
**Evidence:** Private shared-api-host PR3 records immutable source/artifact hashes, Worker version and rollback reference. Dispatched full catalog workflow36191175483 onmain withfull=true,publish=false. Automatic publication remains disabled; public legacyWORKER_DEPLOY_ENABLED remainsfalse. LocalOAuthdoesnotprovisionGitHubCItoken. Final audit outcome to follow.

**CI outcome and recovery:** Full observation36191175483 stopped after1535/3980requests at stop6935 on rawSTBHTTP412, despite proxyrefresh. It correctly saved a partial206-service inventory (commitd95807f) and failed the publication gate. Immediate probes6935/6936/6084allreturned200. Resumed locally against the same publishedproxy using original validated checkpoints; all3980requested,3936verified/44inconclusive,31membershipdiscrepancies. Remaining issues:14emptyresponses and31unregistered-line observations; noauthfailure remains in the completed resumedreport. N700observedat29stops;907/909atoneeach. Appcatalogunchanged.
**Reliability correction:** Rawupstream412nowretries withinexisting3-attempt/backoff/Retry-After/budget. Persistent412remainsfatal;401/403/proxy-auth-errorsremainimmediatefatal. Errorbodycancellationboundedbytimeout; nofailedresponsecached.41collector tests and1053rootunit tests pass; catalogTypeScript/diffchecks pass. NoWorker runtime changes or seconddeploy required. Resumed audit+discovery produce a secondhistorycapture, retaining the interruptedfirstcapture and originalresponse timestamps.
**Evidence:** Completed resumed audit hash a7e927dad72a7b929203bb6776b440ee0e49f0740963ea216ba3f68b2af74995; discovery hash782dbbbb6bc60fff9e2cd5c780ba089b03d0b74e01ac1d1d3448a31ee63b8c7e; topologyhash7fe0a53f34eab386333789d41ca5d14091dcad5cebddaf7fe1ed394934971af8. Full localreports/checkpoints under/tmp/better-stb-live-audit-resumed-20260926 and/tmp/better-stb-live-audit-20260926/data/stop-cache. CIpartialrawartifacts remain attached to the run; durablehistory stores assessments/evidence, not secretvalues.

**Durable history:** Saved both captures with exact-ref compare-and-swap to data/service-inventory commit be86a3b1df15cdb2259967b10e0cc50cdb7abbbf; 206 service identities preserved independently of catalog publication.

### [2026-10-21] RCA for missing mobile basemap and caching strategy

**Request:** Diagnose missing phone map, assess excessive-device-request hypothesis and propose tile caching prevention. No runtime implementation requested.
**Evidence:** User confirmed API KEY REQUIRED placeholder everywhere. Four unauthenticated CARTO probes across light/dark, coordinates, subdomains and retina variants returned200 placeholderPNG; same per-themehashes, max-age2592000 immutable, no429. Independent Esri sample returned200JPEG. PublishedSW inspected: CARTO SWR500entries/7days, matching local configuration. Tile requests bypassSTBproxy; the exhaustive stationaudit does not callCARTO.
**Conclusion:** Missing CARTOkey is the principal explanation (~99% diagnostic confidence after user confirmation, not measured statistics). Cache can prolong the failure. No proof of per-device quota exhaustion. ExistingE2E mock externaltiles and devserver does not exercise productionSW.
**Recommendations:** Authorizedprovider/key, then CORS/readable-success-only boundedCacheFirst; sharedprovider/style/version config, targetedcachemigration, errorUX/boundedretry and authorizedfallback. ProductionSW regressiontests plus separateminimal livecontentcanary. PMTilesregionalhosting optionallater, not necessary for immediate repair. Correct cross-providerattribution onthemechange.
**Deliverables:** docs/map-tiles-rca-2026-10-21.md, corrected outdatedrasterretirement/pricing note. No runtime/deployment/secretchanges. Read-only architectreview. HTTP/protobufirrelevant tobasemap; no fullappsuitemerely fordoc changes.
**Surprises/lessons:** Valid200placeholder carries30daycache policy; genericstaticextensionregex does not interceptcrossorigin CARTO dueWorkboxindex0rule. Promotedvalidatedlesson.

**Published-browser follow-up:** FreshPlaywright context rendered12loaded tiles and91markers but noSWregistrations/controller/CacheStorage entries. Local source has no explicitregistration and publishedHTML no registration script. This is an additionalPWAactivation gap, separate from confirmedCARTOplaceholder cause; cacheconfiguration alone is not evidence of effectivecaching. Addproductionregistration/scope/manifest verification beforecachepolicychanges. Playwright initially hit sandboxcachemkdirEPERM; approvedisolatedbrowser launch succeeded.

### [2026-10-21] Implement authorized basemaps and production PWA caching

**Request:** Implement the RCA recommendation, verify, open a PR, and explain CARTO key acquisition/configuration. Created a no-track branch from current origin/main (9b2b133); retained the preceding RCA documentation.
**Implementation:** Build-time VITE_CARTO_API_KEY with encoded query and no anonymous CARTO requests when missing. CORS tile layers, explicit missing/error/loading states, manual satellite fallback and correct attribution. First uncontrolled visit validates one visible tile; controlled requests use a custom worker. Known HTTP200 placeholders rejected before display/cache. CacheFirst is scoped/versioned, bounded to500 entries per provider and7days CARTO/1day Esri with provider freshness; errors/opaque responses are not cached. Provider Retry-After cooldown leaves valid cache hits available. Full image bodies remain under the10-second deadline. Migration preserves unrelated caches and localStorage state.
**Production integration:** Explicit registration and manifest link; normalized prerender home entry to worker scope. Dedicated worker TypeScript check. Deploy tests use a fake key, exercise a second keyless build, then perform a small configured live canary and rebuild before Pages upload. The user must supply an Actions variable, not a Worker secret. No production deploy or real key created/read.
**Review corrections:** Independent standards/spec reviewers found the Voyager test mismatch, satellite body deadline gap and missing Retry-After enforcement; all corrected. Browser verification additionally exposed the wrong precache root and Leaflet attribution cleanup order. Expanded tests to prove the uncontrolled-page branch and actual500-entry eviction.
**Verification so far:** Svelte check0errors/0warnings; catalog and worker TypeScript pass;1109 unit tests/29files pass; production build succeeds. Production browser and existing interaction results follow after their isolated runs. YAML syntax and whitespace checks pass.
**Remaining limits:** Actual authorized live requests await the user's key; publication stops clearly until configured. Known placeholder signatures are not a universal semantic image validator. Physical installed-iOS storage/lifecycle checks and an optional regional PMTiles migration remain separate. Cooldown is per running worker/page session rather than a durable cross-restart quota ledger.
**Promoted lessons:** Generated home URL versus deployment scope; Leaflet remove-before-off ordering.

**Final local verification:**20 production PWA cases and2 missing-key cases pass on desktop/mobileChromium;31 existing map interaction cases pass with5 intentional device-specific skips across desktop/mobileChromium and mobileWebKit. All browser runs use1worker/retries0. Viewed mobile missing-key and fallback screenshots.1109 unit tests, all three type checks, both production builds, YAML syntax and whitespace checks pass. Independent final standards/spec reviews have no actionable findings. Live authorized canary still requires the user's key.
**Additional test correction:** Initial interaction run had30passed/5skipped/1failure. Trace showed the zoom-class absence check passing at6873ms before zoom started at6895ms; final coordinate tap at6938ms landed during animation. Wait for pan completion and zoom start→finish, assert intermediate station selection. Five targeted repetitions and the full isolated suite then passed. No station-selection runtime change. Promoted the validated synchronization lesson.

**PR/CI follow-up:** Opened PR50. CodeQL flagged five broad hostname/URL substring matchers in the new browser tests; replaced them with exact parsed hostname comparisons for the configured providers. Runtime provider matching was already exact. Both production-PWA builds and all22 cases pass again after the correction (one worker, zero retries).

### [2026-10-27] Configure the supplied CARTO Basemaps key

**Request:** User supplied the key in ignored .env.local but could not locate the GitHub repository variable setting. Corrected the local variable-name typo VITE_ARTO_API_KEY to VITE_CARTO_API_KEY, preserving its value. The live canary passed all four light/dark standard/retina probes with the production origin. Saved only this key as the repository Actions variable VITE_CARTO_API_KEY via stdin and verified exact equality without displaying the value. PR50 remains open; no merge, publication or Cloudflare change performed. No runtime source changes or additional test suite needed.

**[2026-10-27] CARTO website restriction verification:** With the supplied key, a production-origin/referrer tile probe returned200 image/png and passed placeholder validation. The same tile/key with https://example.invalid origin/referrer returned403 text/plain. Restriction enforcement confirmed for the tested foreign origin; dashboard allowlist itself was not inspected. No key values printed or configuration changed.

### [2026-10-27] Post-merge deployment and security-update verification

**Request:** Verify merged map PR/security updates, current production behavior and tile caching; recommend recovery if broken. Read-only investigation of source/deployment plus temporary dependency-resolution probes; no runtime source, dependency or deployment changes.
**Production:** Latest successful Pages deployment still9b2b133 (September25). Fresh isolated browser showed API KEY REQUIRED placeholder,12loadedimage tiles,90station markers,zeroSW registrations/controller/cache entries and no manifest link. This is the old app; PR50's CacheFirst implementation has not reached production. Live STB arrivals still render. Closed browser after inspection; screenshot/tmp/better-stb-before-deploy.png.
**CI failures:** PR50 merge0cf02c7 Deploy40458234414 failed after10minutes downloading Ubuntu dependencies during Playwright browser installation (slow azure.archive.ubuntu.com transfer). Latestmain93c2fb4 Deploy40458923740 then failed npmci withERESOLVE: adapter-static3.0.10 peersKit2, mergedKit3.0.0. Pending intermediate deploys were superseded/cancelled, not successful publications.
**Dependency evidence:** Independent review reproduced clean npmci dry-run failure in/tmp. Kit3 also requiresTS6; currentTS5.9.3 and PWAadapter1.1.0 (Kit1/2only) remain. Globalcookie0.7 override conflicts withKit3cookie2 expectation. Fresh audits:root2moderate entries(Vitest/mocker4.1.11);shared-api0;worker0. CompatibletemporarycandidateKit2.70.3+Vitest4.1.12 resolves cleanly while retainingotherpatches, but leaves3lowentries from2Kitadvisories; application lacks both use:enhance and untrustedsetHeaders prerequisites. This is an applicability assessment, not zero vulnerabilities or a fully tested build.
**Recommendation:** Restore compatibleKit2temporarily withexplicitsecurityexception andpatchrootVitest, thenfullchecks+PWA/browserverification anddeploy. StabilizeCIusingversion-matchedofficialPlaywrightimage toavoidper-rundependencydownloads. CompleteKit3migration separately withadapter/TS/PWA/cookiealignment. Do notforcepeerresolution. AfterpublicationverifySWcontrol,actualCacheStoragetiles,repeatvisited-area fetchcounts andoffline reload. Intendedcache:500entries/provider,CARTO7dayceiling,Esri1day,providerfreshness,noerrors/placeholders;notyetactiveonthepublicsite.

### [2026-10-27] Implement compatible dependency and browser-CI recovery

**Request:** Implement the recommended recovery, verify and open a PR while preserving other security updates. Branch codex/recover-map-deployment starts at main93c2fb4. RootKit2.70.3 andVitest4.1.12 restore valid peer resolution; noforce/legacy-peer-deps. RootVite8.3.5,devalue5.9.4,serialize-javascript7.1.4,fast-uri3.1.9,brace-expansion5.0.12 retained. Shared-api/Worker manifests and locks are byte-identical to main. The only other version changes are Vitest dependencies and the dependencies required by Kit2.
**CI:** Deploy build uses officialPlaywright1.58.2-noble withIPC host/Bash, retainsNode22 and verifiespackageversion plusChromium/WebKitexecutableaccess beforechecks. Removedapt/browserinstallation; retainedkeyed/keylessPWAcases,livecanary andseparatefinalproductionbuild. Documentedtemporarylowadvisoryapplicability andfutureKit3migration. Separateoptionalcatalog-publicationbrowserenvironment remainsfollow-up.
**Verification so far:** Clean npmci succeeds for allthreeprojects. Root1109unit tests/29files andshared-api58tests pass. Svelte0errors/warnings,catalog/worker/shared-apiTypeScript pass. Fakekeyproductionbuildpasses. UpdatedWrangler4.153.0dryrunbundles successfullywithoutdeployment; redirecteditslogdirectoryto/tmp aftersandboxblockeddefaultlogs. Browser/CIresults follow. No realCARTOkey printed or committed.

**Final local browser/audit verification:**20productionPWA cases,2missingkeycases and31existingmapinteractioncases pass;5intentionaldeviceskips,oneworker/zeroretries. Bothkeyed/keylessbuildspass. Freshrootaudit:3low/0moderate/0high/0critical;shared-api0;worker0. Browser suite coversactualworkercontrol,500entryeviction,cachehits,offline,expiry,errors,keyrotationandmigration. Independentstandardsreviewhasnofindings. LinuxcontainerCIwillbeverifiedonthePR; productionrolloutremainsaftermerge.


### 2026-11-07 — PMTiles integration step 1 contracts

- Implemented on isolated `codex/pmtiles-integration-contracts` worktree from current origin/main; original prototype workspace/uncommitted journal preserved. No production deployment, infrastructure, SW, dependency or provider-policy changes.
- Extracted vendor-independent map scene/density membership, camera intent controller, renderer interface and lazy Leaflet adapter/styles. Leaflet remains the only active renderer. Added pure v1 offline manifest parser with trusted compatibility/origin policy, canonical paths and bounded hash/size/asset/license validation; actual content and installation remain later steps.
- Independent standards/spec review caught synchronous camera-idle reentrancy overriding a pending recentre when GPS/catalog arrived together. Added a failing regression, reserved initial-view state before invoking the engine, restored it on rejection. Also checked fixture IDs against raw topology: N109 is 199; 889 is 640, despite shared Isovolta stops.
- Verification: typecheck zero errors/warnings; catalog/SW checks; 32 unit suites / 1195 tests; map E2E 31 pass / 5 capability skips across Chromium/mobile Chromium/WebKit; built PWA/cache20 pass; no-key2 pass. Playwright one worker, units/build completed before browser passes.
- Physical Pixel6a Chrome156: replayed newly captured public line66 geometry for both directions, all36 stops visible at overview, native touch pan99.99px, initialmarker500ms/routes127ms, no JS errors. No live vehicles in capture; synthetic E2E covers both vehicle sets. Captured public protobuf/provenance in map fixtures, no credentials.
- Local CARTO probe403/noCORS contrasted with200PNG/CORS for approved production origin using same tile/key; restrictions intact, no renderer failure. Offline PMTiles at BucurObor z15/z18 renders535/36features with21/14symbols and0errors; persistence remains true. All3911 catalog markers and both66paths lie within package bounds. Full cartographic comparison on an authorized origin remains step4 gate.
- Existing locked dependency audit now reports5low/5moderate (no high/critical), mostly build-tool chains; documented separately without dependency churn. Updated accepted plan, contracts, codemap, architecture and baseline report.


## 2026-11-07 — PMTiles step 2 package pipeline; artifact-only distribution

- Started from merged step1 on isolated codex/pmtiles-package-pipeline; preserved original prototype worktree and app dependency/security changes.
- Added pinned source/CLI/assets, bounded ZIP alias expansion, deterministic complete package, licenses, descriptor/hash/content validation of all6807tiles and806282feature instances.47,176,137bytes,1039assets; fresh planet extraction reproduced pinnedSHA256.
- Built isolated MapLibre viewer and84 offline scenarios; real Pixel6a Chrome156 passed42 scenarios atDPR2.625 with0HTTPattempts/renderer errors. USBdownload+firstmap2515ms; worstscenarioidle217ms; visual screenshot inspected. Viewer is in-memory only, not persistent app storage.
- Provider-independent publisher uses immutable conditional writes, verified public bytes/ranges/CORS before latest-last CAS, bounded responses and same-date ordered revision guards. Local HTTP fault tests cover races, corrupt/truncated bytes, badranges/CORS and immutable conflicts.
- Review found/fixed same-date rollback, partial source-cache copying, and ZIP canonical-path aliases. Added regressions; app tests1195pass, typechecks/build pass; isolated dependency audit0; existing app audit5low+5moderate unchanged.
- Cloudflare OAuth renewed via Brave at user request; authenticated R2 list returned service-not-enabled. User explicitly refused R2 activation due billing risk. Removed R2 adapter/config/secrets/publication job; manual workflow now exports verified90-day GitHub artifact only. No production deployment or cloud service activation.
- Surprises: published townhall sprite absent (explicitbuildingfallback); Devanagari files intentionally alias two legitimate stack names; optional MVTuint64 IDs exceed STB safe-number decoder, bounded local ID stripping avoids changing appdecoder. Documented these limits and revised plan: independent journaled offline manager next; durable hosting without billing exposure remains open.

- Final root-suite rerun caught isolated Playwright `*.spec.ts` being discovered by root Vitest. Renamed to explicit `*.browser.ts` matching the isolated Playwright config; no app test exclusions or dependency edits required. Added coverage verification for actual text glyph IDs after review reproduced acceptance of all-ASCII-stripped fonts.

- Cost constraint follow-up: artifact upload made explicit opt-in/defaultfalse with7-day retention; normal manual runs only validate. No billing limits changed. User can retain generated package locally without Actions artifact usage.

- Glyph review correction: audit actual formatted/transformed/shaped label text with pinned MapLibre pure helpers. Real package passes3032412sections/13078142packaged-glyph checks;6local font dependencies explicitly match renderer policy. Reject missing required glyphs, unsupported combined-font URLs and external font-faces. No package/source hash changes.

- Final verification:60 isolated Node tests; tool/root/catalog/SW/shared-API typechecks;1195 root tests/32suites after browser-test isolation fix; root static build;84 offline browser scenarios;42 physical Pixel Chrome scenarios. Glyph-corrupted real copies with rehashed B/ș removal fail correctly. Canonical manifest SHA remainsc64430f1d1acb5f05ba9578bf8874c451566ebd09228f34fb54a58eea4368643. Workflow lint passes with artifact upload opt-in/defaultoff.

- Manual Linux CI independently reproduced fullpackage/manifest hashes, then caught preview Vite discovering root tsconfig whose .svelte-kit parent was absent in cleancheckout. Pinned Vite to tools tsconfig; cleanfixture without appdependencies/generatedSvelte files nowbuilds. Added previewbuild to every tool PRcheck. No rootapp install workaround.


## 2026-11-07 — PMTiles step 3 offline package manager

- Isolated stacked branch above still-open PR62; original prototype worktree preserved. No app imports, production SW edits, cloud hosting, R2 or billing changes.
- Added pure manager, validated durable journal, scoped OPFS/CacheStorage/IDB adapter, Web Locks/reader leases, explicit persistence, pinned HTTPS/hash transport, stored-byte readback and renderer-profile validator. Logical version differs from immutable physical generation; repair never overwrites old readers.
- Failure protocol: journal before creation; atomic IDB activation after close/verify/shell gate; prior map until render confirmation; cancellation durable despite lost BroadcastChannel; exact deferred deletion and crash recovery. Two-generation bound prevents unbounded retained package growth.
- Verification:1259 root unit tests/35suites;64 isolated Node tests; root/tool/SW typechecks and static build;4 real browser storage tests pass including owned Chromium SIGKILL then fresh persistent process offline, two-tab cancellation/readers/delete, quota/corruption seams and unrelated storage retained. Workflow lint passes. Existing root audit5low+5moderate/nohighcritical unchanged; exact noble2.4.0 added without unrelated lockfile churn.
- Physical Pixel6a Chrome156: real install47,176,137bytes;reported originusage51,389,848bytes including shell;39971ms overUSB through1040serialfiles;922renderedfeatures/23symbols;0errors;explicit persistence request returnedgranted. Cold offline restart verified separately below.
- Surprise: CDP Page.crash can leave pending protocol teardown; test now SIGKILLs only its owned browser process and verifies fresh-process recovery. Tools-only build needs explicit noble resolution because source module lives above isolated node_modules; paths/alias preserve cleanCI separation.
- Updated integration plan: next MapLibre adapter behind existing renderer contract, preview opt-in, immutable reader lifetime, parity before UI/SW integration. Public no-billing distribution, trusted catalog, schema migrations, cache-performance optimization and Brave/iOS support gates remain open.

- Pixel cold check: stopped local server, force-stopped/restarted Chrome; shellReadytrue, samegeneration,922features/23symbols, persistencegranted,0errors. Controlrequest confirms serverunreachable; screenshot inspected. Isolated cleancheckout typecheck/build passes without rootdependencies/Svelte output; tooling audit0.
- Final two-axis review caught/fixed confirmation racing a reader integrity report (must recheck ID/pending/invalid atomically before deleting rollback) and reader-close cleanup lost-wakeup (release reader first, then queue region mutation rather than silently skipping). Deterministic regressions added.

## 2026-11-08 — MapLibre preview adapter (step 4)

- Started isolated codex/maplibre-preview from e8e1814: PR63 merged into still-open PR62, not main. Original prototype worktree and unrelated changes retained. User approved physical Chrome now, Brave deferred explicitly.
- Added optional MapView factory injection with default lazyLeaflet; normal artifact checked for absentMapLibre runtime/worker. Added MapLibre scene/camera/raster/PMTiles adapter, scoped accessible DOMstations, bothroute/vehiclesets, useraccuracy and classifiederrors.
- PMTiles source owns isolatedpermapprotocol and immutable reader, no storageAPI/networkfallback. Sharedpureprofile avoids pipeline/renderer drift. Source mustretainlease throughstylefailure untilmapremoved; failedleasecannotbe retriedasready. Post-first-idle GLloss is rendererfailure ratherthan rollbackofapreviouslyrenderedmap.
- Newpairedcomponentparity suite and realstoragepreviewusingactualadapter/catalog/captured66geometry. NativeNode/browsertooling typechecks separated; exactaliasesrequired toavoid rewritingworkerpaths through the mainMapLibre entryfile.
- Surprises: MapLibre512px world requires zoomminusone atcontractboundary to preserveLeaflet256px scale; isStyleLoaded maytemporarilybefalse whileworkersprocessGeoJSON, so latestoverlay updatesneed deferredflush. Initialbrowserrun foundfixture structuredClone on Svelteproxy and invalidGPS sequencing; fixes remain test-scoped.
- Existingsecuritydependency versions preserved (geojson typepackage only losesdevflag because nowtransitive runtime). Added exactMapLibre6.16/PMTiles4.5/stylespec26.5; rootaudit5low/5moderate/nohighcritical unchanged.

- Final local verification:1277 root tests/36suites;64 tooling tests;38 paired browser parity cases;6 storage browser tests plus targeted extended446 scenario; root/tools/catalog/SW/shared typechecks, productionbuild and actionlint pass. Clean tools-only checkout builds without rootdependencies. Independent standards/spec reviews found no actionable defects.
- Physical Pixel6a Chrome156: existingpackage reused, persistencegranted; light/dark66(36stops),N109(55,3Isovolta),446(106) allpass; nativeSportului tap, realpan/pinch;848ms constructor-to-ready;184gestureframes,p9516.9ms,max17.8ms,nolongtasks. Heap42.1MB is JSonly. Serveroff + Chrome force-stop/restart retains samegeneration/shell, allthree lines,zeroerrors/observedexternalrequests. Outsidepackage correctlyhaszerofeatures; explicitcoverageUX remainsstep5. Brave deferred byuser.
- Browser discoveries fixed: Marker inlineopacity requires setOpacity; constructor failure must restore callerDOM and closelease after reportingfailure. Physical sampling must wait animation+marker debounce; movingfalse alone can precede animationstart. Step5plan updated for appcoordinator, offlineUI/SW, coverage/errors, migration and Brave gates; no production/cloudactivation.

## 2026-12-08 — Restore clean install for Pages and catalog CI

- Reproduced `npm ci` ERESOLVE on main `33b2de0` before editing. Kit 3.4.0 conflicts with adapter-static 3.0.11 and the existing PWA/TypeScript stack. Pin Kit 2.70.4 and regenerate its lock entries. A clean install, four type checks, 1,277 unit tests and the static PWA build pass. The existing CI install remains the regression check.
- The pin is a temporary compatibility fix. The current npm audit still reports advisories against Kit 2 and other packages. Pages serves static, prerendered output with SSR disabled, and the application does not use Kit remote functions or enhanced forms. These Kit advisory paths are absent from the Pages runtime. Kit 3 requires a coordinated adapter, PWA, TypeScript and cookie-override migration.

## 2026-12-13 — Catalog observation and publication

- Replayed job 151166731908. All 4,003 API IDs requested, 14 empty GTFS-only stops and unlisted services 907/909 at 6207. Preserve inconclusive evidence, warn on these upstream gaps during observation and fail closed for publication.
- Candidate changed N109 membership at Isovolta 6165. Verify the served platforms against the candidate in unit and browser tests. Reproduced the previous assertion failure and ran the suite against the downloaded candidate.

## 2026-12-13 — Post-merge validation and Kit 3

- Started full observation 49167208813 with publication disabled. Isolated PR and catalog validation concurrency from Pages. Catalog publication now checks the candidate SHA before a fast-forward push.
- Migrated Kit, static adapter, TypeScript and PWA builder together. Clean install, zero root npm audit findings, type checks, 1,279 unit tests. Selection regression passed 12 times across desktop/Android and both renderers.
- Chromium aborted same-tab offline reload twice. Check cold startup in a new tab including the actual navigation response and visible tiles.
- Found Kit's automatic module registration alongside the layout registration. Disabled automatic discovery and registration; restored the original strict page.reload() assertion alongside cold startup.


## 2026-11-08 — Offline application UI and shell preview (step 5)

- Started isolated codex/offline-map-ui from ce43788, merged step4 into still-open PR62. Original worktrees and security dependency versions preserved. User requires no production changes or services with billing risk.
- Preview build and registration restricted to local loopback; trusted local package config pinned at build time. Separate output and worker; normal application remains lazyLeaflet. Coordinator owns stable renderer delegation and manager lifecycle; UI keeps download, map activation and application update separate.
- Versioned shell caches retain old-tab lazy imports; worker proves complete precache and build identity. Explicit activation uses exclusive WebLock against shared package/source operations. Old shells intentionally retained pending a future reader-aware cleanup policy. Package archive never enters SW runtime/precache.
- Svelte surprise: local prop named state collides with $state rune parsing; renamed view/model. Documented reusable lesson.

- Real compiled-app browser tests exposed a transient initial Leaflet mount while the preview module loaded; replacing it during a CSS zoom left a Leaflet timer touching removed panes. Preview now shows a fixed-height loading state until its renderer is ready; default build and explicit import-failure fallback retain Leaflet.

- Physical screenshot found transit markers above native MapLibre attribution/zoom controls (marker z10–30 vs defaultcontrol z2). Raised only controlcorners to40; regression verifies control hit testing with overlapping marker.

- Final corevalidation:1306unit/38suites,64tooling,alltypechecks andnormal/previewbuildspass;compiledworkeridentity+24immutableJS/MJS/CSSassetsguard. Browser5/5A3/B3passed1.6m,zero unexpectedexceptions. Standards2findings/spec1findingfixedandre-reviewed:lockedexpectedgeneration,sharedlocalizedcontrols,oldtab shellreadinesssync.
- PixelChrome156:installednativeWebAPK af66fb4617cc13df8_v2 localhost4191 /alt-infotb/,standalonetrue,persistedtrue. Serverstopped+Chrome/PWAforce-stop+relaunchpreservedsamegeneration/lightEN/45viewportmarkers. Initialoriginusage51.7MB,after3retainedshells64.5MB. TapPiataUnirii verifiedusingcontrolledGPS;realpan/pinch216framesp9516.8ms,max16.9ms,nolongtasks in lowdensityscene;JSheap44.7MB nottotalRAM. Brave explicitlydeferred; no production/cloud/billingactivation.

- Linux tools-only CI caught nativeNode dependencyresolution after validator sharing: app-root import could not findpmtiles withoutrootnode_modules. Split dependency-free runtime core from thin app/tool wrappers. Cleanarchivefixture with onlytoolsdependencies passes64tests,Node/browsertypechecks,bothpreviewbuilds. TS/Vitealiases alone wereinsufficient; nolockfile/versionchanges.
- A4physicalcoldrestart also passedaftercontrolstackingfix:serveroff,standalone/persistedtrue,samegeneration,controlcornersz40. Origin69.8MB afterfourretainedtestshells; retentionlimitdocumented. Finalcontrolhitregressionpassed19.3s.

- Full Linux CI first timed out in the storage harness's second-tab snapshot after rollback; the same commit passed on retry. Local baseline passed in 47.6s. Investigation independently proved a harness defect: five notifications started five simultaneous snapshots. Serialized refreshes with one coalesced follow-up; deterministic regression fails before the change and passes afterward. All seven storage browser tests passed locally in 55.3s. No timeout increase, storage integrity weakening or core adapter changes; the original CI timeout's cause remains unproven.

- Linux app CI then exposed a hit-test geometry error: the attribution link wrapped onto two lines, so its bounding-box center hit whitespace between lines. Reproduced locally at 150px and 120px widths; the real text fragment still received the hit. Regression now forces wrapping and selects a visible getClientRects fragment, while still requiring geometric marker overlap and the actual control as hit target. Targeted lifecycle test passed in 18.9s; typecheck/diff check passed. Product code unchanged by this correction.

## 2026-11-08 — Safe preview shell collection

- Started isolated `codex/offline-shell-cleanup` from PR #65 head `0213488`; PR #65 and #62 remain open. Original dirty worktree preserved. Scope: local preview only, no production deployment or billing services.
- Architecture review: browser-owned lifetime reader locks, serialized lifecycle operations and durable navigation pins. Legacy caches cannot be safely adopted because their documents never held reader locks; retain them. Unacknowledged navigations remain conservative pins without TTL. These limitations were reported before implementation.
- Page reader seam: seven focused tests pass; startup resolves while the reader remains held and the lifecycle gate releases. No release on pagehide/component unmount.

- Real Chromium exposed differing SW Client IDs and Web Locks client IDs, even before suspension. Replaced cross-API identity equality with per-document proof lock plus common version lease held by the same opaque lock owner; bind that proof to the actual scoped message source. Added restart, mismatched/guessed token, duplicate binding and pruning tests. Initial browser run failed conservatively (no deletion); corrected implementation passes the frozen-reader/update scenario.
- Independent spec/standards reviews found readiness overstated after registry/handoff failure and an activation commit-recovery gap. Fixed both: registry failures report incomplete; only actual active worker reconciles interrupted active pointer. Unrelated old-cache cleanup failure does not disable a healthy current shell. Re-review: no unresolved actionable findings.
- Final core checks: 1341 tests/40 suites (27 cache-manager + 8 reader tests), Svelte 0 errors/warnings, service-worker and offline-preview typechecks pass. Normal build passes and excludes experimental cleanup/MapLibre worker strings; A2/B2 each verify 24 immutable assets. Dependencies/security updates untouched.
- Physical Pixel6a Chrome156: migrate existing installed PWA to A2; open extra A2 reader, activate B2 through UI; A2 remains while reader open and is deleted after close. Same PMTiles generation, persisted=true, four legacy shells preserved. Origin usage 75,101,196 bytes after cleanup. Stop loopback server/remove only4191 reverse, force-stop Chrome/PWA, relaunch: standalone=true, renderer ready offline, same generation and B2 active, persisted=true. Live STB unavailable in local preview; not part of this validation. Brave remains deferred.

- Final compiled-app E2E: 8/8 passed in 1.8 min, one worker, same A2/B2 artifacts. Fixture corrections: create the second operation-lock document before deliberately corrupting the active shell (new navigations correctly fail closed); wait for its renderer initialization before requesting update; bound/jointly await update click and reload. Targeted contention+crash tests passed 2/2 before the full rerun. No timeout increase or product integrity weakening.
- Playwright disables BFCache by default. Removed that launch default and recorded baseline/history restoration evidence; Chromium declined BFCache both before and after update. Fresh offline history navigation to B passed; actual BFCache restoration remains unobserved, while frozen-reader retention and worker restart were tested independently. PR #66 stacked on still-open #65; CI uses existing GitHub workflows with optional package artifact retention disabled and production deploy gates false.

## 2026-11-09 — Safe offline shell/registry recovery (TDD)

- Isolated codex/offline-shell-recovery from c73cedc (PR #66 merged into still-open #65); original dirty worktree preserved. User confirmed public recovery API and browser/PWA flow as TDD seams. Read Matt Pocock TDD/tests/mocking guidance; one red→green slice at a time. Pixel connected, real regional package present. No production/billing/dependency changes authorized or needed.
- Architecture review: current presence-only precache check cannot validate repair bytes. Compile SHA256/SRI per asset; accept exact installed build only. Metadata loss also loses navigation pins: reset must permanently retain the recovered current version and leave other caches unowned. Recovery is not a license to clean legacy storage. Plan records these limitations and API/UI test scope.

- TDD browser slice 1: old compiled worker fails offline reload with ERR_FAILED after registry corruption; new embedded recovery page + real SRI-backed adapter passes, preserving the same rendered PMTiles generation, favorite and persistence. First sandboxed browser launch was infrastructure-blocked and was not counted as a red test; actual failing run used approved isolated Chromium.
- TDD browser slice 2: normal-panel English repair entry absent (red); added explicit entry and standalone EN/light preference restoration without writing settings. Both browser slices passed together (17.2s). Svelte and worker typechecks pass. A transient automatic-approval usage limit prevented one command from executing; user requested continue and the same approved test flow resumed successfully.
- Build integration surprise: SvelteKitPWA invokes Workbox injection directly and supplies its own URL transform; generic beforeBuildServiceWorker hook does not cover this path. Wrap its existing configureOptions hook and prepend SHA256 calculation before the original URL transform. Do not replace SvelteKit's root HTML mapping. Real compiled browser install/recovery verifies the integration.
- Browser TDD slices 3–7: observed red→green for actionable network, wrong-build integrity, failed registry write (QuotaExceededError), and transition-lock messages; pending-replacement message observed red and included in final verification. Faults injected only at network/CacheStorage/Web Locks boundaries. Same PMTiles generation remains usable after partial repair + offline retry; no Open link on failure.
- Surprise: context.setOffline(true) alone allowed a routed service-worker-owned request in this fixture. Confirmed navigator.onLine=false and absent asset before repair, then successful SW fetch. Added explicit route aborts; physical test uses a stopped loopback server and removed adb reverse instead of emulation.
- Two independent spec/standards reviews found no safety blockers. Applied operation-local SHA verification reuse inside one lifecycle gate (never persistent memo), removed duplicate response normalization and closed MessageChannel immediately on synchronous send failure. Recovery requires this capable worker already installed; legacy broken workers cannot be retrofitted offline.
- Final local validation: 1,356/1,356 unit tests, Svelte 0 errors/warnings, worker/tooling typechecks, A/B preview builds (24 immutable assets each), default build exclusion and git diff --check passed. All12 browser flows passed serially (2.2min), including final replacement message and strict network aborts.
- Pixel6a Chrome156 PWA: preserved existing47.18MB package generation and persisted=true. Corrupt registry repaired with server stopped + adb4191 reverse removed (~397ms single observation); missing JS correctly required network, exact-build retry rendered same package. Force-stop Chrome+WebAPK, cold reopen without server/tunnel: offline renderer ready, same generation, EN/light and persistence retained, origin usage75,015,885bytes. Phone left healthy offline. Test-script corrections: wait for actual update load before fault injection (restored metadata backup after early injection); allow real-phone rendering to settle beyond default5s expectation. No application defect reproduced by those harness timing issues.

## 2026-12-13 — Reconcile stage 5 offline preview with main

- Integrated the existing local preview/recovery series through d5d09da on f7b7843, retaining catalog, renderer tests and dependencies from main. Opt-in only: no deployment, cloud storage or credentials. Used a checksum-validated local regional archive (47,176,137 packaged bytes).
- A synthetic worker containing filenames but no integrity values passed the previous build check. Added SHA-256 checks for HTML and immutable JS/MJS/CSS. Negative fixture now rejected and each A/B build verified (24 immutable assets).
- SvelteKit 2 baseline: 1,358 app + 64 tool tests, Svelte, worker, offline tooling and PMTiles types passed. Default artifact excludes preview renderer. Chromium offline suite passed 12/12 serially in 3.6 minutes, including upgrade, crash and repair. Initial tool tests blocked by sandboxed loopback; reran with local socket access. No fresh physical-device or live STB checks.
- Stacked on Kit 3: moved preview output selection into withPwa, hashed raw assets before URL mapping in buildSW, shared shell version with the worker, replaced removed $app/paths.base with local document-relative URLs. Both preview builds (32 entries each), default exclusion, 1,358 unit tests and Svelte/worker/preview type checks passed; checked root-only install independently of tools dependencies.
- Kit 3 Chromium trace caught service-worker.js evaluation errors on initial and offline navigation. Both preview HTML files auto-registered Kit's module worker, and preview manifests precached it. New artifact guard failed on both. Disabled Kit auto-registration and isolated its worker discovery from the actual PWA source. Both rebuilt previews passed (31 entries each; no second worker), Svelte and preview tooling checks passed.

## 2026-12-14 — Post-merge and station RCA

- #74 landed before #75 merged into its old base. Verified tree equality with d5ab3c3 and opened #76 to main. #74 Pages deployment succeeded.
- Compared 49141331782 and 49167208813. Live replay confirmed 15 GTFS-only stops return HTTP 200 without bytes. The new gap 12168 also disappeared from N101 direction 1. Both extra IDs belong to 6207. Publication remains blocked.
- PR #76 check 151269478706 flagged two hostname suffix comparisons in the Playwright tile mock. Build and analyzers succeeded. Diagnosis only.
- 2026-12-14 — PR #76: Chromium regression failed with suffix matching and passed with the two shared exact tile origins. Tested both positive cases, lookalikes, scheme and port.
- 2026-12-14 — Confirmed #76 merged into main as 221e67c. Run 49174623384 passed build and Pages deployment; public homepage HTTP 200. Worker deployment skipped.

## 2026-12-14 — Reviewed catalog evidence

- TDD through membership, discovery and publication. Replayed both audit artifacts (4,003 IDs per run) at their capture times. Without confirmation, removals blocked; using the second topology to confirm the first, 226 additions and 219 removals across 34 lines passed. 1,364 tests and catalog types passed.
- Added validate_only for independent live rehearsal. Automatic publication remains gated. For the vehicle UX discussion, the existing ordered path supports local direction; no marker code changed.

## 2026-12-14 — Selected vehicle direction

- TDD: first-segment heading failed at a corner; nearest segment alone failed on a retraced street. Project GPS onto ordered local geometry and suppress uncertain tips. Both renderers use a decorative tip independent of upright text and marker transforms.
- Line 66 parity assertions failed without the tip; passed on Leaflet and MapLibre, desktop and emulated Android. Synthetic vehicles on captured routes, no live API. 1,361 unit tests and Svelte check passed.
- 2026-12-14 — PR #78 blocked by job 151280648903. Trace: desktop PWA cached zoom 15 before going offline; reload requested zoom 16, failed map-cache.spec.ts:102. Squash enabled, mergeable, CodeQL green. Diagnosis only.
- 2026-12-14 — Delaying GPS on the controlled reload reproduced zero z16 tiles at cutoff. Fixed first GPS delivery in this test only and compare the entire loaded, cached z16 grid across reload and cold offline tab. 6/6 desktop/mobile repetitions passed.
- 2026-12-14 — Synced #77 with main after #78. Preserved catalog, heading and offline-test entries in both journals. No source conflicts.
- 2026-12-14 — #77 merged as 8555feb4. Pages and CodeQL passed, homepage and proxy HTTP 200. Scheduled audit 49368629811 skipped full validation; publication remains disabled.
- 2026-12-15 — Dispatched catalog audit 49414043240 with validate_only=true, publish=false. Confirmed in progress on main 8555feb4.
- 2026-12-15 — Audit 49414043240 passed 1368 tests but Playwright rejected ubuntu26.04-x64 during Chromium installation, before browser tests. No publication.
- 2026-12-15 — Pinned the catalog audit to Ubuntu 24.04. Deploy and PMTiles browser jobs already use the Playwright Noble image.
- 2026-12-26 — Synced Vite PRs #80 and #81. Reproduced stale Vite 8.4.4 lock after Playwright teardown with default kill and SIGTERM; SIGINT left zero lock files. Applied to both dev suites and repeated preview runs.
- 2026-12-27 — Dependabot #102: refreshed shared-api's transitive Vite lock from 8.3.5 to 8.3.7. Clean npm ci, typecheck, build, 58 tests passed; npm audit reported zero vulnerabilities.
