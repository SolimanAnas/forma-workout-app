/** Optional single-round starting sessions; each movement opens normal Forma setup. */
export const HOME_ROUTINES = [
  {
    name: 'First strength session',
    description: 'Low-impact · stable chair and wall · 1 round',
    movements: [
      { id: 'chair-squat', target: 5 },
      { id: 'wall-pushup', target: 8 },
      { id: 'glute-bridge', target: 8 },
      { id: 'calf-raises', target: 10 },
      { id: 'bird-dog', target: 6 },
    ],
  },
  {
    name: 'Core control',
    description: 'Mat · slow, controlled movements · 1 round',
    movements: [
      { id: 'dead-bug', target: 6 },
      { id: 'bird-dog', target: 6 },
      { id: 'glute-bridge', target: 8 },
      { id: 'plank', target: 10 },
      { id: 'side-plank', target: 10 },
    ],
  },
  {
    name: 'Low-impact movement break',
    description: 'No jumping · conversational pace · 1 round',
    movements: [
      { id: 'standing-knee-raises', target: 10 },
      { id: 'chair-squat', target: 5 },
      { id: 'wall-pushup', target: 8 },
      { id: 'calf-raises', target: 10 },
    ],
  },
] as const;
