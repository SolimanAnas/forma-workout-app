/** Phone-placement guidance shown before a sensor-based exercise (spec §13). PURE domain data. */

export interface PlacementConfig {
  id: string;
  title: string;
  steps: string[];
  recommendedDistance?: string;
}

export const PLACEMENTS: Record<string, PlacementConfig> = {
  'manual-count': {
    id: 'manual-count',
    title: 'Manual counting',
    steps: [
      'Keep the phone on a stable surface. Enter your completed reps between movements or sets.',
    ],
  },
  'floor-in-front': {
    id: 'floor-in-front',
    title: 'Place the phone on the floor',
    steps: ['Put the phone flat on the floor in front of your head.', 'Screen facing up.'],
    recommendedDistance: '10–30 cm',
  },
  'upper-arm': {
    id: 'upper-arm',
    title: 'Strap the phone to your upper arm',
    steps: [
      'Use a secure upper-arm band that does not restrict movement.',
      'This lets the phone move with each rep; the count is an estimate.',
      'On the floor the phone can’t detect push-ups — use the armband, or tap to count.',
    ],
  },
  'pocket-or-thigh': {
    id: 'pocket-or-thigh',
    title: 'Secure the phone at your thigh',
    steps: [
      'Secure the phone in a snug, closed pocket or a suitable thigh strap.',
      'Keep it secure without restricting movement. If the phone can slip, count manually.',
    ],
  },
  'chest-strap-or-hold': {
    id: 'chest-strap-or-hold',
    title: 'Secure the phone to your chest',
    steps: [
      'Use a secure chest mount only if it does not restrict movement or breathing.',
      'If a suitable mount is not available, use manual counting on a stable surface.',
    ],
  },
  'pocket-or-armband': {
    id: 'pocket-or-armband',
    title: 'Secure the phone to your arm',
    steps: [
      'Use a secure armband or zipped pocket. If the phone can slip, use manual counting instead.',
    ],
  },
  'on-back-or-hold': {
    id: 'on-back-or-hold',
    title: 'Set your phone on a stable surface',
    steps: [
      'Keep your phone on a stable surface where you can see the timer.',
      'Do not balance it loosely on your body.',
    ],
  },
};

export function getPlacement(placementId: string): PlacementConfig | undefined {
  return PLACEMENTS[placementId];
}
