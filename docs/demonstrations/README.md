# Forma exercise demonstrations

Open **Step by step** on a home exercise or **Exercise steps** on a gym search result or selected slot. Previous and Next stop playback. Play advances every three seconds. Reduced motion keeps the manual controls and hides Play. During a workout the viewer is absent.

Sequences link to complete Chromium captures in step order; the two corrected rows instead show labeled contact sheets of the exact replacement assets (not browser captures). All captions are HTML. The 416 × 416 transparent WebPs in `public/demos` use the same ID as their gallery artwork. Only the individual frames enter the offline cache.

| Sequence screenshots                                               | Frames |    WebP bytes |
| ------------------------------------------------------------------ | -----: | ------------: |
| [Bird Dog](bird-dog.webp)                                          |      4 |        96,300 |
| [Burpee](burpee.webp)                                              |      6 |        72,452 |
| [Dead Bug · side](dead-bug-side.webp)                              |      4 |        67,586 |
| [Dead Bug · front](dead-bug.webp)                                  |      4 |        91,554 |
| [Jump Rope · corrected frames](jump-rope.webp)                     |      4 |        93,156 |
| [Jump Squat](jump-squat.webp)                                      |      4 |        64,258 |
| [Mountain Climbers](mountain-climbers.webp)                        |      4 |        89,956 |
| [Reverse Lunge](reverse-lunge.webp)                                |      4 |        57,816 |
| [Russian Twist](russian-twist.webp)                                |      3 |        63,308 |
| [Bulgarian Split Squat](gym-bulgarian-split-squat.webp)            |      3 |        61,822 |
| [Cable Fly](gym-cable-fly.webp)                                    |      3 |        99,576 |
| [Deadlift](gym-deadlift.webp)                                      |      3 |        70,502 |
| [Face Pull](gym-face-pull.webp)                                    |      3 |        85,240 |
| [Good Morning](gym-good-morning.webp)                              |      3 |        62,592 |
| [High-to-Low Cable Fly](gym-high-to-low-cable-fly.webp)            |      3 |       105,796 |
| [Hip Thrust](gym-hip-thrust.webp)                                  |      3 |        75,216 |
| [Low-to-High Cable Fly](gym-low-to-high-cable-fly.webp)            |      3 |       108,928 |
| [Romanian Deadlift · corrected frames](gym-romanian-deadlift.webp) |      3 |        62,282 |
| [Sissy Squat](gym-sissy-squat.webp)                                |      3 |        58,304 |
| [Stiff-Leg Deadlift](gym-stiff-leg-deadlift.webp)                  |      3 |        64,866 |
| [T-Bar Row](gym-t-bar-row.webp)                                    |      3 |        78,588 |
| [Trap-Bar Deadlift](gym-trap-bar-deadlift.webp)                    |      3 |        73,548 |
| **Total**                                                          | **76** | **1,703,646** |

## Movement review

The existing [home guides](../../src/domain/exercise/howto.ts) determine the variations. Burpee shows the optional push-up and jump. Dead Bug uses the leg-only alternative. Switch between Front view and Side view to compare the same step. Changing angles pauses playback. Russian Twist uses grounded feet and no weight. These sequences show key positions and do not change what counts as a repetition.

The visual review checked arm and leg alternation, bar position, grip, foot and bench contact, and cable direction. Jump Rope now shows the overhead swing, airborne under-foot pass and behind-body return. Romanian Deadlift now shows a higher-hip hinge with modest knee flexion, distinct from a squat. Camera angle and equipment details can vary slightly between generated poses. A qualified trainer should review the demonstrations before instructional use. The following sources were used for movement descriptions only.

- [AAOS spine conditioning, Bird Dog](https://orthoinfo.aaos.org/en/recovery/spine-conditioning-program/) for opposite arm and leg reaches.
- StrengthLog on [Mountain Climbers](https://www.strengthlog.com/mountain-climbers/), [Jump Squat](https://www.strengthlog.com/jump-squat/), [Dead Bug](https://www.strengthlog.com/dead-bug/) and [trunk rotation](https://www.strengthlog.com/russian-twist/). Forma keeps both arms raised for Dead Bug.
- StrengthLog on [Deadlift](https://www.strengthlog.com/deadlift/), [Romanian Deadlift](https://www.strengthlog.com/romanian-deadlift/), [Stiff-Leg Deadlift](https://www.strengthlog.com/stiff-legged-deadlift/), [Trap-Bar Deadlift](https://www.strengthlog.com/trap-bar-deadlift-with-high-handles/), [Good Morning](https://www.strengthlog.com/good-morning/), [Bulgarian Split Squat](https://www.strengthlog.com/bulgarian-split-squat/) and [Hip Thrust](https://www.strengthlog.com/hip-thrust/).
- [Muscle & Strength on Sissy Squat](https://www.muscleandstrength.com/exercises/sissy-squat.html) for the supported backward lean.
- StrengthLog on [cable fly](https://www.strengthlog.com/standing-cable-chest-fly/), [Face Pull](https://www.strengthlog.com/face-pull/) and [T-Bar Row](https://www.strengthlog.com/t-bar-row/). The gym artwork determines the pulley heights and anchored bar variation.
- [Free Exercise DB](https://github.com/yuhonas/free-exercise-db/blob/main/dist/exercises.json) as a supplemental text reference for Burpees, Rope Jumping, the backward step in Dumbbell Rear Lunge and the two cable crossover directions.
