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
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Exercise', exerciseSchema);
