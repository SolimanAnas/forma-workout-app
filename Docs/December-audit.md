# Forma workout app · December 2026 audit

Reviewed the December 31 snapshot of `SolimanAnas/forma-workout-app`, master at `cddbf1e59896232adbf1195c869c575935830e0e`. This report changes documentation only.

**Release recommendation.** Prioritize camera shutdown and workout persistence before expanding diagnostics or relying on progression data. The automated suite covers the main workout journey well. Two additional checks reproduced lost XP and invalid calendar times. Keep physical sensor accuracy marked unverified.

## Findings in priority order

High means a potential privacy or durable data failure. Medium affects a feature or recovery path. Low covers maintenance and measurement. “Reproduced” means a local execution demonstrated the result. Other findings follow from code inspection and include a proposed verification step.

### 1. High · Camera startup can outlive the diagnostics screen

In `src/ui/screens/sensor-diag.ts:71–119`, Start assigns the source only after awaiting startup. Leaving during the permission prompt calls stop while the reference is still null. A late grant can start sampling after navigation. Two quick starts can also leave one stream unreachable. In `src/sensors/camera/camera-source.ts:60–97`, playback can reject after stream acquisition without stopping tracks. This concerns local capture. I found no camera upload in this path.

Allow one pending start, invalidate it on leave, release late streams and clean up on playback failure. Use a deferred mock for permission, navigate away, then resolve it. Assert that every track ends and no timer survives. Repeat with double activation and rejected playback.

### 2. High · Concurrent XP awards overwrite each other (reproduced)

`src/data/profile.ts:19–25` reads and writes in separate transactions. With a fresh profile and fake IndexedDB, the following returned **20** instead of **30**. This models overlapping saves from two tabs.

```sh
node --import tsx --input-type=module -e "import 'fake-indexeddb/auto'; import {getXp,addXp} from './src/data/profile.ts'; await getXp(); await Promise.all([addXp(10),addXp(20)]); console.log(await getXp())"
```

Read, initialize and update the profile inside one read-write transaction and await completion. Run the same assertion with both a new profile and an existing balance.

### 3. High · A completed workout can be only partly saved

`src/ui/screens/active-workout.ts:310–321,355–387` stores history with zero earned XP before `src/services/progression-service.ts:34–82` writes XP, records, levels and achievements separately. Even successful rep workouts leave zero in the history field. A later failure shows “Could not save workout” even when history and some rewards persisted. Repeating the session can duplicate credit.

Compute the award once, use a stable session ID and commit related writes atomically or persist a recoverable pending state. Inject an error after the profile write, reopen the app and retry. Expect one history row, matching XP and exactly one award.

### 4. Medium · Back navigation discards an unfinished session

`src/app/router.ts` replaces the route container. The leave handler in `src/ui/screens/active-workout.ts:325–358` stops the session without finalizing it. The results path also exits if detached. Hiding the navigation bar leaves browser Back available.

Offer resume or explicit discard for a nonempty session. Count three manual reps, go Back, return and finish. Verify recovery preserves three reps exactly once and cancelling an empty countdown creates no history.

### 5. Medium · Late workouts export an end time before the start (reproduced)

`src/services/calendar-export.ts:18–23` wraps the hour but keeps the start date. Both Google Calendar and ICS use this helper. Passing December 31 at 23:30 to `toICS` produced the following pair.

```text
DTSTART:20261231T233000
DTEND:20261231T003000
```

The end should be `20270101T003000`. Use the existing next-day helper on rollover. Test both exporters for 22:59, 23:00, 23:30, leap day and year end. Preserve floating local times and the all-day exclusive end.

### 6. Medium · Diagnostics retain recordings without an in-app cleanup path

`src/sensors/replay/recorder.ts:30–39` accumulates every sample until stop. `src/ui/screens/sensor-diag.ts:145–193` saves locally and suppresses save errors. The list and delete functions in `src/data/recordings.ts` have no application callers. A long run can consume memory and storage. Clearing site data also removes workout history.

Cap recording duration or samples, disclose retention, expose per-record deletion and distinguish capture from successful storage. Exercise quota failure, navigation during permission, and deletion while preserving workouts. Keep JSON download available after a failed save.

### 7. Medium · Hold milestones can arrive late

A qualifying plank is saved, then the hold branch returns before achievement evaluation (`src/ui/screens/active-workout.ts:379–386`). A later rep workout includes holds in total workout and streak counts (`src/services/progression-service.ts:69–82`). A first plank can therefore advance the dashboard without unlocking First Workout until another exercise.

Define eligibility once. If holds count, evaluate workout and streak milestones on completion while keeping rep XP separate. Test a hold-only first day and a seven-day hold streak.

### 8. Medium · Deployment runs independently of quality checks

`.github/workflows/deploy.yml` publishes on master after its own build. It does not wait for `ci.yml` lint, unit or browser results. Deploy uses Node 20 and ordinary npm ci while checks use Node 22 and disable install scripts. Repository settings may add protections outside these files.

Use a common runtime and install policy. Publish the artifact for the same SHA after required checks succeed. Verify a failing browser test prevents publication and a successful manual release still works.

### 9. Low · History processing grows with every workout

`src/data/workouts.ts:16–20` materializes the entire date index. `src/services/dashboard.ts:44–90` repeatedly scans it for daily and weekly totals, and progression rereads it on completion. This is a scaling risk. No device latency threshold was measured.

Benchmark 100 and 10,000 sessions on a low-end phone. Group days in one pass, use bounded index reads for recent activity and compare cached lifetime totals against a full rebuild.

### 10. Low · Documentation and maintenance drift

README line 24 reports 193 Vitest tests and 17 browser cases. This snapshot has 200 and 23. Link to CI results or generate counts. Root `test-cloud.ts` contains an unrelated addition example outside Vitest discovery. Confirm ownership before removing it. The existing documentation tree is lowercase `docs/`. This requested uppercase `Docs/` path is distinct on Linux and can merge visually on case-insensitive filesystems.

## Coverage and remaining checks

- **Scope.** Inventoried 449 tracked files including 108 under src, 202 public assets, 35 under tests, three browser specs and two workflows. Reviewed selected implementations across layers, configuration, tests, docs and build output. Binary assets were checked through build and browser coverage. This was a snapshot review, without a historical diff or individual visual sign-off for every illustration.
- **Architecture and sensors.** Domain code showed no direct browser API use in the scan. ActiveWorkout routes motion through SensorManager and supports manual fallback. Camera diagnostics use a separate source. Startup watchdogs check initial samples and calibration. Test loss of a previously healthy feed mid-set and confirm users can switch without double counting. Validate counts against annotated sets across iOS and Android, placements, tempos and idle periods before making accuracy claims.
- **Privacy and data portability.** IndexedDB uses additive migrations. Camera analysis samples brightness locally. Calendar links include titles and notes in a Google URL, and speech may use device network services, as described in public/privacy.html. Keep export intentional. Add a versioned workout backup and restore test before recommending site-data clearing. Check blocked upgrades with an older tab open.
- **Accessibility and UX.** Route heading focus, labeled navigation, reduced motion and quiet hold ticks have implementation or test coverage. Verify VoiceOver and TalkBack announcements, keyboard focus after results replace the active screen, large text and touch targets on hardware. Automated checks alone cannot establish WCAG conformance.
- **PWA and assets.** Production output precached 200 entries at 5,118.73 KiB. Main JS was 54.79 kB gzip and CSS 11.17 kB gzip. Posters use a separate runtime cache, so first offline access can lack a poster. Test cold install on slow mobile data, offline relaunch, cache eviction and an update waiting during an active workout. Track precache size as demonstrations grow.
- **Dependencies and operations.** The runtime dependency is idb. The locked install warned about deprecated glob and whatwg-encoding. Check the parent packages before upgrading and rerun build and offline tests. No external advisory assessment, live Pages configuration review, asset rights verification or physical exercise safety evaluation was performed.

## Verification

Ran locally with Node 24.22.3 and the committed lockfile using `npm ci --ignore-scripts`.

| Check                                 | Result                                                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| npm run typecheck and npm run lint    | Both passed                                                                                                             |
| npm test                              | 200 passed across 28 files                                                                                              |
| npm run build                         | TypeScript, Vite and service worker generation passed                                                                   |
| Playwright against production preview | 23 passed with two workers, including offline assets, responsive layouts, manual reps, timed holds and simulated motion |
| Additional targeted checks            | Concurrent XP and cross-midnight ICS failed as documented above                                                         |

Playwright used a temporary config pointing to system Chromium because the managed browser was absent. The temporary file was removed from the working tree. Safari, Firefox and real sensors were outside this run.
