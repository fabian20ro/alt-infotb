# Lessons Learned

**2026-12-14 — Empty evidence:** A successful HTTP status alone does not establish an empty HTTP 200. Check status and byte length separately; timestamp negative observations without storing them as successful protobuf checkpoints.

**2026-12-14 — Audit counts:** Count unique API stops, not issue rows. At 6207 registered IDs 796/798 and unregistered 907/909 share display labels 429/476 across opposite directions. A label match alone cannot establish service identity.

**2026-12-14 — Offline viewport parity:** Startup frames the selected station once. GPS timing can change the initial zoom between navigations. Use the same initial position and verify the actual cached tile URLs on each navigation, not just whichever tile loaded first.

**2026-12-14 — Vehicle headings:** Each selected direction has its own origin-to-terminal path. Project onto that path, not the combined overlay. A single GPS sample cannot resolve overlapping opposite legs. Rotate the decorative child only; map engines own the marker transform.

**2026-12-13 — Kit 3 and PWA:** Inspect built HTML for duplicate service worker registration. The layout registers the classic PWA worker; Kit's automatic module registration competes for the same scope and interrupts reloads.

**2026-12-13 — Catalog publication:** With a required build on main, validate the exact generated commit on a temporary ref via workflow_dispatch. A GITHUB_TOKEN push alone won't schedule that build.

> This file is maintained by AI agents working on this project.
> It captures validated, reusable insights discovered during development.
> **Read this file at the start of every task. Update it at the end of every iteration.**

## How to Use This File

### Reading (Start of Every Task)
Before starting any work, read this file to avoid repeating known mistakes
and to leverage proven approaches.

### Writing (End of Every Iteration)
After completing a task or iteration, evaluate whether any new insight was
gained that would be valuable for future sessions. If yes, add it to the
appropriate category below.

### Promotion from Iteration Log
Patterns that appear 2+ times in `ITERATION_LOG.md` should be promoted
here as a validated lesson.

### Pruning
If a lesson becomes obsolete (e.g., a dependency was removed, an API changed),
move it to the Archive section at the bottom with a date and reason.

---

## Architecture & Design Decisions

**[2026-12-26]** Playwright-managed Vite 8.4.4 dev/preview servers need graceful SIGINT shutdown between suites. The default hard kill left project locks behind; separate ports alone did not prevent the next CI suite from failing.

**[2026-12-15]** For host-installed Playwright browsers, check download URLs, not just the exit code: `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu26.04-x64 npx playwright install --dry-run chromium` exited 0 without a download URL on 1.58.2. Pin a supported runner or use the version-matched container.

**[2026-02-14]** STB API returns protobuf, not JSON — The `info.stb.ro` API endpoint returns Protocol Buffers binary despite sending an `Accept: application/json` header. A custom ~100-line decoder (`proto.ts`) handles this. No protobuf library is needed since the schema is small and stable.

**[2026-02-15]** Server-side proxy is required — The STB API requires custom headers (`User-Info`, `App-Id`, `Lang`, etc.) that CORS blocks from browsers. A proxy injects these headers server-side. Vite plugin for dev (`/stb-api/*`), Cloudflare Worker for production.

**[2026-07-21]** Version external station catalogs at generation time — Bundle the feed version and source `Last-Modified` value with the generated data. The PWA precache already versions the catalog, so a second IndexedDB copy adds stale-state risk without offline value. Scheduled refreshes should deploy the same generated artifact because commits made with `GITHUB_TOKEN` do not trigger another workflow run.

**[2026-07-19]** New STB API paths need explicit dev/production proxy parity — The Vite dev proxy currently forwards any `/stb-api/*` target, while the production Cloudflare Worker only allows `/lines/stop`. Any route or vehicle-position endpoint must be allowlisted and validated in production as part of the same change, or it can pass locally and fail after deployment.

**[2026-02-15]** STB API requires User-Info auth token — The API returns 400 without a `User-Info` header. Get a bcrypt token from `GET /proxy/user/auth` (requires `App-key` and `App-Id` headers). Token expires (412 response) and must be re-fetched. The official STB web app does this automatically.

**[2026-02-15]** STB auth credentials — `App-key` and `App-Id` values are extracted from the official STB web app's main JS bundle. They are stored in environment variables (`STB_APP_KEY`, `STB_APP_ID`), not in source code. See `.env.example` for setup. If auth stops working, re-check the bundle at `info.stb.ro/main-es2015.*.js` and update `.env`.

**[2026-07-28]** Diagnose Worker 530 responses as DNS before rotating STB credentials — A Cloudflare Worker subrequest can return 530 when validating resolvers cannot resolve the upstream hostname. Compare normal DoH with `cd=1`: `SERVFAIL` plus a DS/DNSKEY mismatch identifies broken upstream DNSSEC, while a successful checking-disabled answer confirms that the origin record still exists. Keep proxy errors classified by stage and upstream status so auth failures are distinguishable from DNS failures.

## Code Patterns & Pitfalls

**[2026-11-08]** Verify client identity across browser APIs instead of assuming equality — actual Chromium tests exposed different Service Worker `Client.id` and Web Locks `clientId` for the same document, despite the specification's correlation. Bind the real message sender through a unique held document lock, and verify that proof and the shared resource lock belong to the same Web Locks owner. Keep deletion authority in an exclusive resource lock; an identity query alone is only a snapshot.

**[2026-11-08]** Rejected service-worker activation work is not rollback — the browser retires the previous worker even if an activate event's `waitUntil` rejects. Journal installation first, then let the actual active worker reconcile interrupted metadata commits before reporting offline readiness or serving navigation. Cache completeness alone cannot establish readiness when navigation also requires valid lifecycle metadata.

**[2026-11-08]** Hit-test wrapped inline links using a real fragment — the center of getBoundingClientRect can fall in whitespace between text lines. Select a visible getClientRects fragment before moving an overlapping marker; still assert that elementFromPoint returns the actual control. Force wrapping in the regression instead of relying on host font metrics.

**[2026-11-08]** Debouncing notifications does not serialize asynchronous inspections — resetting a debounce flag before awaiting a full storage snapshot allowed five progress notifications to start five concurrent inspections. Keep one in-flight refresh promise and coalesce subsequent notifications into a follow-up read. A gated browser regression proves the overlap without relying on machine speed.

**[2026-11-08]** MapLibre markers own their inline opacity — CSS route classes alone did not fade station markers because MapLibre 6 writes inline opacity. Use `Marker.setOpacity()` for selected/served/background state; browser tests must inspect computed opacity, not only class names.

**[2026-11-08]** Normalize zoom at the renderer boundary — MapLibre's 512px world and Leaflet's 256px world give different extents at equal zoom numbers. Preserve the existing camera contract with MapLibre zoom = contract zoom − 1; convert max zoom/canary coordinates consistently. Fit geographic bounds directly.

**[2026-11-08]** Retain an offline reader until its map is removed — A failed theme load must not close the source while an earlier style is still mounted. Keep the lease until renderer teardown, reject retries on a failed source, then reopen the manager's active generation; rollback may have changed that pointer.

**[2026-11-07]** Offline package generation IDs must differ from logical versions — A same-version repair must never overwrite OPFS/cache files held by an existing renderer. Journal the unique generation before file creation, switch only the active IDB pointer after stored-byte verification, and defer deletion under an exclusive generation lock. Never wait for that lock while holding the region mutation lock: the reader may need the mutation lock to confirm or close.

**[2026-11-07]** BroadcastChannel is notification, not durable cancellation — Persist cancellation in the shared journal and recheck it in the activation transaction. A suspended tab or lost broadcast must not allow a cancelled download to become active.

**[2026-11-07]** Browser restart tests need an owned process and persistent profile — Page reload only proves a warm shell. In the storage harness, terminate only the browser created for the test, reopen the same profile offline, and verify recovery plus actual rendered labels. CDP Page.crash can leave an unresolved command/teardown.

**[2026-10-21]** Remove Leaflet layers before clearing their listeners — Calling `TileLayer.off()` before `remove()` deletes Leaflet's own removal callback and leaves stale attribution behind. A production fallback→street roundtrip exposed this; remove the layer first, then clear custom listeners.

**[2026-10-21]** Normalize the generated PWA home entry to the actual registration scope — SvelteKitPWA's injected manifest emitted `/` despite the app being served under `/alt-infotb/`. A navigation handler bound to the application base then threw `non-precached-url` during worker evaluation. Resolve the home entry to `registration.scope` before precaching and verify registration plus offline reload against the built artifact.

**[2026-09-26]** A raw STB HTTP 412 is distinct from Cloudflare OAuth failure — After a successful Worker rollout, a full scan stopped at stop6935 on raw412; immediate later probes of6935/6936/6084 all returned200. Retry raw upstream412 with bounded backoff before declaring persistent auth failure; keep401/403 and proxy-classified auth errors immediately fatal. Preserve checkpoints and source coverage; a restarted request is not proof that the original full scan completed.

**[2026-09-25]** A registry consistency recheck can overwrite response evidence — `collectTopology` retains the initial registry rows but the evidence map keeps the final `/lines?lang=ro` response. On `registry-changed`, do not bind those initial labels to the final response hash/timestamp. The historical inventory omits these uncertain registry positives while retaining independently proven stop observations.

**[2026-09-25]** Preserve observation history independently of publication — Inconclusive scans still contain useful positive evidence. Save a validated, append-only history separately from the app catalog, preserve response timestamps when replaying cache, and distinguish registry-only from full/partial stop scans. A failed remote restore must never be interpreted as empty history.

**[2026-09-25]** Registry consistency is not complete service inventory — A complete 203-line STB registry/topology capture agrees internally, yet live stop responses expose IDs 1036 (N700), 907 (429), and 909 (476) absent from the registry. All nine detail/direction requests for those IDs return HTTP 200 with empty bodies. Stop 6207 simultaneously reports 796/907 for 429 and 798/909 for 476 across directions; do not alias by display name. Keep observed identities, report incomplete coverage and block automatic publication.

**[2026-09-25]** Keep upstream identity separate from transport provenance — A local proxy and the deployed Worker can query the same STB source. Store the canonical upstream in `source` and transport in `via`; comparing proxy URLs as source identity incorrectly blocks a later scheduled publication.

**[2026-09-25]** M5 now has usable STB topology and stop data — The 2026-09-25 full audit confirms line IDs 657/658 and all 20 platform IDs, including shared Eroilor. Explicit platform-to-existing-parent mapping preserves favorites and prevents duplicate metro markers. M2 Tudor Arghezi is also mapped. Previous claims that M5 has no API data are obsolete.

**[2026-09-25]** Native Node catalog tooling requires its own type check — Svelte's generated include set does not cover all Node scripts. `npm run check:catalog` checks collectors/generators/auditors and their tests. Native Node stripping also rejects constructor parameter properties; shared proxy classes use explicit fields.


**[2026-09-25]** STB trolleybus identifiers differ from GTFS — Live STB responses use `CABLE_CAR` for observed trolleybus lines (including 66, 93, 97); GTFS route_type 11 generates `TROLLEYBUS`. The decoder currently preserves raw vehicleType, so exact membership comparisons fail without alias normalization. A 31-stop audit confirmed this for 13 trolleybus lines. Fixtures using only the intuitive `TROLLEYBUS` value miss the actual integration failure; preserve real observed identifiers in boundary tests.

**[2026-09-24]** Leaflet recenter requests can be swallowed during CSS zoom — In Leaflet 1.9.4, the active-zoom guard runs before `animate:false`; `map.stop()` only cancels pan/fly animations. Track public `zoomstart`/`zoomend` events and preserve the latest recenter intent until zoom ends or the first GPS fix arrives. Clear pending intent before synchronous `setView` to avoid nested zoom-event recursion. Desktop Chromium, mobile Chromium, and WebKit regression tests reproduce the old missed tap and verify the fix.

**[2026-09-24]** Match served stations from GTFS membership, not route proximity — Join `routes` → `trips` → `stop_times`, union both directions, and match `route_short_name` plus transport type because GTFS route IDs differ from live STB IDs. This remains a GTFS fallback adapter; the 2026-09-25 STB catalog uses native line IDs authoritatively because the GTFS membership was demonstrably incomplete. Roll metro platform membership up to `parent_station`. Regenerate coordinates and membership from the same feed; untracked local `data/gtfs` may contain an older Busmaps feed. Scheduled membership includes published service variants and cannot establish live diversions.

**[2026-02-14]** DOMException.name is read-only — When mocking `AbortError` in tests, use the constructor `new DOMException('message', 'AbortError')` instead of `Object.assign(new DOMException(...), { name: 'AbortError' })`. The `name` property on `DOMException` is a getter and cannot be overwritten.

**[2026-07-20]** Usability checks are not automatically type guards — A predicate such as “has at least two path points” can be false for a valid `ArrivalInfo`. Declaring it as `arrival is ArrivalInfo` incorrectly narrows the false branch to `null`; return `boolean` unless the true branch represents a real subtype.

**[2026-02-15] Corrected [2026-07-19]** Protobuf arrival data is in field 9 sub-messages — Field 6 is the optional/redundant first-arrival value. The real arrival list lives in repeated field 9 messages with `{1: timetable/scheduled flag, 2: seconds, 3: accessibility flag}`. Field 8 is a `0|1` route direction, not an arrival value or constant; the official app passes it as the `direction` query parameter.

**[2026-07-19]** Selected-line maps use the existing stop endpoint — Request `/lines/stop?stop_id={sourceStopId}&selected_line_id={lineId}&direction={0|1}`. The selected line gains field 11, a standard Google encoded polyline, and repeated field 12 vehicle messages with ID, fixed64 latitude/longitude, transport type, and an accessibility flag. The response still contains all station arrivals, so use it as the normal refresh response instead of adding a duplicate route/vehicle poll.

**[2026-07-19]** Preserve the source stop ID for selectable merged arrivals — Surface arrivals use the selected station ID, but metro arrivals are merged from platform-specific API stop IDs. A route-map request must use the platform stop that produced the tapped line/direction; line ID and display direction alone are insufficient after merging.

**[2026-07-20]** Selected-line polling should fetch both directions as one snapshot — Start the tapped direction and its `0|1` inverse concurrently, keep one 20-second poll, and publish only after both settle. STB only returns selected geometry when `stop_id` is served in the requested direction; if the tapped platform cannot provide the inverse, discover it once among stops nearest the primary route's opposite terminus and cache that source stop. This exposes vehicles approaching a first stop without projection heuristics. On partial failure, preserve last-known geometry but clear vehicles for the failed direction so stale coordinates never masquerade as live.

**[2026-02-15]** GTFS stop_id maps to STB API stop_id — ROTI GTFS feed uses format `1008-{numeric_id}` where the numeric suffix is the STB API `stop_id`. Filter to Bucharest bounding box (lat 44.3-44.6, lon 25.9-26.3) to get ~2710 valid stations.

**[2026-02-15]** Leaflet lazy-loading pattern — Use `Promise.all([import('leaflet'), import('./tiles.js'), ...])` to load Leaflet and map utilities in parallel after initial render. Import CSS dynamically too: `await import('leaflet/dist/leaflet.css')`. Show a loading skeleton while the map initializes.

**[2026-02-15]** Svelte 5 `$state` in store factories — When a store factory reads `$state` variables (e.g., `settings.theme`), don't pass them directly to non-reactive functions during initialization. Capture the initial value in a plain variable first: `const initial = { theme: stored?.theme ?? 'dark' }; applyTheme(initial.theme);`. This avoids the `state_referenced_locally` warning.

**[2026-02-15]** Svelte 5 `$effect` dependency tracking requires unconditional reads — `$effect` only tracks reactive values (`$state`, `$derived`, `$props`) that are read during execution. If a guard using plain `let` variables short-circuits before a prop is read (e.g., `if (!map) return` before reading `theme`), Svelte records zero dependencies and the effect never re-runs. Fix: read all reactive values at the top before any guards: `const t = theme; if (!map) return; use(t);`.

**[2026-02-15]** GTFS metro parent station IDs ≠ STB API subway stop IDs — The STB API uses internal stop IDs (9500–9757) for subway stations, not the GTFS parent station IDs (14xxx, 15xxx, 57xxx). Each physical station has 2+ API stops (one per platform/direction). The mapping is stored in `src/lib/stations/subway-stops.ts` and was discovered via `scripts/discover-subway-stops.ts`. M5 was unavailable during that initial discovery; the complete 2026-09-25 capture now provides mapped M5 topology and stop data.

**[2026-02-15]** Multi-stop fetch+merge pattern for metro stations — `fetchArrivals()` accepts `number | number[]`. For arrays, use `Promise.allSettled` (not `Promise.all`) to tolerate partial failures. Merge by concatenating arrivals from all successful fetches and re-sorting. This way, one failing platform doesn't crash the entire station's view.

**[2026-05-07]** Search queries should normalize internal whitespace before matching — Users may paste station names with repeated spaces. Collapse whitespace in the shared normalizer so exact/contains matches still work after trimming and diacritic folding.
**[2026-05-12]** Station search should ignore punctuation in names and queries — Abbreviations like `C.F.R.` and hyphenated names should normalize to plain alphanumerics so users can search `CFR Progresul` or similar without matching literal punctuation.
**[2026-05-16]** Station search should treat dash separators as spaces — ASCII hyphens and typographic dashes in names/queries should become spaces before punctuation stripping, or compounds like `Piața–Unirii — Nord` collapse into a single token and stop matching plain queries.

**[2026-05-14]** Codemap entries should be verified against the actual component file list after deletions — `docs/codemap.md` can lag when a file like `RefreshButton.svelte` is removed, so check `src/lib/components/*.svelte` before syncing the directory tree.

**[2026-05-17]** Unicode normalization should strip decomposed combining marks after the Romanian character map — Pasted station names can encode Romanian letters as base letters plus combining marks (for example `S\u0326`). Apply `normalize('NFD')` and remove `\u0300-\u036f` after the explicit `ă/ș/ț/ş/ţ` map, and keep period removal separate so acronym searches like `C.F.R.` still normalize to `cfr`.

**[2026-07-20]** Viewport mutations must be tied to one-shot, route-scoped events — A Svelte effect that reads the live route while an overview counter remains positive can call `fitBounds` again on every polling snapshot. Keep route drawing viewport-pure, identify overview requests by ID and route key, and mark each request handled only after its fit succeeds.

## Testing & Quality

**[2026-12-13]** Scheduled catalog verification replaces the bundled station data before running tests. Derive renderer expectations from the candidate's line IDs when testing current membership. Keep historical platform counts in fixed fixtures only.

**[2026-12-13]** Disabling Kit serviceWorker.register prevents a second registration but does not stop Kit building the conventional src/service-worker entry. When a plugin owns compilation, keep discovery separate and check both the generated HTML and the preview precache for competing worker references.

**[2026-12-13]** With Kit 3 and @vite-pwa/sveltekit 2, custom buildSW manifest transforms replace the default URL mapping. Map the prerendered index to the worker scope and strip client/ after hashing emitted files. The older configureOptions advice applies only to Kit 2.

**[2026-12-13]** A preview worker can mention every immutable filename without carrying any integrity values. Verify that SHA-256 SRI derived from the emitted HTML, JS, MJS and CSS appears in the built worker, then test repair in Chromium to exercise the runtime URL mapping.

**[2026-11-09]** Offline emulation must cover service-worker-owned requests — In the routed preview fixture, context.setOffline(true) left navigator.onLine=false but still allowed an SW fetch. Explicitly abort network routes for offline recovery tests; confirm physical offline with the local server stopped and adb reverse removed.

**[2026-11-09]** SvelteKit PWA integrity transforms must precede its URL rewrite — The integration directly injects the Workbox manifest, bypassing the generic beforeBuildServiceWorker path. Wrap its configureOptions hook and prepend the source-file SHA transform while preserving the original mapping; verify actual compiled manifests and installed caches.

**[2026-11-08]** TS paths and Vite aliases do not change native Node dependency resolution — moving the package candidate validator into app sources made tooling-only Node tests resolve `pmtiles` from the absent app node_modules. A shared validation core with injected runtime dependencies, plus thin app/tool wrappers importing their own pinned dependencies, preserves both clean installs without global loader hooks or installing the unrelated app.

**[2026-11-08]** A custom SvelteKit preview worker needs both entry-point and asset checks — changing only VitePWA `filename` can rename the default worker rather than compile the intended source; select `kit.files.serviceWorker` too. MapLibre emits an `.mjs` worker, so a `*.js` precache glob silently misses it. Inspect compiled worker identity and every immutable JS/MJS/CSS filename, then verify a fresh browser process offline.

**[2026-11-08]** Avoid naming a Svelte component variable or prop `state` when using `$state` runes — Svelte can parse `$state(...)` as a subscription to that local store and emit `store_rune_conflict`. Use a domain name such as `view` or `model`; coordinator snapshots can still expose a plain `.state` property.

**[2026-11-07]** Reserve all one-shot camera guards before calling an engine — A renderer can synchronously emit camera-idle from `setCamera`. Clearing only pending recentre is insufficient when initial framing is still eligible: a newly arrived catalog/GPS can trigger nested GPS+selection framing and override recentre. Reserve the initial-view flag before the call, restore it if rejected, and test with selected station + GPS + synchronous idle together.

**[2026-10-21]** A generated sw.js does not prove PWA caching is active — Fresh production-browser inspection found zero service-worker registrations, no controller and empty Cache Storage despite a published sw.js containing map caching rules. Verify registration, scope, control after reload and actual cache entries on the production build; dev-server tests and configuration inspection alone cannot establish offline behavior.

**[2026-09-25]** Do not run Vitest alongside browser tests either — Root `npm test` / `test:catalog` load the Vite/Svelte plugin and can regenerate `.svelte-kit/generated/*`, even without an explicit `svelte-kit sync` or build. A reproduced full-page reload cleared the selected route mid-E2E at the exact Vitest startup timestamp. Run browser verification after unit/type/build checks finish; this was verification interference, not a route-selection bug.

**[2026-09-15]** Separate visual occlusion from hit interception on Leaflet maps — A touch-opened station tooltip can cover another stop while its `pointer-events:none` still allows A→B→A taps. Verify `elementFromPoint` at real visible targets before changing z-index or hit areas. Station labels now follow input capabilities (hidden on coarse/no-hover input), while explicit `aria-label` and Enter/Space activation keep DivIcon buttons usable after `setIcon` replaces their DOM nodes.

**[2026-09-15]** Observe a settled map viewport relative to its container — Leaflet pans parent panes, so marker-local style strings can remain unchanged during real movement. Wait for pan/zoom animation completion, then compare marker bounding coordinates minus map-container coordinates; a route-status panel layout shift is not a map pan. Do not rebuild `.svelte-kit` concurrently with browser tests, because HMR can invalidate an otherwise valid interaction.

**[2026-10-21]** An absent zoom class can mean animation has not started yet — A traced mobile test clicked zoom during keyboard pan, observed zero zoom classes four milliseconds later, then tapped moving station targets after zoom started. For tests expecting a settled viewport, finish pan first and observe zoom start followed by completion; assert each selection before the next tap. Keep dedicated active-animation interaction tests separate.

**[2026-02-14]** Protobuf tests need encoding helpers — Tests for the protobuf decoder require building valid binary messages. Use `encodeVarint`, `encodeStringField`, `encodeVarintField`, and `encodeMessageField` helpers (defined in `proto.test.ts`) to construct test fixtures.

**[2026-02-15]** E2E tests must run serially (1 worker) — Playwright tests hit the Vite dev proxy which makes real API calls. Running multiple workers in parallel causes auth token race conditions and 15s timeouts. Set `workers: 1` in `playwright.config.ts`.

**[2026-11-07]** Isolated Vite builds must pin their tsconfig when importing shared app contracts — Vite8 discovers the nearest tsconfig for a shared src/ file; the application's config extends generated .svelte-kit/tsconfig.json. A local app build masks this dependency. Set the tool's explicit Vite tsconfig and verify a clean checkout with only tool dependencies installed; keep that preview build in PR CI.

**[2026-11-07]** Isolated tooling tests still live under root discovery — Use explicit `*.node-test.ts` and `*.browser.ts` patterns in isolated Node/Playwright runners; root Vitest collects both `*.test.ts` and `*.spec.ts` recursively even when a nested package has its own dependencies. Rerun the root suite after adding browser test files, not only before them.

**[2026-02-15]** Exclude integration and E2E tests from `npm test` — Vitest picks up `*.integration.test.ts` and Playwright's `e2e/` files unless explicitly excluded. Use `--exclude` flags in the test script. Integration tests use a separate vitest config (`vitest.integration.config.ts`).

**[2026-05-15]** Verify actual Vitest output before syncing test-count docs — `docs/codemap.md` test totals can drift as new unit tests are added. Use the live `npm test` summary as the source of truth before updating the documented suite count.

**[2026-05-15]** Vitest does not accept Jest's `--runInBand` flag — use the repo's plain `npm test` script or Vitest-native concurrency flags instead. Passing Jest-only flags through the npm script fails fast with `Unknown option`, so verify the runner's CLI before reusing muscle memory from another test tool.

## Performance & Infrastructure

**[2026-02-14]** CI runs type-check, tests, then build — The GitHub Actions workflow (`deploy.yml`) runs `npm run check`, `npm test`, and `npm run build` in sequence. It also runs on PRs (not just main branch pushes), with deploy only on main/master.

**[2026-11-07]** PMTiles archive validity does not prove offline asset completeness — CLI verify checks archive structure. Validate actual MVT content and style-dependent resource references, sprite atlases/PNG data and full glyph ranges; complement with both themes/DPRs and zero-network browser renders. Pinned Protomaps assets include intentional font symlink aliases and a missing townhall icon; expand verified aliases and use an explicit supplied fallback, not silent resource omissions.

**[2026-11-07]** Immutable package publication also needs ordered same-date revisions — dataDate-only downgrade prevention lets a retry of v1 replace corrected v2 from the same source day. Require a canonical YYYYMMDD-vN pipeline version, compare revisions on equal dates, and preserve latest-last atomic ETag preconditions. Keep this policy in the publisher rather than restricting the generic manifest parser.

## Dependencies & External Services

**[2026-10-27]** Treat SvelteKit major upgrades as an integration migration — Kit3.0.0 caused `npm ci` ERESOLVE with adapter-static3.0.10 and @vite-pwa/sveltekit1.1.0; Kit3 also needs TS6 and conflicts with the old cookie override. An npm audit improvement does not prove install/build compatibility. Verify the full peer graph and a clean install, preserve unrelated security patches, and document advisory applicability for any temporary rollback rather than forcing peer resolution.

**[2026-10-27]** Browser dependency installation can block an otherwise healthy deploy — The map rollout timed out downloading Ubuntu packages from azure.archive.ubuntu.com before browser tests started. A version-matched official Playwright container avoids this per-run apt path. Keep an early installed-package version and executable check so later dependency updates cannot silently drift from the image.

**[2026-10-21]** HTTP 200 does not prove a working basemap — Live CARTO requests without a key returned identical API-key placeholder PNGs across different coordinates/resolutions, with 30-day immutable HTTP caching. The user confirmed the same symptom across devices. Leaflet tileerror cannot detect a valid error image; Workbox SWR may cache it (including opaque no-cors responses). Repair provider authorization before switching to CacheFirst, migrate only map caches, and verify actual map content separately from mocked map-interaction tests. Workbox's extension-only static regex does not shadow the CARTO route: cross-origin RegExpRoute requires a match at URL index0.

**[2026-09-25]** A recent GTFS feed timestamp does not guarantee current line membership — TPBI feed 6.39 (2026-09-09) omits N109 at Isovolta 6084, while the production STB stop response explicitly includes it and STB announced that extension in May 2024. A generated-catalog-versus-feed check only proves internal consistency. For missing line stops, cross-check an actual reported stop against live STB data before claiming complete coverage; misclassified route stops are hidden by the background-marker density filter.

**[2026-08-03]** Fresh GitHub repository IDs require explicit deployment-state restoration — Git data, repository metadata, Pages configuration, rulesets, security controls, environments, variables, webhooks, and Actions secrets are separate migration surfaces. GitHub exposes secret names but never their values. Restore values from a secure source and gate secret-dependent deployment jobs until every required credential exists; do not let a repository rename turn a healthy frontend build into an unauthenticated infrastructure deployment.

**[2026-02-14]** STB API endpoint is `info.stb.ro`, not `info.stbsa.ro` — The older `info.stbsa.ro` domain was used by previous versions of the API. The current v2-6 endpoint is at `info.stb.ro/api/web/v2-6/lines/stop?stop_id=3570`.

**[2026-02-14] Corrected [2026-02-18]** package-lock.json is tracked in git — Despite an earlier note claiming it was gitignored, `package-lock.json` is tracked and must be committed with dependency changes.

**[2026-02-18]** npm `overrides` for transitive vulnerability fixes — When a transitive dependency has a CVE but the direct dependency hasn't updated its semver range, use `"overrides"` in `package.json` to force the patched version. For 0.x versions, caret ranges like `^0.6.0` only allow `>=0.6.0 <0.7.0`, so an override is the only way to get 0.7.x. Example: `@sveltejs/kit` pins `cookie: "^0.6.0"` but the CVE fix requires `>=0.7.0`.

## Timezone & Date Boundaries

**[2026-02-16]** Transit day boundary is 4 AM Romanian time, not midnight or 24h rolling — STB transit schedules reset around 4 AM (last services end, first services start). Use `Intl.DateTimeFormat.formatToParts()` with `timeZone: 'Europe/Bucharest'` to get the hour, then subtract 1 from the day number if hour < 4. This correctly handles DST transitions (EET/EEST) without hardcoding UTC offsets.

## Process & Workflow

**[2026-09-25]** Push PR branches with an explicit destination refspec — This workspace has `push.default=upstream`. A new branch created from `origin/main` tracked main, and `git push -u origin branchName` resolved to main. Use `git switch --no-track -c codex/name origin/main` and always `git push --set-upstream origin HEAD:refs/heads/codex/name`; verify remote ref and branch tracking before PR creation. An accidental task commit was reverted without rewriting history and its workflow cancelled before deployment.

**[2026-02-15]** Romanian time pluralization — "oră" (singular, 1 hour) vs "ore" (plural, 2+ hours). Format: "acum" (<30s), "X min" (1-59), "1 oră, Y min" (60-119), "X ore, Y min" (120+).

**[2026-07-29]** GitHub Free private repositories cannot rely on environment secrets or required-reviewer deployment gates — Keep a repository-secret + manual `workflow_dispatch` path for a private control-plane repo, or require GitHub Pro/Team before designing workflows around private environments. Separate secret synchronization from builds so checked-out public code never receives application runtime values.

**[2026-07-29]** Public contracts must be immutable and fully public at every reference — Pin machine consumers to a tagged release and digest, including the JSON Schema `$id`; keep the private control plane as canonical author and publish only a scrubbed contract bundle. Correct a bad published reference with a new patch tag instead of rewriting an existing release.

**[2026-07-29]** Multi-runtime portability needs capability profiles, not provider names — A manifest that hardcodes Node cannot honestly claim Worker portability. Keep the public ABI on Web Request/Response, declare tested runtime profiles, inject provider-specific transports, and deterministically bundle once per runtime family.

**[2026-07-29]** A minimal secret control plane should distribute, not decrypt or serve — Track only logical names, scopes, generations, and provider bindings; keep values in established secret stores and synchronize them through a no-checkout workflow. Homemade encryption, reversible git blobs, and runtime reveal APIs create a new high-risk system without improving provider runtime isolation.

---

## Archive

**[2026-02-14] Archived [2026-02-15]** No backend required — Superseded: the STB API now requires `User-Info` auth token, which means a proxy is mandatory. The "no backend" architecture is no longer viable.

**[2026-02-14] Archived [2026-02-15]** Custom headers cause CORS preflight failures / API works without them — Partially wrong: the API does NOT work without custom headers (returns 400). The CORS part is still true, but the fix is a proxy that injects headers, not omitting them.

**[2026-02-14] Archived [2026-02-15]** TRAM_LINES is a Set, not an array — Removed: `TRAM_LINES`, `LINE_ORDER`, and `LINE_COLORS` were deleted during the redesign. The app now shows all transport types and uses API-provided colors.

**[2026-02-14] Archived [2026-02-15]** Arrival time field mapping is tentative — Resolved: protobuf field mapping has been confirmed. Arrival data is in field 9 sub-messages, not fields 6/7/8. See `docs/proto-analysis.md` for evidence.

**[2026-07-19] Archived [2026-07-20]** Directional vehicle fallback must fail closed — Superseded by always fetching and displaying both route directions. The projection and turnaround heuristics added complexity while still hiding useful opposite-direction vehicles outside their narrow fallback conditions.

**[2026-07-21] Archived [2026-07-21]** The station "daily refresh" is metadata-only, not a catalog refresh — Resolved by replacing the metadata-only IndexedDB path with a versioned build-time catalog and a scheduled change-only TPBI regeneration. The generator now accepts both current numeric stop IDs and the legacy `1008-{id}` form.
### 2026-07-29 — Pin Wrangler when using current configuration schema

`wrangler.jsonc` features such as top-level `secrets.required` depend on current Wrangler schema support. Pin Wrangler and Workers types together, then verify with a dry-run; an older CLI may silently ignore unknown configuration fields.
