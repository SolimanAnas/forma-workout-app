/** Original concise technique cues for gym movements awaiting a full image sequence.
 * Each list describes the movement, not a separate image per step. */
export const GYM_TECHNIQUE: ReadonlyMap<string, readonly string[]> = new Map([
  [
    'Assisted Pull-up',
    [
      'Set a comfortable level of assistance; grip the handles and settle onto the support.',
      'Pull your chest toward the bar without swinging.',
      'Lower with control until your arms are long.',
    ],
  ],
  [
    'Back Squat',
    [
      'Set rack safeties; rest the bar on your upper back and brace.',
      'Bend hips and knees together, keeping feet planted and knees tracking over toes.',
      'Press through your feet to stand tall before reracking.',
    ],
  ],
  [
    'Barbell Curl',
    [
      'Stand tall, holding the bar with palms forward and elbows near your sides.',
      'Bend your elbows to curl the bar without swinging your hips.',
      'Lower slowly until arms are long.',
    ],
  ],
  [
    'Barbell Row',
    [
      'Hinge at your hips with soft knees, holding the bar below your shoulders.',
      'Draw your elbows back and the bar toward your lower ribs.',
      'Lower with control while keeping your torso steady.',
    ],
  ],
  [
    'Bench Press',
    [
      'Set rack safeties or use a spotter; lie flat with feet planted and grip the bar.',
      'Lower toward your mid-chest with wrists stacked over forearms.',
      'Press up smoothly, then rerack securely.',
    ],
  ],
  [
    'Cable Crunch',
    [
      'Kneel facing a high pulley, securing the rope near your shoulders.',
      'Curl your ribs toward your pelvis, keeping hips relatively still.',
      'Uncurl slowly; avoid pulling the rope with your arms.',
    ],
  ],
  [
    'Cable Curl',
    [
      'Face the low pulley with the handle in both hands, elbows near your sides.',
      'Curl the handle upward without leaning back.',
      'Straighten your elbows slowly against the cable.',
    ],
  ],
  [
    'Cable Lateral Raise',
    [
      'Stand side-on to a low pulley and hold the handle with the outer hand.',
      'Raise the arm out to the side with a soft elbow, without shrugging.',
      'Lower slowly, keeping your torso steady.',
    ],
  ],
  [
    'Cable Overhead Extension',
    [
      'Face away from the pulley with the rope held overhead, elbows bent.',
      'Extend your elbows while keeping upper arms steady.',
      'Return the rope behind your head with control.',
    ],
  ],
  [
    'Chest Dips',
    [
      'Grip parallel bars, support yourself with arms long, and incline slightly forward.',
      'Bend your elbows to lower only through a comfortable range.',
      'Press back up without bouncing or swinging.',
    ],
  ],
  [
    'Chest-Supported Row',
    [
      'Set your chest against the pad and hold the handles with arms long.',
      'Draw elbows back toward your torso without lifting off the pad.',
      'Extend your arms slowly.',
    ],
  ],
  [
    'Chin-up',
    [
      'Take a comfortable underhand grip and start with arms long.',
      'Pull your chest toward the bar without kicking.',
      'Lower under control. Use assistance if needed.',
    ],
  ],
  [
    'Decline Bench Press',
    [
      'Secure your legs on the decline bench; use safeties or a spotter.',
      'Lower the bar toward your lower chest with controlled elbows.',
      'Press upward smoothly and rerack securely.',
    ],
  ],
  [
    'Dumbbell Bench Press',
    [
      'Lie on a flat bench with feet planted, holding dumbbells above your chest.',
      'Lower both weights to a comfortable chest-level position.',
      'Press upward without clashing the dumbbells.',
    ],
  ],
  [
    'Dumbbell Curl',
    [
      'Stand or sit tall with dumbbells by your sides.',
      'Bend your elbows and turn palms forward as you curl.',
      'Lower slowly without moving your upper arms.',
    ],
  ],
  [
    'Dumbbell Fly',
    [
      'Lie on a bench, dumbbells above chest, elbows gently bent.',
      'Open your arms to the sides only through a comfortable range.',
      'Bring the weights back above your chest, maintaining the same elbow bend.',
    ],
  ],
  [
    'Dumbbell Lateral Raise',
    [
      'Stand tall with light dumbbells beside your thighs.',
      'Lift your arms out to the sides with soft elbows, without shrugging.',
      'Lower slowly; avoid using momentum.',
    ],
  ],
  [
    'Dumbbell Overhead Extension',
    [
      'Hold one dumbbell securely overhead with both hands.',
      'Bend elbows to lower the weight behind your head through a comfortable range.',
      'Extend elbows smoothly while keeping upper arms steady.',
    ],
  ],
  [
    'Dumbbell Romanian Deadlift',
    [
      'Stand with dumbbells in front of your thighs and knees soft.',
      'Push your hips back, sliding the weights close to your legs.',
      'Drive hips forward to stand without leaning back.',
    ],
  ],
  [
    'Dumbbell Shoulder Press',
    [
      'Sit or stand with dumbbells near shoulder height and ribs steady.',
      'Press both weights up in a controlled path.',
      'Return to shoulder height without flaring your ribs.',
    ],
  ],
  [
    'EZ-Bar Curl',
    [
      'Hold the angled grips with elbows close to your sides.',
      'Curl the bar by bending your elbows, keeping wrists comfortable.',
      'Lower slowly without swinging.',
    ],
  ],
  [
    'Front Squat',
    [
      'Set rack safeties and support the bar across the front of your shoulders.',
      'Keep elbows lifted as you bend hips and knees, feet planted.',
      'Press through your feet to stand and rerack securely.',
    ],
  ],
  [
    'Goblet Squat',
    [
      'Hold a dumbbell or kettlebell close to your chest.',
      'Bend hips and knees, keeping heels down and knees following toes.',
      'Stand tall by pressing through both feet.',
    ],
  ],
  [
    'Hack Squat',
    [
      'Set the machine, position your back against the pad and feet flat.',
      'Release the safeties and bend knees through a comfortable range.',
      'Press the platform away and re-engage the safeties before leaving.',
    ],
  ],
  [
    'Hammer Curl',
    [
      'Stand tall with palms facing each other and elbows near your sides.',
      'Curl the dumbbells without turning your hands or swinging your torso.',
      'Lower slowly.',
    ],
  ],
  [
    'Hanging Leg Raise',
    [
      'Hang from the bar with shoulders engaged and legs still.',
      'Raise your knees or straight legs toward the front using a controlled motion.',
      'Lower without swinging; use bent knees if needed.',
    ],
  ],
  [
    'Incline Bench Press',
    [
      'Set the bench angle and rack safeties; plant your feet and grip the bar.',
      'Lower the bar toward your upper chest with forearms under wrists.',
      'Press upward smoothly and rerack securely.',
    ],
  ],
  [
    'Incline Curl',
    [
      'Sit against an incline bench with dumbbells hanging by your sides.',
      'Curl by bending your elbows while keeping upper arms steady.',
      'Lower slowly to a comfortable stretch.',
    ],
  ],
  [
    'Incline Dumbbell Press',
    [
      'Sit against an inclined bench with feet planted and dumbbells at chest height.',
      'Press upward in a controlled path without clashing the weights.',
      'Lower to a comfortable position beside your chest.',
    ],
  ],
  [
    'Incline Machine Press',
    [
      'Adjust the seat so the handles are near upper chest height.',
      'Press the handles away while keeping your back supported.',
      'Return slowly without letting the stack slam.',
    ],
  ],
  [
    'Lat Pulldown',
    [
      'Sit with thighs secured under the pad and grip the bar overhead.',
      'Pull the bar toward your upper chest, directing elbows down.',
      'Control the return without leaning or swinging.',
    ],
  ],
  [
    'Leg Extension',
    [
      'Adjust the seat and align your knees with the machine pivot; pad rests above ankles.',
      'Straighten your knees smoothly through a comfortable range.',
      'Lower the pad slowly without letting the stack drop.',
    ],
  ],
  [
    'Leg Press',
    [
      'Adjust the seat; place feet flat on the platform and release the safeties.',
      'Bend knees and hips only as far as your pelvis remains supported.',
      'Press the platform away without locking knees forcefully; secure the safeties.',
    ],
  ],
  [
    'Leg-Press Calf Raise',
    [
      'Use the machine only if it permits calf raises; keep the balls of your feet secure on the platform.',
      'Keep knees soft and steady as you press through your forefeet.',
      'Lower heels with control, maintaining secure foot contact.',
    ],
  ],
  [
    'Lying Leg Curl',
    [
      'Align your knees with the machine pivot and place ankles beneath the pad.',
      'Bend knees, drawing heels toward your hips without lifting your pelvis.',
      'Lower the pad slowly.',
    ],
  ],
  [
    'Machine Chest Press',
    [
      'Adjust the seat so the handles align near mid-chest.',
      'Press the handles away with back supported and wrists neutral.',
      'Return slowly through a comfortable range.',
    ],
  ],
  [
    'Machine Lateral Raise',
    [
      'Adjust the seat and pads so your arms align with the machine.',
      'Raise upper arms out to the sides without shrugging.',
      'Lower with control.',
    ],
  ],
  [
    'Machine Shoulder Press',
    [
      'Adjust the seat so handles start near shoulder height.',
      'Press overhead with back supported and ribs steady.',
      'Lower the handles slowly.',
    ],
  ],
  [
    'Neutral-Grip Pulldown',
    [
      'Secure your thighs and hold the neutral-grip handles overhead.',
      'Draw elbows down toward your sides, keeping your chest lifted.',
      'Return the handles slowly.',
    ],
  ],
  [
    'Overhead Press',
    [
      'Start with the bar at shoulder height, feet planted and torso braced.',
      'Press the bar overhead while keeping it close to your center of balance.',
      'Lower slowly to your shoulders without leaning back.',
    ],
  ],
  [
    'Pec Deck',
    [
      'Adjust the seat and arm pads or handles to chest height.',
      'Bring your arms together in front of your chest without shrugging.',
      'Open slowly to a comfortable stretch, keeping your back supported.',
    ],
  ],
  [
    'Rack Pull',
    [
      'Set a secure rack height and stand close to the bar.',
      'Hinge at the hips, grip the bar and stand tall without leaning back.',
      'Lower the bar onto the supports with control.',
    ],
  ],
  [
    'Rear Delt Fly',
    [
      'Hinge forward with soft knees and light dumbbells beneath your shoulders.',
      'Raise arms out to the sides with a gentle elbow bend.',
      'Lower slowly without swinging or shrugging.',
    ],
  ],
  [
    'Reverse Pec Deck',
    [
      'Sit facing the machine with chest supported and handles in front.',
      'Sweep your arms outward with a soft elbow bend.',
      'Return slowly without lifting your chest off the pad.',
    ],
  ],
  [
    'Rope Hammer Curl',
    [
      'Face a low pulley and grasp the rope ends with palms facing in.',
      'Curl the rope toward your shoulders, elbows steady.',
      'Lower the rope slowly without leaning back.',
    ],
  ],
  [
    'Rope Pushdown',
    [
      'Face a high pulley with the rope held near chest height, elbows at your sides.',
      'Extend elbows and gently separate the rope ends near your thighs.',
      'Return to bent elbows with upper arms still.',
    ],
  ],
  [
    'Seated Cable Row',
    [
      'Sit with feet supported, back neutral and arms extended toward the handle.',
      'Pull the handle toward your torso by drawing elbows back.',
      'Extend arms slowly without rocking.',
    ],
  ],
  [
    'Seated Calf Raise',
    [
      'Adjust the machine pad above your knees and place forefeet on the platform.',
      'Raise heels by pressing through your forefeet.',
      'Lower heels slowly through a comfortable range.',
    ],
  ],
  [
    'Seated Leg Curl',
    [
      'Adjust the seat and pads so knees align with the pivot.',
      'Bend your knees to pull the lower pad down and back.',
      'Return slowly while remaining supported.',
    ],
  ],
  [
    'Skull Crushers',
    [
      'Lie on a bench holding a suitable bar or dumbbells above your shoulders.',
      'Bend just the elbows to lower the weight toward or behind your head through a comfortable range.',
      'Extend elbows with control, keeping the weights securely gripped.',
    ],
  ],
  [
    'Standing Calf Raise',
    [
      'Stand with forefeet supported, using the machine or a stable handhold.',
      'Rise onto your toes with knees steady.',
      'Lower heels slowly without bouncing.',
    ],
  ],
  [
    'Straight-Bar Pushdown',
    [
      'Face the high pulley with an overhand grip and elbows tucked by your sides.',
      'Press the bar toward your thighs by extending elbows.',
      'Return slowly without moving your upper arms.',
    ],
  ],
  [
    'Supported Split Squat',
    [
      'Take a split stance and use a stable support for balance.',
      'Bend both knees to lower, keeping your front foot grounded.',
      'Press through the front foot to rise, then switch sides as planned.',
    ],
  ],
  [
    'V-Bar Pushdown',
    [
      'Grip the V-bar from a high pulley with elbows beside your torso.',
      'Straighten elbows to push the bar toward your thighs.',
      'Return slowly, keeping your torso and upper arms steady.',
    ],
  ],
  [
    'Walking Lunge',
    [
      'Stand tall and step forward into a comfortable split stance.',
      'Bend both knees while keeping the front foot planted.',
      'Press through the front foot, step forward and alternate legs.',
    ],
  ],
]);
