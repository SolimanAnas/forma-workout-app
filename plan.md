# Forma recovery plan

Baseline: `44422105a07b451542b0f53b895872bee8efb667` (master), 30 Dec 2026.
Scope: repair and refine the existing TypeScript/Vite PWA, not a rewrite. Keep offline-first behavior, existing IndexedDB schema/version and saved records; no data migrations or production DB operations. Preserve honest sensor capability labels and unvalidated hardware status.

## Baseline

- Typecheck, lint, production build, 152 tests across 22 files pass.
- Production JS ~36.7 KiB gzip; service-worker precache ~2.04 MiB. Original illustration sources are ~57 MiB but not included in dist; keep originals.
- Existing desktop-only E2E misses narrow phone/foldable and short landscape layouts. Local browser executable is absent; Playwright's browser download returned HTTP 403. Add CI browser checks and test the production build on actual phones before release.

## P0 — correctness, safety, trust

- [x] Honor disabled sensor counting and denied permission through the actual session start; prevent async startup from restarting a disposed workout.
- [x] Make Plank/Side Plank timed holds, not rep targets. No inferred form or automatic hold verification. Use existing duration fields; do not reinterpret historical reps as seconds. Holds have no rep XP; separate hold achievements and PRs remain a future feature.
- [x] Fix challenges so targets scale by exercise difficulty and date in the user's local timezone, not UTC. Start challenge with remaining target; make completion visible. Keep targets optional and avoid training-to-failure messaging.
- [x] If leaving setup while motion permission is pending, don't unexpectedly launch a session; ensure active workout cleanup on route changes and no start after finishing during countdown.
- [x] Garage/gym prescriptions: don't prescribe plank reps, correct mislabeled exercise slots, clarify checklists versus logged workouts; avoid claims of muscle isolation or superiority.
- [x] Clarify the source/scope of rep estimates and manual counting, safe phone placement, and optional exercise intensity. Reference NHS strength guidance (https://www.nhs.uk/live-well/exercise/how-to-improve-strength-flexibility/) and CDC activity guidance (https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html). These are general educational guides, not individually validated prescriptions.

## P1 — UI/UX refinement

- [x] Address grid min-content overflow, narrow action rows, long names, calendar/stepper controls, touch targets, side notches and short-height workout controls. Chromium viewport regression passed in CI; physical safe-area testing remains; no global overflow masking.
- [x] Refine dark/light palettes (mint/jade, charcoal and ivory), hierarchy, cards, primary actions and compact controls. Restore the existing Progress screen and move detailed history away from Today.
- [x] Include primary/secondary muscles in search; retain clear empty results. Show whole posters using contain instead of cropping. Text technique instructions and small image fallback work offline.
- [x] Make settings' external avatar offline-safe; keep the public developer credit and do not add tracking. Avoid unverified version claims.
- [x] Prevent update notices from covering essential workout controls; defer refresh during active sessions.

## P2 — subsequent work (not release claims)

- [ ] Validate each movement on real Android/iOS hardware across placements and device rates; record false-positive/negative counts. Motion/no-touch and fitness guidance must not be advertised as medically validated.
- [ ] Design real gym session history, load/sets/reps/rest and persistence of custom slots; clarify current session-only additions. Requires product decision before altering persistent model.
- [ ] Review exercise illustrations (including the leg-flutters poster derived from icon art), every program's progression/recovery, unilateral rep definitions, camera fallback, rest/pause semantics, and assistance/substitutions with a qualified fitness reviewer.
- [ ] Audit coach privacy (OS speech service), permission UX, storage failure and export/restore, app install/update and cache isolation across same-origin apps. No new backend.
- [ ] Revisit max-set PR semantics, volume estimates, progression caps, long-term chart/history drill-down, localization, and accessibility at 200% zoom. Do not alter historical scores.
- [ ] Run physical Android portrait/landscape, foldable, iOS Safari, offline/airplane mode, permission denied, lock/unlock, long workout and recovery tests.

## Completion gates

Verify exact source with typecheck, unit, lint, build; browser CI with desktop and mobile viewports, key routes, real layout bounds and manual workout. Document failures and untested hardware honestly. Open a reviewable PR, no automatic production deployment.

## First-pass verification

- 159 unit/integration tests (24 files), typecheck, lint, build passed locally. Build JS ~39.8 KiB gzip; precache 50 entries (~2.06 MiB) including offline privacy policy.
- Added PR-only CI coverage (also runs on master pushes): local-day checks in Dubai/New York, 12 Chromium E2E cases including compact 320px, 390px, foldable 672px, short landscape, and tablet widths in both themes. Local browser download was blocked, but GitHub Actions run [52836719361](https://github.com/SolimanAnas/forma-workout-app/actions/runs/52836719361) on commit `81254f4` passed all 12 E2E tests (18.4s), including five viewport sizes in both color schemes, offline reload, manual reps, hold-time history and challenge targets. Both CI jobs passed.
- New tests cover safe manual sensor mode, delayed sensor startup, duration completion/early stop, realistic target ranges, and local midnight (including DST).
- No database schema/version, production data, signing or hosting settings changed. Existing workout storage API used for manually timed holds; legacy records preserved.

### Review follow-up (before merge)

- [x] A separate manual-counting control replaces accidental stage taps during motion workouts. Manual counting is still accessible when motion is unavailable or tap-to-count is off.
- [x] Request and release the screen wake lock while working out, including countdown; re-request on returning to visible rep sessions. If unsupported or revoked, explain that the display must stay awake; interrupted holds preserve only elapsed visible time and report the interruption.
- [x] Keep timer/rest ticks out of the screen-reader live region; announce reps and completion, with no repeated DOM writes for unchanged rep values.
- [x] Migrate only Forma poster URLs from the legacy generic cache, preserving fresher copies and sibling apps' entries.
- [x] Format files touched by this PR and add a changed-file Prettier gate to CI; unrelated legacy formatting remains a separate cleanup.
- Real-device sleep/low-power and TalkBack/VoiceOver behavior remain physical test gates.

## Content refresh

See [content audit](docs/content-audit.md) for the exercise-library and gym-program changes, references, exclusions, and remaining independent technique review. Original exercise IDs and storage schema remain unchanged.

- [x] Replace individual motion peaks with complete-cycle gating across all 16 motion exercises; stop partial cycles at rest and interruptions. Phone-specific validation remains outstanding.

- [x] Gym search: deduplicated exercise and muscle catalogue with compatible day links, live slot-option filters, and explicit selection. No storage/schema change.

## Step-by-step demonstrations

- Added [21 demonstration sequences with screenshots and movement references](docs/demonstrations/README.md). The eight home guides have 33 steps and 37 frames. Dead Bug offers front and side views of all four steps. Changing angles pauses playback and preserves the current step. Refined Jump Rope rope path and Romanian Deadlift hip hinge after visual review. The 13 gym movements have 39 frames across the four deadlift variations, Good Morning, supported leg work, hip thrust, the three cable fly directions, face pull and T-bar row.
- Existing gallery art stays in place. The viewer uses manual Previous and Next controls with captions and a step indicator. Playback starts only on request, advances every three seconds and is unavailable with reduced motion. Gym results, selected slots and the gym checklist open a dedicated guide when the exercise name or thumbnail is pressed. The guide loads the existing sequence on demand, or the existing reference image and short technique cues when a sequence is unavailable. No guide opens during active sensor counting.
- The 76 transparent WebPs add 1,703,646 bytes. Production precache increased from 124 entries at 3,432.97 KiB to 200 at 5,104.20 KiB. Screenshots, corrected-frame contact sheets and source sheets stay outside the runtime cache.
- Checked 320 × 640 and 390 × 844 portrait, 672 × 800 foldable and 844 × 390 landscape in Chromium. Verified step order, keyboard navigation, reduced motion, search preservation and offline decoding after service worker activation. Preserve the existing independent trainer and physical-device review before release.

### Gym exercise guide shortcuts

- Every gym exercise opens a keyboard-accessible dialog from its name or image; separate Change and checklist controls preserve selection and completion state. All 71 entries have an existing illustrated reference or sequence and original concise technique cues. Multi-frame demonstrations are reused, and single-image references are explicitly distinguished. No additional images or runtime asset precache entries; no changes to workout detection or storage. Independent technique review and physical phone testing remain open.

### Graphics and guide navigation follow-up

- Gym guide history uses a single restorable entry; Back dismisses it, Forward restores it, and Close/Escape/outside dismissal consumes it without adding another entry. Route changes preserve regular navigation.
- Failed demonstration and reference images show a readable fallback while written steps and navigation remain available. Valid subsequent frames clear the fallback.
- Existing poster cleanup is scoped to Forma (sibling cache entries stay intact); original artwork source files remain. Physical Android/iOS Back/swipe-back and the pending artwork/trainer corrections remain explicit manual gates.
