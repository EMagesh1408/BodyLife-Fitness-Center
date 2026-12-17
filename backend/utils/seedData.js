// Default workout library: 8 categories, 6–8 exercises each with variations.
const CATEGORIES = [
  { name: 'Chest', icon: '🫁', color: '#f0655a', description: 'Press, fly and push-up variations for a bigger chest.', order: 1, exercises: [
    ['Barbell Bench Press', 'Upper chest', 'Barbell', 4, 8], ['Incline Dumbbell Press', 'Upper chest', 'Dumbbell', 4, 10],
    ['Flat Dumbbell Fly', 'Mid chest', 'Dumbbell', 3, 12], ['Cable Fly', 'Inner chest', 'Cable', 3, 12],
    ['Push-Ups', 'Whole chest', 'Bodyweight', 3, 15], ['Incline Barbell Press', 'Upper chest', 'Barbell', 4, 8],
    ['Chest Dips', 'Lower chest', 'Bodyweight', 3, 12], ['Machine Chest Press', 'Whole chest', 'Machine', 3, 10],
  ]},
  { name: 'Back', icon: '🦍', color: '#4f9cf9', description: 'Pulling strength for width, thickness and posture.', order: 2, exercises: [
    ['Deadlift', 'Lower back', 'Barbell', 4, 6], ['Pull-Ups', 'Lats', 'Bodyweight', 4, 8],
    ['Barbell Bent-Over Row', 'Upper back', 'Barbell', 4, 10], ['Lat Pulldown', 'Lats', 'Cable', 4, 12],
    ['Seated Cable Row', 'Mid back', 'Cable', 3, 12], ['Dumbbell Row', 'Lats', 'Dumbbell', 3, 10],
    ['Face Pull', 'Rear delts', 'Cable', 3, 15], ['Hyperextensions', 'Lower back', 'Bodyweight', 3, 15],
  ]},
  { name: 'Shoulders', icon: '🏔️', color: '#ffb020', description: 'Round, strong delts from every angle.', order: 3, exercises: [
    ['Overhead Barbell Press', 'Front delts', 'Barbell', 4, 8], ['Dumbbell Shoulder Press', 'All delts', 'Dumbbell', 4, 10],
    ['Lateral Raises', 'Side delts', 'Dumbbell', 4, 15], ['Front Raises', 'Front delts', 'Dumbbell', 3, 12],
    ['Arnold Press', 'All delts', 'Dumbbell', 3, 10], ['Rear Delt Fly', 'Rear delts', 'Machine', 3, 12],
    ['Upright Row', 'Traps', 'Barbell', 3, 12], ['Shrugs', 'Traps', 'Dumbbell', 3, 15],
  ]},
  { name: 'Biceps', icon: '💪', color: '#a55eea', description: 'Curls and variations for peak and thickness.', order: 4, exercises: [
    ['Barbell Curl', 'Biceps', 'Barbell', 4, 10], ['Dumbbell Curl', 'Biceps', 'Dumbbell', 3, 12],
    ['Incline Curl', 'Long head', 'Dumbbell', 3, 12], ['Hammer Curl', 'Brachialis', 'Dumbbell', 3, 12],
    ['Concentration Curl', 'Peak', 'Dumbbell', 3, 10], ['Cable Curl', 'Biceps', 'Cable', 3, 12],
    ['EZ-Bar Curl', 'Biceps', 'EZ-Bar', 3, 10], ['Chin-Ups', 'Biceps', 'Bodyweight', 3, 8],
  ]},
  { name: 'Triceps', icon: '🔱', color: '#2ed573', description: 'Pressdowns, extensions and dips for ⅔ of your arm.', order: 5, exercises: [
    ['Cable Pushdown', 'Triceps', 'Cable', 4, 12], ['Overhead Extension', 'Long head', 'Dumbbell', 3, 12],
    ['Close-Grip Bench Press', 'Triceps', 'Barbell', 4, 8], ['Skull Crushers', 'Triceps', 'EZ-Bar', 3, 10],
    ['Tricep Dips', 'Triceps', 'Bodyweight', 3, 12], ['Kickbacks', 'Triceps', 'Dumbbell', 3, 12],
    ['Diamond Push-Ups', 'Triceps', 'Bodyweight', 3, 15], ['JM Press', 'Triceps', 'Barbell', 3, 10],
  ]},
  { name: 'Legs', icon: '🦵', color: '#ff6b81', description: 'Squats, hinges and single-leg work for complete legs.', order: 6, exercises: [
    ['Barbell Back Squat', 'Quads', 'Barbell', 4, 8], ['Leg Press', 'Quads', 'Machine', 4, 12],
    ['Romanian Deadlift', 'Hamstrings', 'Barbell', 4, 10], ['Walking Lunges', 'Quads & glutes', 'Dumbbell', 3, 12],
    ['Leg Extension', 'Quads', 'Machine', 3, 12], ['Lying Leg Curl', 'Hamstrings', 'Machine', 3, 12],
    ['Calf Raises', 'Calves', 'Machine', 4, 15], ['Bulgarian Split Squat', 'Quads & glutes', 'Dumbbell', 3, 10],
  ]},
  { name: 'Abs', icon: '🧲', color: '#1dd1a1', description: 'Core stability, anti-rotation and visible definition.', order: 7, exercises: [
    ['Cable Crunch', 'Upper abs', 'Cable', 3, 15], ['Hanging Leg Raises', 'Lower abs', 'Bodyweight', 3, 12],
    ['Plank', 'Core', 'Bodyweight', 3, 60], ['Russian Twists', 'Obliques', 'Dumbbell', 3, 20],
    ['Dead Bug', 'Deep core', 'Bodyweight', 3, 12], ['Ab Wheel Rollout', 'Whole core', 'Bodyweight', 3, 10],
    ['Cable Woodchoppers', 'Obliques', 'Cable', 3, 12], ['Mountain Climbers', 'Core & cardio', 'Bodyweight', 3, 30],
  ]},
  { name: 'Cardio', icon: '❤️', color: '#ff4757', description: 'Engine building — intervals and steady-state sessions.', order: 8, exercises: [
    ['Treadmill Run', 'Cardio', 'Treadmill', 1, 20], ['Stationary Bike Intervals', 'Legs & lungs', 'Bike', 5, 2],
    ['Rowing Machine', 'Full body', 'Rower', 4, 500], ['Jump Rope', 'Cardio & calves', 'Rope', 4, 60],
    ['Elliptical Trainer', 'Cardio', 'Machine', 1, 20], ['Burpees', 'Full body', 'Bodyweight', 3, 12],
    ['Battle Ropes', 'Arms & cardio', 'Ropes', 4, 30], ['Stair Climber', 'Legs & lungs', 'Machine', 1, 15],
  ]},
];
module.exports = { CATEGORIES };
