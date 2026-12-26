// BMI, BMR/TDEE, calorie & macro estimates (Mifflin-St Jeor) + workout kcal.
// Mirrors backend/utils/fitness.js MET logic for display estimates.

export const ACTIVITY = {
  sedentary: { label: 'Desk job / sitting', factor: 1.2 },
  light: { label: 'Light activity 1–3 days/week', factor: 1.375 },
  moderate: { label: 'Moderate 3–5 days/week', factor: 1.55 },
  active: { label: 'Hard training 6–7 days/week', factor: 1.725 },
  athlete: { label: 'Athlete / physical job', factor: 1.9 },
};

export function bmiInfo({ heightCm, weightKg }) {
  const h = Number(heightCm), w = Number(weightKg);
  if (!h || !w) return null;
  const bmi = w / Math.pow(h / 100, 2);
  const category = bmi < 16 ? 'Severe underweight' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy weight'
    : bmi < 30 ? 'Overweight' : bmi < 35 ? 'Obese class I' : bmi < 40 ? 'Obese class II' : 'Obese class III';
  const color = bmi < 18.5 ? '#38bdf8' : bmi < 25 ? '#2ed573' : bmi < 30 ? '#ffb020' : '#ff5c6c';
  const healthyMin = 18.5 * Math.pow(h / 100, 2);
  const healthyMax = 24.9 * Math.pow(h / 100, 2);
  const prime = bmi / 25; // BMI Prime: 1.0 = top of healthy range
  return { bmi, category, color, healthyMin, healthyMax, prime,
    diffKg: bmi < 18.5 ? healthyMin - w : bmi >= 25 ? w - healthyMax : 0 };
}

export function ageFromDob(dob) {
  if (!dob) return null;
  const a = Math.floor((Date.now() - new Date(`${String(dob).slice(0, 10)}T00:00:00`)) / (365.25 * 86400000));
  return a >= 0 && a < 120 ? a : null;
}

export function caloriePlan({ heightCm, weightKg, gender, dateOfBirth, activityLevel = 'moderate', goal = 'maintain' }) {
  const h = Number(heightCm), w = Number(weightKg);
  if (!h || !w) return null;
  const age = ageFromDob(dateOfBirth) ?? 28;
  const sexOffset = /female/i.test(gender || '') ? -161 : 5; // Mifflin-St Jeor (defaults male/neutral when unknown)
  const bmr = Math.round(10 * w + 6.25 * h - 5 * age + sexOffset);
  const tdee = Math.round(bmr * (ACTIVITY[activityLevel]?.factor || 1.55));
  const delta = goal === 'lose' ? -500 : goal === 'gain' ? 300 : 0;
  const target = Math.max(1200, tdee + delta);
  const protein = Math.round(w * (goal === 'lose' ? 2.2 : goal === 'gain' ? 2.0 : 1.8));
  const fat = Math.round(((target * 0.25) / 9));
  const carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
  return { age, bmr, tdee, targetCalories: target, delta, proteinG: protein, carbsG: carbs, fatG: fat, waterMl: Math.round(w * 35), waterGlasses: Math.round(w * 35 / 250) };
}

export function estimateExerciseKcal({ weightKg = 70, sets = 0, reps = 0, met = 0, name = '', categoryName = '' }) {
  const kg = Number(weightKg) > 20 ? Number(weightKg) : 70;
  const cardio = /treadmill|run|bike|rowing|jump rope|elliptical|burpee|battle ropes|stair|climber/i.test(name) || /cardio/i.test(categoryName);
  const m = met || (cardio ? 8 : /bench press|squat|deadlift|row|pull-up|chin-up|overhead press|shoulder press|dips|lunges/i.test(name) ? 6 : 3.5);
  let minutes;
  if (cardio) minutes = (sets || 1) * Math.max(2, Math.min(60, reps || 10));
  else minutes = ((Number(sets) || 0) * ((Number(reps) || 0) * 3 + 60)) / 60;
  return Math.round((m * 3.5 * kg) / 200 * minutes);
}

export function cycleKcal(cycle, weightKg) {
  if (!cycle) return 0;
  let total = 0;
  cycle.categories?.forEach(c => c.exercises.forEach(e => {
    if (!e.completed) return;
    if (e.kcalEstimate) total += e.kcalEstimate;
    else { const l = e.logs?.[e.logs.length - 1]; total += estimateExerciseKcal({ weightKg, sets: l?.sets || e.defaultSets, reps: l?.reps || e.defaultReps, met: e.met, name: e.name, categoryName: c.categoryName }); }
  }));
  return total;
}
