# Forma content audit

December 2026. This is general adult fitness education, not individualized training or a clinical assessment. No database/schema changes, no third-party media fetched, no motion profile fabricated. Existing exercise IDs, saved selections, XP rules, and original daily challenge rotation are preserved.

## Changes

- 24 exercise guides: each provides purpose, equipment, controlled technique, a common mistake, an easier variation, explicit rep/timer convention and a modest editable starting target.
- Added 6 manual-only options: wall push-up, chair sit-to-stand, glute bridge, reverse lunge, bird dog, dead bug. They use six user-provided exercise illustrations, split from a transparent sprite sheet and optimized for offline use; no unvalidated motion detection. Their identifiers do not replace legacy IDs.
- Retired old mascot posters as instructional material (inconsistent poses, tiny embedded text, mismatched imagery). Original assets retained; decorative square art stays. Text is authoritative within the app, not a form-quality guarantee.
- Three starter routines with movement-by-movement links; no claim of automated circuits or gym history.
- Per-exercise parameters avoid carrying high-volume settings from easy movements into harder ones. Timed mode is a time window, not a pressure to perform maximum reps. Pauses/rest and finishing early are encouraged as appropriate; no new pause control is claimed.
- Gym templates include example weeks, recovery, conservative set ranges, beginner Full Body A/B, optional accessories, clearer movement labels. Existing selection identifiers preserved. Suggestions are editable through existing slot choices; equipment alternatives don't guarantee safety for an individual.
- Existing activity levels are identified as logging milestones, not individualized exercise prescriptions; muscle distribution is a rep-based estimate. Did not alter stored XP, PRs or progression records.

## Sources consulted

- ACSM, [2026 resistance-training position stand summary](https://acsm.org/resistance-training-guidelines-update-2026/): regular participation, gradual individualized loading, avoiding unnecessary complex programs and training to failure.
- NHS, [Strength exercises](https://www.nhs.uk/live-well/exercise/strength-exercises/): supported beginner movement patterns and gradual repetition increases.
- NHS, [Strength and flexibility](https://www.nhs.uk/live-well/exercise/how-to-improve-strength-flexibility/): broad adult activity guidance.
- NHS, [Warm-up and exercise safety](https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/): warm-up, suitability caveats, stopping when unwell.
- CDC, [Measuring activity intensity](https://www.cdc.gov/physical-activity-basics/measuring/index.html): conversation-based pace guidance.
- ACE, [Exercise library](https://www.acefitness.org/resources/everyone/exercise-library/): movement references, not copied images or text.

These references inform the product's original general guidance. Exact routines, illustrations, moderate targets and category assignments are product suggestions; not validated prescriptions. Qualified fitness review of every movement, including variations and gym options, and physical motion/screen-lock/accessibility tests remain release gates. No sensor accuracy or medical efficacy is asserted.

All 24 416 × 416 WebP tiles are illustrative, not form validation. The dead bug tile depicts a leg-only variation; follow the written cue to keep the head relaxed. The remaining 18 illustrations are cut from three additional user-provided sheets, matching the same model and background. All 24 runtime thumbnails and exercise detail artwork now use these illustrations. Legacy mascot posters remain archived in the repository and are no longer referenced at runtime.

## Motion-cycle follow-up

The previous counter used a positive acceleration peak plus threshold exit, which could count the braking pulse and the opposite-direction movement as separate repetitions. New profile-specific cycle gates estimate completed movements only: neutral → excursion → neutral for angular exercises, standing → descent → near-horizontal torso → return through descent → standing for burpees, squat plus flight/landing for jump squats, flight/landing for jump rope, yaw excursion/return for twists, and signed displacement rise/return for calf raises. A sensor interruption discards partial cycles; resting/background movement is excluded. Before attempting automatic counting, securely mount the phone as directed and hold the starting position until Ready. A single phone cannot verify limb positions, every burpee stage, rope clearance, or exercise form. Alternating moves may observe only the mounted limb; use manual counting for both sides or when the signal is unsuitable. Thresholds are initial conservative estimates, tested on synthetic complete and incomplete movements, not yet validated on physical phones.

The original mascot conversion utility now writes to an archive directory rather than overwriting the live illustrations.
