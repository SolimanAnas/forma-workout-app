import type { GymSlot, GymSplit, SlotOption } from './types';

const opt = (name: string, region: string): SlotOption => ({ name, region });
const slot = (
  id: string,
  category: string,
  target: string,
  sets: string,
  reps: string,
  options: SlotOption[],
  recommendedOption?: string,
  optional = false,
): GymSlot => ({ id, category, target, sets, reps, options, recommendedOption, optional });

// ── Option pools (reused across days) ──
const CHEST_PRESS = [
  opt('Bench Press', 'Flat press · chest'),
  opt('Incline Bench Press', 'Incline · chest'),
  opt('Dumbbell Bench Press', 'Flat press · chest'),
  opt('Machine Chest Press', 'Chest'),
];
const CHEST_INCLINE = [
  opt('Incline Dumbbell Press', 'Incline · chest'),
  opt('Incline Bench Press', 'Incline · chest'),
  opt('Incline Machine Press', 'Incline · chest'),
];
const CHEST_ISO = [
  opt('Pec Deck', 'Chest'),
  opt('Cable Fly', 'Chest'),
  opt('Dumbbell Fly', 'Chest'),
  opt('Chest Dips', 'Decline · chest'),
];
// Push-day chest: three purpose-built slots (Primary / Secondary / Isolation).
const CHEST_PRIMARY = [
  opt('Incline Bench Press', 'Incline · chest'),
  opt('Incline Dumbbell Press', 'Incline · chest'),
  opt('Incline Machine Press', 'Incline · chest'),
  opt('Bench Press', 'Flat press · chest'),
  opt('Dumbbell Bench Press', 'Flat press · chest'),
  opt('Machine Chest Press', 'Chest'),
];
const CHEST_SECONDARY = [
  opt('Bench Press', 'Flat press · chest'),
  opt('Dumbbell Bench Press', 'Flat press · chest'),
  opt('Machine Chest Press', 'Chest'),
  opt('Chest Dips', 'Decline · chest'),
  opt('Decline Bench Press', 'Decline · chest'),
];
const CHEST_ISOLATION = [
  opt('Pec Deck', 'Chest'),
  opt('Cable Fly', 'Chest'),
  opt('Dumbbell Fly', 'Chest'),
  opt('Low-to-High Cable Fly', 'Incline · chest'),
  opt('High-to-Low Cable Fly', 'Decline · chest'),
];
const SHOULDER_PRESS = [
  opt('Overhead Press', 'Front Delts'),
  opt('Dumbbell Shoulder Press', 'Front Delts'),
  opt('Machine Shoulder Press', 'Front Delts'),
];
const SIDE_DELTS = [
  opt('Dumbbell Lateral Raise', 'Side Delts'),
  opt('Cable Lateral Raise', 'Side Delts'),
  opt('Machine Lateral Raise', 'Side Delts'),
];
const REAR_DELTS = [
  opt('Face Pull', 'Rear Delts'),
  opt('Reverse Pec Deck', 'Rear Delts'),
  opt('Rear Delt Fly', 'Rear Delts'),
];
const TRI_OVERHEAD = [
  opt('Cable Overhead Extension', 'Triceps · overhead'),
  opt('Dumbbell Overhead Extension', 'Triceps · overhead'),
  opt('Skull Crushers', 'Triceps · overhead'),
];
const TRI_PUSHDOWN = [
  opt('Rope Pushdown', 'Triceps · pushdown'),
  opt('V-Bar Pushdown', 'Triceps · pushdown'),
  opt('Straight-Bar Pushdown', 'Triceps · pushdown'),
];
const VERTICAL_PULL = [
  opt('Lat Pulldown', 'Lats'),
  opt('Pull-up', 'Lats'),
  opt('Assisted Pull-up', 'Lats'),
  opt('Chin-up', 'Lats'),
  opt('Neutral-Grip Pulldown', 'Lats'),
];
const HORIZONTAL_ROW = [
  opt('Chest-Supported Row', 'Upper back'),
  opt('Seated Cable Row', 'Upper back'),
  opt('Barbell Row', 'Upper back'),
  opt('T-Bar Row', 'Upper back'),
];
const DEADLIFT_HINGE = [
  opt('Trap-Bar Deadlift', 'Hips · back'),
  opt('Deadlift', 'Hips · back'),
  opt('Rack Pull', 'Hips · back'),
];
const BICEPS_CURL = [
  opt('Barbell Curl', 'Biceps'),
  opt('EZ-Bar Curl', 'Biceps'),
  opt('Dumbbell Curl', 'Biceps'),
  opt('Cable Curl', 'Biceps'),
];
const BICEPS_HAMMER = [
  opt('Hammer Curl', 'Elbow flexors'),
  opt('Rope Hammer Curl', 'Elbow flexors'),
  opt('Incline Curl', 'Biceps · incline'),
];
const SQUAT_MAIN = [
  opt('Leg Press', 'Quads'),
  opt('Goblet Squat', 'Quads · glutes'),
  opt('Back Squat', 'Quads'),
  opt('Front Squat', 'Quads'),
  opt('Hack Squat', 'Quads'),
];
const QUAD_ISO = [
  opt('Leg Extension', 'Quads'),
  opt('Sissy Squat', 'Quads'),
  opt('Supported Split Squat', 'Quads · glutes'),
];
const HAM_HINGE = [
  opt('Romanian Deadlift', 'Hamstrings'),
  opt('Dumbbell Romanian Deadlift', 'Hamstrings'),
  opt('Stiff-Leg Deadlift', 'Hamstrings'),
  opt('Good Morning', 'Hamstrings'),
];
const HAM_CURL = [opt('Lying Leg Curl', 'Hamstrings'), opt('Seated Leg Curl', 'Hamstrings')];
const GLUTES = [
  opt('Hip Thrust', 'Glutes'),
  opt('Bulgarian Split Squat', 'Glutes'),
  opt('Walking Lunge', 'Glutes'),
];
const CALVES = [
  opt('Standing Calf Raise', 'Calves'),
  opt('Seated Calf Raise', 'Calves'),
  opt('Leg-Press Calf Raise', 'Calves'),
];
const ABS = [
  opt('Plank', 'Core'),
  opt('Dead Bug', 'Core'),
  opt('Cable Crunch', 'Abs'),
  opt('Hanging Leg Raise', 'Abs'),
];

/** Generic accessory pool for user-added slots. */
export const ACCESSORY_POOL: SlotOption[] = [
  ...SIDE_DELTS,
  ...REAR_DELTS,
  ...BICEPS_CURL,
  ...TRI_PUSHDOWN,
  ...CALVES,
  ...ABS,
];

export const GYM_SPLITS: readonly GymSplit[] = [
  {
    id: 'ppl',
    short: 'PPL',
    name: 'Push / Pull / Legs',
    description:
      'Train push, pull and legs across separate sessions. Start with three days; repeat only if recovered.',
    level: 'Intermediate · 3–6 days/week',
    schedule:
      'Mon Push · Wed Pull · Fri Legs. A six-day repeat is optional for experienced lifters; keep at least one rest day and reduce volume if recovery suffers.',
    days: [
      {
        id: 'push',
        name: 'Push',
        focus: 'Chest · Shoulders · Triceps',
        slots: [
          slot(
            'push-chest-primary',
            'Chest',
            'Primary Press',
            '2–3',
            '6–10',
            CHEST_PRIMARY,
            'Incline Bench Press',
          ),
          slot(
            'push-chest-secondary',
            'Chest',
            'Secondary Press',
            '2–3',
            '8–12',
            CHEST_SECONDARY,
            'Bench Press',
          ),
          slot('push-chest-iso', 'Chest', 'Isolation', '2–3', '12–15', CHEST_ISOLATION, 'Pec Deck'),
          slot('push-sh-press', 'Shoulders', 'Shoulder Press', '2–3', '6–10', SHOULDER_PRESS),
          slot('push-sh-side', 'Shoulders', 'Side Delts', '2–3', '12–20', SIDE_DELTS),
          slot('push-tri-oh', 'Triceps', 'Overhead', '2–3', '10–15', TRI_OVERHEAD),
          slot('push-tri-pd', 'Triceps', 'Pushdown', '2–3', '10–15', TRI_PUSHDOWN),
        ],
      },
      {
        id: 'pull',
        name: 'Pull',
        focus: 'Back · Biceps · Rear Delts',
        slots: [
          slot('pull-vert', 'Back', 'Vertical Pull', '2–3', '6–12', VERTICAL_PULL),
          slot('pull-horiz', 'Back', 'Horizontal Row', '2–3', '8–12', HORIZONTAL_ROW),
          slot(
            'pull-hinge',
            'Back',
            'Deadlift / Hinge',
            '2–3',
            '5–8',
            DEADLIFT_HINGE,
            undefined,
            true,
          ),
          slot('pull-rear', 'Rear Delts', 'Rear Delts', '2–3', '15–20', REAR_DELTS),
          slot('pull-bi-curl', 'Biceps', 'Curl', '2–3', '8–12', BICEPS_CURL),
          slot('pull-bi-hammer', 'Biceps', 'Hammer', '2–3', '10–15', BICEPS_HAMMER),
        ],
      },
      {
        id: 'legs',
        name: 'Legs',
        focus: 'Quads · Hamstrings · Glutes · Calves',
        slots: [
          slot('legs-squat', 'Quads', 'Squat / Main', '2–3', '5–10', SQUAT_MAIN),
          slot('legs-quad-iso', 'Quads', 'Quad Isolation', '2–3', '12–20', QUAD_ISO),
          slot('legs-hinge', 'Hamstrings', 'Hinge', '2–3', '8–12', HAM_HINGE),
          slot('legs-ham-curl', 'Hamstrings', 'Hamstring Curl', '2–3', '10–15', HAM_CURL),
          slot('legs-glutes', 'Glutes', 'Glutes', '2–3', '8–12', GLUTES),
          slot('legs-calves', 'Calves', 'Calves', '2–3', '12–20', CALVES),
        ],
      },
    ],
  },
  {
    id: 'upper-lower',
    short: 'U/L',
    name: 'Upper / Lower',
    description: 'Alternate upper and lower body, leaving recovery between repeated muscle groups.',
    level: 'Intermediate · 4 days/week',
    schedule: 'Mon Upper · Tue Lower · Thu Upper · Fri Lower; other days rest or easy activity.',
    days: [
      {
        id: 'upper',
        name: 'Upper',
        focus: 'Chest · Back · Shoulders · Arms',
        slots: [
          slot('u-chest', 'Chest', 'Chest Press', '2–3', '6–10', CHEST_PRESS),
          slot('u-row', 'Back', 'Horizontal Row', '2–3', '8–12', HORIZONTAL_ROW),
          slot('u-vpull', 'Back', 'Vertical Pull', '2–3', '8–12', VERTICAL_PULL),
          slot('u-sh', 'Shoulders', 'Shoulder Press', '2–3', '6–10', SHOULDER_PRESS),
          slot('u-side', 'Shoulders', 'Side Delts', '2–3', '12–20', SIDE_DELTS),
          slot('u-bi', 'Biceps', 'Curl', '2–3', '8–12', BICEPS_CURL),
          slot('u-tri', 'Triceps', 'Pushdown', '2–3', '10–15', TRI_PUSHDOWN),
        ],
      },
      {
        id: 'lower',
        name: 'Lower',
        focus: 'Quads · Hamstrings · Glutes · Calves · Core',
        slots: [
          slot('l-squat', 'Quads', 'Squat / Main', '2–3', '5–10', SQUAT_MAIN),
          slot('l-hinge', 'Hamstrings', 'Hinge', '2–3', '8–12', HAM_HINGE),
          slot('l-quad', 'Quads', 'Quad Isolation', '2–3', '12–20', QUAD_ISO),
          slot('l-ham', 'Hamstrings', 'Hamstring Curl', '2–3', '10–15', HAM_CURL),
          slot('l-calf', 'Calves', 'Calves', '2–3', '12–20', CALVES),
          slot('l-abs', 'Core', 'Abs', '2–3', '10–15', ABS),
        ],
      },
    ],
  },
  {
    id: 'full-body',
    short: 'FB',
    name: 'Full Body',
    description:
      'Start here if new to the gym. Alternate two balanced sessions focused on the main movement patterns.',
    level: 'Beginner · 2–3 days/week',
    schedule: 'Mon Day A · Thu Day B. If adding a third day, alternate A/B on nonconsecutive days.',
    days: [
      {
        id: 'fb-a',
        name: 'Day A',
        focus: 'Full body',
        slots: [
          slot('fba-squat', 'Quads', 'Squat', '1–2', '8–12', SQUAT_MAIN, 'Leg Press'),
          slot(
            'fba-hinge',
            'Hips',
            'Hip hinge',
            '1–2',
            '8–12',
            HAM_HINGE,
            'Dumbbell Romanian Deadlift',
          ),
          slot(
            'fba-chest',
            'Chest',
            'Chest Press',
            '1–2',
            '8–12',
            CHEST_PRESS,
            'Machine Chest Press',
          ),
          slot('fba-row', 'Back', 'Row', '1–2', '8–12', HORIZONTAL_ROW),
          slot(
            'fba-sh',
            'Shoulders',
            'Shoulder Press',
            '1–2',
            '8–12',
            SHOULDER_PRESS,
            'Machine Shoulder Press',
            true,
          ),
          slot('fba-calf', 'Calves', 'Calves', '1–2', '10–15', CALVES, undefined, true),
          slot('fba-core', 'Core', 'Trunk control', '1–2', '6–10', ABS, 'Dead Bug', true),
        ],
      },
      {
        id: 'fb-b',
        name: 'Day B',
        focus: 'Full body',
        slots: [
          slot(
            'fbb-hinge',
            'Hamstrings',
            'Hip hinge',
            '1–2',
            '8–12',
            [...HAM_HINGE, ...DEADLIFT_HINGE],
            'Dumbbell Romanian Deadlift',
          ),
          slot('fbb-chest', 'Chest', 'Incline Press', '1–2', '8–12', CHEST_INCLINE),
          slot('fbb-vpull', 'Back', 'Vertical Pull', '1–2', '8–12', VERTICAL_PULL),
          slot(
            'fbb-quad',
            'Quads',
            'Knee-dominant',
            '1–2',
            '8–12',
            [...SQUAT_MAIN, ...QUAD_ISO],
            'Leg Press',
          ),
          slot('fbb-bi', 'Biceps', 'Curl', '1–2', '10–15', BICEPS_CURL, 'Dumbbell Curl', true),
          slot('fbb-core', 'Core', 'Trunk control', '1–2', '6–10', ABS, 'Plank', true),
        ],
      },
    ],
  },
  {
    id: 'bro-split',
    short: 'BRO',
    name: 'Bro Split',
    description:
      'A body-part split for experienced lifters who enjoy focused sessions. Not required for progress.',
    level: 'Experienced · 5 days/week',
    schedule: 'Mon Chest · Tue Back · Wed Legs · Thu rest · Fri Shoulders · Sat Arms · Sun rest.',
    days: [
      {
        id: 'chest',
        name: 'Chest',
        focus: 'Chest',
        slots: [
          slot('bro-chest-main', 'Chest', 'Main Press', '2–3', '6–10', CHEST_PRESS),
          slot('bro-chest-inc', 'Chest', 'Incline', '2–3', '8–12', CHEST_INCLINE),
          slot('bro-chest-iso', 'Chest', 'Isolation', '2–3', '12–15', CHEST_ISO),
        ],
      },
      {
        id: 'back',
        name: 'Back',
        focus: 'Back',
        slots: [
          slot('bro-back-vert', 'Back', 'Vertical Pull', '2–3', '6–12', VERTICAL_PULL),
          slot('bro-back-horiz', 'Back', 'Horizontal Row', '2–3', '8–12', HORIZONTAL_ROW),
          slot('bro-back-hinge', 'Back', 'Deadlift / Hinge', '2–3', '5–8', DEADLIFT_HINGE),
          slot('bro-back-rear', 'Rear Delts', 'Rear Delts', '2–3', '15–20', REAR_DELTS),
        ],
      },
      {
        id: 'legs',
        name: 'Legs',
        focus: 'Legs',
        slots: [
          slot('bro-legs-squat', 'Quads', 'Squat / Main', '2–3', '5–10', SQUAT_MAIN),
          slot('bro-legs-hinge', 'Hamstrings', 'Hinge', '2–3', '8–12', HAM_HINGE),
          slot('bro-legs-ham', 'Hamstrings', 'Hamstring Curl', '2–3', '10–15', HAM_CURL),
          slot('bro-legs-calf', 'Calves', 'Calves', '2–3', '12–20', CALVES),
        ],
      },
      {
        id: 'shoulders',
        name: 'Shoulders',
        focus: 'Shoulders',
        slots: [
          slot('bro-sh-press', 'Shoulders', 'Shoulder Press', '2–3', '6–10', SHOULDER_PRESS),
          slot('bro-sh-side', 'Shoulders', 'Side Delts', '2–3', '12–20', SIDE_DELTS),
          slot('bro-sh-rear', 'Shoulders', 'Rear Delts', '2–3', '15–20', REAR_DELTS),
        ],
      },
      {
        id: 'arms',
        name: 'Arms',
        focus: 'Biceps · Triceps',
        slots: [
          slot('bro-arms-bi', 'Biceps', 'Curl', '2–3', '8–12', BICEPS_CURL),
          slot('bro-arms-hammer', 'Biceps', 'Hammer', '2–3', '10–15', BICEPS_HAMMER),
          slot('bro-arms-tri-oh', 'Triceps', 'Overhead', '2–3', '10–15', TRI_OVERHEAD),
          slot('bro-arms-tri-pd', 'Triceps', 'Pushdown', '2–3', '10–15', TRI_PUSHDOWN),
        ],
      },
    ],
  },
];

export function getGymSplit(id: string): GymSplit | undefined {
  return GYM_SPLITS.find((s) => s.id === id);
}
