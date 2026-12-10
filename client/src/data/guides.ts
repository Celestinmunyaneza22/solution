import { Bike, Footprints, Target, Trophy, Waves, Activity } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type Pt = [number, number]

/** A stick-figure pose drawn in a 120 x 100 box (the ground is at y = 90). The head is placed automatically above the neck. */
export interface Pose {
  label: string
  spine: [Pt, Pt]
  limbs: Pt[][]
}

export interface Exercise {
  id: string
  name: string
  level: 'Beginner' | 'Intermediate'
  target: string
  dose: string
  steps: string[]
  tip: string
  video: string // YouTube search words
  poses: Pose[]
}

const standing: Omit<Pose, 'label'> = {
  
  spine: [[60, 26], [60, 54]],
  limbs: [[[60, 26], [62, 40], [64, 52]], [[60, 54], [60, 72], [60, 88]]],
}

export const exercises: Exercise[] = [
  {
    id: 'pushup',
    name: 'Push-up',
    level: 'Intermediate',
    target: 'Chest, shoulders, arms and core',
    dose: '2–3 sets of 6–12 repetitions',
    steps: [
      'Place your hands slightly wider than your shoulders and keep your body in one straight line from head to heels.',
      'Bend your elbows and lower your chest towards the floor, keeping your elbows at about 45° from your body.',
      'Press the floor away until your arms are straight again. Breathe out as you push up.',
    ],
    tip: 'Too hard? Do it on your knees or with your hands on a wall or table first.',
    video: 'how to do a push up correctly beginners',
    poses: [
      { label: 'Start', spine: [[44, 52], [76, 70]], limbs: [[[44, 52], [42, 70], [40, 88]], [[76, 70], [92, 79], [108, 88]]] },
      { label: 'Lower', spine: [[44, 74], [76, 81]], limbs: [[[44, 74], [58, 80], [40, 88]], [[76, 81], [92, 84.5], [108, 88]]] },
    ],
  },
  {
    id: 'squat',
    name: 'Squat',
    level: 'Beginner',
    target: 'Thighs, buttocks and core',
    dose: '2–3 sets of 8–15 repetitions',
    steps: [
      'Stand with your feet about shoulder-width apart and your toes turned slightly out.',
      'Push your hips back and bend your knees as if you were sitting on a chair. Keep your chest up and your heels on the floor.',
      'Push through your whole foot to stand up tall again.',
    ],
    tip: 'Go only as low as you can while keeping your back straight and your knees pointing the same way as your toes.',
    video: 'how to squat correctly for beginners',
    poses: [
      { label: 'Stand', ...standing },
      { label: 'Sit back', spine: [[64, 42], [46, 66]], limbs: [[[64, 42], [78, 44], [90, 44]], [[46, 66], [74, 68], [62, 88]]] },
    ],
  },
  {
    id: 'plank',
    name: 'Plank',
    level: 'Beginner',
    target: 'Core, shoulders and back',
    dose: 'Hold for 20–60 seconds, 2–3 times',
    steps: [
      'Rest on your forearms with your elbows directly under your shoulders.',
      'Lift your body so it makes a straight line from your head to your heels (or knees for the easier version).',
      'Tighten your tummy and buttocks, keep breathing, and do not let your hips sag.',
    ],
    tip: 'Stop when your form breaks. A shorter, clean hold is better than a long, sagging one.',
    video: 'how to do a plank correctly',
    poses: [
      { label: 'Full plank', spine: [[40, 64], [78, 76]], limbs: [[[40, 64], [40, 86], [56, 88]], [[78, 76], [93, 82], [108, 88]]] },
      { label: 'On knees', spine: [[40, 72], [80, 80]], limbs: [[[40, 72], [40, 86], [56, 88]], [[80, 80], [92, 88], [108, 82]]] },
    ],
  },
  {
    id: 'lunge',
    name: 'Lunge',
    level: 'Beginner',
    target: 'Thighs, buttocks and balance',
    dose: '2 sets of 8–10 steps on each leg',
    steps: [
      'Stand tall, then take a big step forward.',
      'Lower your back knee towards the floor until both knees are bent at about 90°. Keep your front knee above your ankle.',
      'Push through your front foot to return to standing, then change legs.',
    ],
    tip: 'Hold a wall or chair for balance at the beginning.',
    video: 'how to do a lunge correctly',
    poses: [
      { label: 'Stand', ...standing },
      { label: 'Step and lower', spine: [[58, 26], [58, 54]], limbs: [[[58, 26], [52, 40], [58, 52]], [[58, 54], [84, 64], [84, 88]], [[58, 54], [40, 80], [20, 88]]] },
    ],
  },
  {
    id: 'jumping-jack',
    name: 'Jumping jack',
    level: 'Beginner',
    target: 'Whole body and heart: a good warm-up',
    dose: '2–3 rounds of 20–30 seconds',
    steps: [
      'Start standing with your feet together and your arms by your sides.',
      'Jump your feet apart while swinging your arms up over your head.',
      'Jump back to the start and repeat at a steady rhythm. Land softly on the balls of your feet.',
    ],
    tip: 'Prefer low impact? Step one foot out at a time instead of jumping.',
    video: 'jumping jacks warm up exercise tutorial',
    poses: [
      { label: 'Start', spine: [[60, 26], [60, 54]], limbs: [[[60, 26], [50, 40], [48, 54]], [[60, 26], [70, 40], [72, 54]], [[60, 54], [56, 72], [56, 88]], [[60, 54], [64, 72], [64, 88]]] },
      { label: 'Jump', spine: [[60, 26], [60, 54]], limbs: [[[60, 26], [44, 16], [34, 4]], [[60, 26], [76, 16], [86, 4]], [[60, 54], [46, 72], [34, 88]], [[60, 54], [74, 72], [86, 88]]] },
    ],
  },
  {
    id: 'situp',
    name: 'Crunch / sit-up',
    level: 'Beginner',
    target: 'Tummy (abdominal) muscles',
    dose: '2–3 sets of 8–15 repetitions',
    steps: [
      'Lie on your back with your knees bent and your feet flat on the floor. Place your hands lightly by your temples.',
      'Tighten your tummy and lift your shoulders off the floor. Do not pull on your neck.',
      'Lower back down slowly and under control.',
    ],
    tip: 'Look at the ceiling, not your knees, so your neck stays relaxed.',
    video: 'how to do a crunch correctly abs beginners',
    poses: [
      { label: 'Lie down', spine: [[26, 86], [66, 86]], limbs: [[[26, 86], [20, 78], [24, 72]], [[66, 86], [84, 64], [96, 88]]] },
      { label: 'Curl up', spine: [[48, 56], [66, 86]], limbs: [[[48, 56], [40, 50], [36, 44]], [[66, 86], [84, 64], [96, 88]]] },
    ],
  },
]

export interface Sport {
  name: string
  icon: LucideIcon
  benefits: string
  tips: string[]
  video: string
}

export const sports: Sport[] = [
  {
    name: 'Football',
    icon: Trophy,
    benefits: 'Builds stamina, speed, coordination and teamwork.',
    tips: ['Warm up for 10 minutes before you play: jog, then stretch your legs.', 'Practise short passes and dribbling with both feet.', 'Drink water before, during and after training.'],
    video: 'football training drills for beginners',
  },
  {
    name: 'Running',
    icon: Footprints,
    benefits: 'Strengthens your heart and lungs and needs no equipment.',
    tips: ['Alternate 1 minute of running with 2 minutes of walking, then slowly run for longer.', 'Run at a pace where you can still speak in short sentences.', 'Wear shoes that fit well and rest between hard days.'],
    video: 'how to start running for beginners',
  },
  {
    name: 'Basketball & volleyball',
    icon: Target,
    benefits: 'Improves jumping, reaction speed and coordination.',
    tips: ['Practise the basic skills first: dribbling and shooting, or passing and serving.', 'Land with soft, bent knees after every jump.', 'Stretch your shoulders and calves afterwards.'],
    video: 'basketball and volleyball fundamentals for beginners',
  },
  {
    name: 'Swimming',
    icon: Waves,
    benefits: 'A full-body, low-impact exercise that is gentle on the joints.',
    tips: ['Learn to swim with a qualified instructor and never swim alone.', 'Start with short laps and rest at the wall.', 'Swim only in safe, supervised water.'],
    video: 'swimming for beginners how to start',
  },
  {
    name: 'Cycling',
    icon: Bike,
    benefits: 'A low-impact way to build leg strength and endurance.',
    tips: ['Adjust the seat so your knee is slightly bent at the bottom of the pedal stroke.', 'Wear a helmet and be visible on the road.', 'Begin with flat routes and build up slowly.'],
    video: 'cycling for fitness beginners tips',
  },
  {
    name: 'Stretching & mobility',
    icon: Activity,
    benefits: 'Keeps you flexible and helps you recover after exercise.',
    tips: ['Stretch gently until you feel a pull, never pain.', 'Hold each stretch for 20–30 seconds and keep breathing.', 'Finish every session with 5 minutes of slow stretching.'],
    video: 'full body stretching routine for beginners',
  },
]

export const plate = [
  { name: 'Vegetables & fruits', share: 50, color: '#f97316', examples: 'Amaranth leaves (dodo), cabbage, carrots, tomatoes, bananas, mango, pineapple, oranges' },
  { name: 'Staples & whole grains', share: 25, color: '#3b82f6', examples: 'Sweet potato, cassava, plantain, maize, sorghum, brown rice, Irish potato' },
  { name: 'Protein foods', share: 25, color: '#10b981', examples: 'Beans, peas, lentils, eggs, fish, milk or yoghurt, groundnuts' },
]

export const mealIdeas = [
  { title: 'Beans meal', text: 'Beans + sweet potato + amaranth leaves + a slice of avocado.' },
  { title: 'Rice meal', text: 'Rice + lentils + cabbage and carrots + a piece of fruit.' },
  { title: 'Breakfast', text: 'Maize or sorghum porridge with milk + a banana + a boiled egg.' },
  { title: 'Fish meal', text: 'Fish + boiled plantain + steamed green vegetables + tomato salad.' },
]
