/** Original plain-language teaching cues. See docs/content-audit.md for references and scope. */
export interface ExerciseGuide {
  equipment: string;
  purpose: string;
  steps: string[];
  watch: string;
  easier: string;
  count: string;
  start: number; // a modest editable setup suggestion, seconds for holds
}

const guide = (
  equipment: string,
  purpose: string,
  steps: string[],
  watch: string,
  easier: string,
  count: string,
  start: number,
): ExerciseGuide => ({ equipment, purpose, steps, watch, easier, count, start });

export const GUIDES: Record<string, ExerciseGuide> = {
  squat: guide(
    'None · optional sturdy chair',
    'Hip and knee strength',
    [
      'Stand with feet about shoulder-width apart, toes turned slightly out if comfortable.',
      'Sit down and back a little, keeping your whole feet grounded and knees following your toes.',
      'Press through your feet to stand tall; breathe out as you rise.',
    ],
    'Do not collapse your knees inward, lift your heels, or force a deep squat.',
    'Use a stable chair for support or do a shallow squat.',
    'One full down-and-up movement.',
    8,
  ),
  'jump-squat': guide(
    'Clear floor · supportive shoes',
    'Leg power',
    [
      'Start with a shallow squat and arms ready to help you balance.',
      'Jump vertically only as high as you can control.',
      'Land quietly with soft hips and knees, then reset before the next jump.',
    ],
    'Skip jumping if landing is uncomfortable or you cannot control it.',
    'Use regular squats without the jump.',
    'One jump and controlled landing.',
    5,
  ),
  'calf-raises': guide(
    'Optional wall or sturdy chair',
    'Calf strength and ankle control',
    [
      'Stand tall with feet hip-width apart; use support for balance.',
      'Rise onto the front of both feet.',
      'Pause briefly, then lower your heels slowly to the floor.',
    ],
    'Avoid rolling the ankles outward or bouncing.',
    'Keep both hands on a fixed support.',
    'One rise and lower.',
    10,
  ),
  pushup: guide(
    'Clear floor · optional stable raised surface',
    'Chest, shoulders and triceps',
    [
      'Place hands slightly wider than shoulders, legs behind you, body aligned.',
      'Bend elbows diagonally back and lower your chest only as far as comfortable.',
      'Press away from the floor while breathing out; keep your trunk steady.',
    ],
    'Avoid sagging hips, flared elbows or pushing through wrist or shoulder pain.',
    'Use a stable counter, wall or knees-on-floor variation.',
    'One controlled lower and press.',
    6,
  ),
  'pull-up': guide(
    'Secure pull-up bar',
    'Upper-body pulling strength',
    [
      'Check the bar is rated and secured; reach it safely without jumping.',
      'Use an overhand grip about shoulder-width apart and pull elbows toward your ribs.',
      'Lift without swinging, then lower slowly to a comfortable arm extension.',
    ],
    'Do not kip, force a painful overhead position or stand on unstable objects.',
    'Use an assisted pull-up machine or a seated lat pulldown.',
    'One pull and controlled return.',
    3,
  ),
  'wall-pushup': guide(
    'Stable wall',
    'Beginner upper-body push',
    [
      'Stand facing a wall, hands about chest height and shoulder-width apart.',
      'Step back slightly and keep your body aligned as you bend your elbows.',
      'Press the wall away to return to start.',
    ],
    'Keep feet secure; avoid arching the lower back.',
    'Stand closer to the wall to reduce the load.',
    'One lean in and press back.',
    8,
  ),
  'chair-squat': guide(
    'Stable, non-wheeled chair',
    'Beginner leg strength',
    [
      'Sit on a firm chair with feet flat and slightly apart.',
      'Lean forward from the hips and stand slowly.',
      'Sit back down under control; use your hands for support if needed.',
    ],
    'Use a non-slip chair against a wall; do not drop onto the seat.',
    'Use a higher stable seat or hand support.',
    'One stand and controlled sit.',
    5,
  ),
  'glute-bridge': guide(
    'Mat',
    'Hip extension and glute strength',
    [
      'Lie on your back with knees bent and feet flat.',
      'Gently brace your trunk and lift hips until your shoulders, hips and knees form a comfortable line.',
      'Pause, breathe, and lower slowly.',
    ],
    'Do not push higher by arching your lower back.',
    'Lift only partway and keep arms on the floor.',
    'One lift and lower.',
    8,
  ),
  'reverse-lunge': guide(
    'Clear floor · optional fixed support',
    'Single-leg strength and balance',
    [
      'Stand tall with enough space behind you.',
      'Step one foot back, bend both knees as comfortably as you can, and keep your front foot grounded.',
      'Press through the front foot to stand; alternate sides.',
    ],
    'Keep the front knee tracking with the toes; avoid rushing the step.',
    'Use a shallow supported split squat or a chair squat.',
    'One return to standing per side; alternate evenly.',
    6,
  ),
  plank: guide(
    'Mat · phone beside you',
    'Trunk stability',
    [
      'Set forearms on the floor, elbows below shoulders.',
      'Extend legs or keep knees down; align head, ribs and hips.',
      'Brace gently and breathe normally; lower safely when you need to stop.',
    ],
    'Avoid sagging, holding your breath or continuing after form breaks.',
    'Use knees down or place forearms on a stable raised surface.',
    'Time one comfortable hold; the timer does not assess posture.',
    15,
  ),
  'side-plank': guide(
    'Mat · phone beside you',
    'Side-trunk stability',
    [
      'Lie on one side with elbow under shoulder, knees bent or legs extended.',
      'Lift hips to align shoulders, hips and knees or feet.',
      'Breathe, lower under control, rest, then repeat on the other side.',
    ],
    'Do not let the supporting shoulder collapse or twist your trunk.',
    'Bend both knees and hold from knees and forearm.',
    'Time each side separately; match duration if comfortable.',
    10,
  ),
  situp: guide(
    'Mat',
    'Trunk and hip flexor work',
    [
      'Lie on your back with knees bent, feet flat and hands across chest.',
      'Lift your torso slowly through a comfortable range.',
      'Lower under control and breathe normally.',
    ],
    'Do not yank your neck, anchor your feet under heavy furniture or force the range.',
    'Choose a crunch or dead bug if a sit-up feels uncomfortable.',
    'One lift and return.',
    6,
  ),
  crunch: guide(
    'Mat',
    'Abdominal control',
    [
      'Lie on your back with knees bent, arms crossed or fingers lightly at the sides of your head.',
      'Breathe out as you lift your shoulder blades slightly off the mat.',
      'Lower slowly while keeping your neck relaxed.',
    ],
    'Avoid pulling the head forward or using momentum.',
    'Use a smaller lift.',
    'One small lift and lower.',
    8,
  ),
  'leg-raises': guide(
    'Mat',
    'Hip flexors and trunk control',
    [
      'Lie on your back, knees slightly bent and arms by your sides.',
      'Raise both legs toward the ceiling without rocking your hips.',
      'Lower only as far as you can keep your pelvis and lower back steady.',
    ],
    'Avoid forcing straight legs or lowering until your back arches.',
    'Use bent-knee raises or one leg at a time.',
    'One raise and controlled lower.',
    6,
  ),
  'leg-flutters': guide(
    'Mat',
    'Hip flexors and abdominal endurance',
    [
      'Lie on your back with hands by your sides, legs raised at a comfortable angle.',
      'Alternate small lifts and lowers of each leg; keep your breathing relaxed.',
      'Rest when your pelvis begins to rock or your back arches.',
    ],
    'Avoid large kicks or forcing your legs close to the floor.',
    'Bend knees or choose alternating heel taps.',
    'One completed kick per side when counting manually; motion count is approximate.',
    8,
  ),
  'russian-twist': guide(
    'Mat · no added weight initially',
    'Controlled trunk rotation',
    [
      'Sit with knees bent and feet grounded; lean back a little with a long spine.',
      'Turn your ribs gently to one side, keeping hips steady.',
      'Return to center and repeat on the other side.',
    ],
    'Do not swing a weight, round your back or force end-range rotation.',
    'Stay more upright, use a shorter range, and keep both feet down.',
    'One controlled turn and return to center per side.',
    6,
  ),
  'bird-dog': guide(
    'Mat',
    'Trunk control and hip stability',
    [
      'Start on hands and knees, hands under shoulders and knees under hips.',
      'Reach opposite arm and leg away without twisting or arching your back.',
      'Return both to the floor and alternate sides.',
    ],
    'Do not reach higher than you can keep your trunk still.',
    'Lift only one arm or one leg at a time.',
    'One reach and return per side; alternate.',
    6,
  ),
  'dead-bug': guide(
    'Mat',
    'Trunk control with moving limbs',
    [
      'Lie on your back, arms pointing up, knees bent above hips.',
      'Slowly reach one arm back and opposite heel forward while keeping your trunk steady.',
      'Return to start and switch sides.',
    ],
    'Stop the reach before your lower back arches or you lose control.',
    'Keep both arms pointing up and alternate heel taps or short leg reaches; keep your head relaxed on the mat.',
    'One reach and return per side; alternate.',
    6,
  ),
  'jumping-jack': guide(
    'Clear floor · supportive shoes',
    'Whole-body aerobic movement',
    [
      'Stand with feet together and arms at your sides.',
      'Jump feet apart and raise arms through a comfortable arc.',
      'Jump feet together again and lower arms.',
    ],
    'Land softly, keep knees relaxed and avoid forcing shoulders overhead.',
    'Step one foot out at a time instead of jumping.',
    'One out-and-in cycle.',
    10,
  ),
  'high-knees': guide(
    'Clear floor · supportive shoes',
    'Aerobic coordination',
    [
      'Stand tall with feet apart.',
      'Alternate knee lifts at a pace and height you can maintain.',
      'Keep landings light and move arms naturally.',
    ],
    'Do not force knees up to hip height or lean backward.',
    'March instead of running.',
    'One knee lift per side manually; motion count may differ.',
    10,
  ),
  'standing-knee-raises': guide(
    'Optional wall or sturdy chair',
    'Low-impact cardio and balance',
    [
      'Stand tall beside a stable support if needed.',
      'Lift one knee to a comfortable height without rounding the back.',
      'Lower your foot gently and alternate sides.',
    ],
    'Avoid leaning or lifting faster than you can balance.',
    'Use smaller knee lifts and hold the support.',
    'One lift and lower per side.',
    10,
  ),
  'mountain-climbers': guide(
    'Clear floor · mat',
    'Trunk stability and cardio',
    [
      'Start in a high plank with hands under shoulders.',
      'Bring one knee toward your torso, keeping your hips steady.',
      'Return the foot and switch sides; speed is optional.',
    ],
    'Do not let your hips bounce or your shoulders collapse.',
    'Use a fixed raised surface and step slowly.',
    'One knee drive and return per side.',
    8,
  ),
  'jump-rope': guide(
    'Rope or imaginary rope · clear overhead space',
    'Aerobic rhythm and coordination',
    [
      'Check clearance in all directions and hold the rope handles loosely.',
      'Make small jumps, turning the rope with your wrists.',
      'Land softly and keep a rhythm you can maintain.',
    ],
    'Avoid high jumps or continuing when your landings get heavy.',
    'Mime the rope and alternate gentle steps without jumping.',
    'One controlled rope turn and jump, or one mimed step.',
    10,
  ),
  burpee: guide(
    'Clear floor · optional stable raised surface',
    'Whole-body conditioning',
    [
      'From standing, hinge and bend your knees to place hands down safely.',
      'Step or jump back to a high plank, then bring feet forward.',
      'Stand fully; add a small jump or push-up only if comfortable.',
    ],
    'Avoid rushing the floor transition or allowing your back to sag.',
    'Step back and forward, omit push-up and jump, or use a stable raised surface.',
    'One complete standing-to-plank-to-standing cycle.',
    3,
  ),
};

export const getGuide = (exerciseId: string): ExerciseGuide | undefined => GUIDES[exerciseId];
export const getHowto = (exerciseId: string): string[] => GUIDES[exerciseId]?.steps ?? [];
