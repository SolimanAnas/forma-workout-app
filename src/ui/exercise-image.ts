import { EXERCISE_ICONS } from './exercise-icons';

import { getExerciseById } from '../domain/exercise/definitions';

const isManual = (id: string): boolean => getExerciseById(id)?.detectionProfile === null;

/** Small square icon (buttons, lists). */
export function exerciseImage(id: string): string {
  return `${import.meta.env.BASE_URL}exercises/${id}.${isManual(id) ? 'svg' : 'webp'}`;
}

/** Large detailed poster (exercise detail page). */
export function exercisePoster(id: string): string {
  return isManual(id)
    ? exerciseImage(id)
    : `${import.meta.env.BASE_URL}exercises/${id}-poster.webp`;
}

/** Emoji fallback if an image fails to load. */
export function exerciseEmoji(id: string): string {
  return EXERCISE_ICONS[id] ?? '🏋️';
}
