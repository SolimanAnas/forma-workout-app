/** Daily challenge generation (spec §25). PURE domain — deterministic from the date. */

export interface DailyChallenge {
  id: string;
  date: string; // YYYY-MM-DD
  exerciseId: string;
  kind: 'reps' | 'duration';
  target: number;
  label: string;
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Deterministically pick a challenge for a date from the available exercises. Duration-type
 * exercises (e.g. plank) get a time target; the rest get a rep target.
 */
export function generateDailyChallenge(
  date: string,
  exercises: { id: string; type: string; difficulty?: number }[],
): DailyChallenge {
  if (exercises.length === 0) throw new Error('no exercises available');
  const h = hashString(date);
  const exercise = exercises[h % exercises.length];

  if (exercise.type === 'duration') {
    // Optional modest timer targets, not a prescribed workout or a test of fitness.
    const seconds = [10, 15, 20, 25][h % 4];
    return {
      id: `${date}:${exercise.id}:duration`,
      date,
      exerciseId: exercise.id,
      kind: 'duration',
      target: seconds,
      label: `Hold a ${exercise.id} for ${seconds}s`,
    };
  }

  const difficulty = exercise.difficulty ?? 2;
  const reps = (difficulty >= 4 ? [3, 4, 5, 6] : difficulty >= 3 ? [5, 6, 8, 10] : [8, 10, 12, 15])[
    h % 4
  ];
  return {
    id: `${date}:${exercise.id}:reps`,
    date,
    exerciseId: exercise.id,
    kind: 'reps',
    target: reps,
    label: `${reps} ${exercise.id} reps today`,
  };
}
