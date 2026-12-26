// Fitness estimates shared by workout plans: calories burned, how-to guides, week rotation.
// MET = metabolic equivalent. kcal/min = MET × 3.5 × weightKg / 200 (standard ACSM formula).

const CARDIO_RE = /treadmill|run|bike|rowing|jump rope|elliptical|burpee|battle ropes|stair|climber/i;
const COMPOUND_RE = /bench press|squat|deadlift|row|pull-up|chin-up|overhead press|shoulder press|dips|lunges|split squat|hip/i;

function metFor(name = '', categoryName = '') {
  if (CARDIO_RE.test(name) || /cardio/i.test(categoryName)) {
    if (/run|burpee/i.test(name)) return 11;
    if (/jump rope|battle ropes/i.test(name)) return 10;
    if (/row/i.test(name)) return 7.5;
    return 8;
  }
  if (COMPOUND_RE.test(name)) return 6;
  return 3.5; // isolation / machine work
}

function guideStepsFor(name = '', variation = '', targetMuscle = '') {
  const n = name.toLowerCase();
  const equip = variation || 'equipment';
  let move = 'Set up with a flat back, brace your core and control the weight for the full range.';
  if (/bench press|chest press|shoulder press|overhead press|arnold/.test(n)) move = `Lie/stand tall holding the ${equip.toLowerCase()}, lower slowly to chest/shoulder height, then press up in a straight path — don't lock out harshly.`;
  else if (/fly/.test(n)) move = `With a slight elbow bend, open the ${equip.toLowerCase()} wide until you feel a chest stretch, then squeeze together without clanking weights.`;
  else if (/curl/.test(n)) move = `Pin your elbows to your sides, curl the ${equip.toLowerCase()} up without swinging, squeeze at the top for 1 second, lower slowly.`;
  else if (/row|pulldown|pull-up|chin-up/.test(n)) move = `Hinge or hang tall, drive elbows back/down and squeeze your back/shoulder blades together — avoid jerking the weight.`;
  else if (/squat|leg press|lunges|split squat/.test(n)) move = `Feet hip-width, knees tracking over toes: sit hips back and down, push through the whole foot to stand tall.`;
  else if (/deadlift|romanian/.test(n)) move = `Bar/weights close to shins, flat back, push the floor away to stand — hinge at hips, don't round your lower back.`;
  else if (/raise|extension|crunch|twist|plank|rollout|dead bug|mountain/.test(n)) move = `Set a brace, move deliberately through the full range and breathe out on the effort — no momentum.`;
  else if (/dip|push-up|pushdown|kickback|crusher|pressdown/.test(n)) move = `Keep elbows tucked/controlled, lower under control, then extend fully without shrugging your shoulders.`;
  else if (/run|bike|row|rope|elliptical|stair|burpee|battle/.test(n)) move = `Start easy for 2 minutes, settle into a hard-but-sustainable pace, keep posture tall and breathe rhythmically.`;
  return [
    `Start position: ${move}`,
    `Tempo: 2–3 seconds down, pause 1 second, 1–2 seconds up. Breathe out on the effort.`,
    targetMuscle ? `Feel it in: ${targetMuscle}. Stop 1–2 reps before form breaks.` : 'Stop 1–2 reps before form breaks.',
    'Rest as prescribed, then repeat. Log sets/reps/weight so next week you can progress.',
  ];
}

// Estimated kcal for one logged exercise session.
function estimateKcal({ weightKg = 70, sets = 0, reps = 0, met, name = '', categoryName = '', restSeconds = 60 } = {}) {
  const kg = Number(weightKg) > 20 ? Number(weightKg) : 70;
  const m = met || metFor(name, categoryName);
  let minutes = 0;
  if (CARDIO_RE.test(name) || /cardio/i.test(categoryName)) {
    // Cardio seed rows encode duration in reps for single-set items (e.g. 20 min run).
    minutes = (sets || 1) * Math.max(2, Math.min(60, reps || 10));
    if (/jump rope|battle ropes/i.test(name)) minutes = (sets || 1) * 1;
  } else {
    const workSec = (Number(sets) || 0) * ((Number(reps) || 0) * 3 + (Number(restSeconds) || 60));
    minutes = workSec / 60;
  }
  return Math.round((m * 3.5 * kg) / 200 * minutes);
}

function weekIndexFor(weekStart) {
  return Math.floor(new Date(weekStart).getTime() / (7 * 86400000));
}

// Split a category's sorted library into weekly chunks and pick this week's chunk.
// 8 exercises, 4/week → Week A: 1-4, Week B: 5-8, Week A again… (never repeats back-to-back).
function rotateChunk(sortedExercises, weekStart, perWeek = 4) {
  const n = sortedExercises.length;
  const size = Math.max(1, Math.min(n || 1, Number(perWeek) || 4));
  const chunks = Math.max(1, Math.ceil(n / size));
  const idx = ((weekIndexFor(weekStart) % chunks) + chunks) % chunks;
  const selected = sortedExercises.slice(idx * size, idx * size + size);
  const nextIdx = (idx + 1) % chunks;
  return {
    selected,
    next: sortedExercises.slice(nextIdx * size, nextIdx * size + size),
    chunkIndex: idx, chunkCount: chunks,
    label: chunks > 1 ? `Week ${String.fromCharCode(65 + idx)} of ${chunks}` : 'Full library',
  };
}

module.exports = { metFor, guideStepsFor, estimateKcal, weekIndexFor, rotateChunk, CARDIO_RE };
