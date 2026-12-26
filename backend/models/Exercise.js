const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutCategory', required: true, index: true },
  name: { type: String, required: true, trim: true },
  targetMuscle: { type: String, default: '' },
  instructions: { type: String, default: '' },
  defaultSets: { type: Number, default: 4 },
  defaultReps: { type: Number, default: 10 },
  restSeconds: { type: Number, default: 60 },
  variation: { type: String, default: '' }, // e.g. "Dumbbell", "Barbell", "Machine"
  met: { type: Number, default: 0 }, // metabolic equivalent — used to estimate kcal burned
  difficulty: { type: String, enum: ['', 'Beginner', 'Intermediate', 'Advanced'], default: '' },
  guideSteps: [{ type: String }], // step-by-step how-to (animated guide on the member page)
  animationUrl: { type: String, default: '' }, // optional GIF/video URL; empty = built-in animated demo
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Exercise', exerciseSchema);
