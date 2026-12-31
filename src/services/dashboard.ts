import { getXp } from '../data/profile';
import { listWorkouts } from '../data/workouts';
import { listPRs } from '../data/records';
import { listProgression } from '../data/progression';
import { levelProgress, xpForReps, type LevelProgress } from '../domain/progression/xp';
import { computeStreak } from '../domain/progression/streak';
import { muscleVolume } from '../domain/progression/volume';
import { generateDailyChallenge, type DailyChallenge } from '../domain/progression/challenges';
import { getExerciseById, EXERCISE_DEFINITIONS } from '../domain/exercise/definitions';
import type { WorkoutRecord } from '../data/schema';

import { localDayIndex, localDayKey, localDayLabel } from '../domain/progression/local-day';

interface WorkoutExerciseEntry {
  exerciseId: string;
  reps: number;
}

function entriesOf(workout: WorkoutRecord): WorkoutExerciseEntry[] {
  return (workout.exercises as WorkoutExerciseEntry[]).filter(
    (e) => e && typeof e.exerciseId === 'string' && typeof e.reps === 'number',
  );
}

export interface DashboardData {
  xp: number;
  progress: LevelProgress;
  streak: number;
  totalWorkouts: number;
  totalReps: number;
  today: { workouts: number; reps: number; xp: number };
  /** Reps logged today per exercise id (e.g. progress toward the daily challenge). */
  todayByExercise: Record<string, number>;
  todayHoldByExercise: Record<string, number>;
  recent: WorkoutRecord[];
  prs: { exerciseId: string; metric: string; value: number }[];
  muscle: Record<string, number>;
  perExercise: { exerciseId: string; level: number; target: { sets: number; reps: number } }[];
  challenge: DailyChallenge;
  /** Reps per day for the last 7 days (oldest → newest). */
  week: { label: string; reps: number; active: boolean }[];
}

export async function loadDashboard(now: number = Date.now()): Promise<DashboardData> {
  const [xp, workouts, prs, progression] = await Promise.all([
    getXp(),
    listWorkouts(),
    listPRs(),
    listProgression(),
  ]);

  const today = localDayIndex(now);
  const todayWorkouts = workouts.filter((w) => localDayIndex(w.date) === today);
  const todayReps = todayWorkouts.reduce((s, w) => s + w.totalReps, 0);
  const totalReps = workouts.reduce((s, w) => s + w.totalReps, 0);
  const todayByExercise: Record<string, number> = {};
  for (const entry of todayWorkouts.flatMap(entriesOf)) {
    todayByExercise[entry.exerciseId] = (todayByExercise[entry.exerciseId] ?? 0) + entry.reps;
  }

  const todayHoldByExercise: Record<string, number> = {};
  for (const w of todayWorkouts) {
    const entries = entriesOf(w);
    if (
      w.totalReps === 0 &&
      entries.length === 1 &&
      getExerciseById(entries[0].exerciseId)?.type === 'duration'
    ) {
      const id = entries[0].exerciseId;
      todayHoldByExercise[id] = (todayHoldByExercise[id] ?? 0) + Math.max(0, w.durationSec);
    }
  }

  // Reps per day for the last 7 days.
  const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = today - (6 - i);
    const reps = workouts
      .filter((w) => localDayIndex(w.date) === day)
      .reduce((s, w) => s + w.totalReps, 0);
    return {
      label: DAY_LABELS[localDayLabel(day)],
      reps,
      active: workouts.some((w) => localDayIndex(w.date) === day),
    };
  });

  const muscle = muscleVolume(
    workouts.flatMap(entriesOf).filter((entry) => entry.reps > 0),
    (id) => getExerciseById(id)?.muscleGroups,
  );

  const dateStr = localDayKey(now);
  const challenge = generateDailyChallenge(
    dateStr,
    EXERCISE_DEFINITIONS.filter((e) => e.detectionProfile !== null).map((e) => ({
      id: e.id,
      type: e.type,
      difficulty: e.difficulty,
    })),
  );

  return {
    xp,
    progress: levelProgress(xp),
    streak: computeStreak(
      workouts.map((w) => w.date),
      now,
    ),
    totalWorkouts: workouts.length,
    totalReps,
    today: { workouts: todayWorkouts.length, reps: todayReps, xp: xpForReps(todayReps) },
    todayByExercise,
    todayHoldByExercise,
    recent: workouts.slice(0, 5),
    prs,
    muscle,
    perExercise: progression.map((p) => ({
      exerciseId: p.exerciseId,
      level: p.level,
      target: p.target,
    })),
    challenge,
    week,
  };
}
