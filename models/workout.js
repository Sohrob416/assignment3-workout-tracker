const mongoose = require('mongoose');

const integer = { validator: Number.isSafeInteger, message: 'Enter a whole number.' };

// Each doc records one exercise on one training day.
const schema = new mongoose.Schema({
  exercise: { type: String, required: true, trim: true, maxlength: 100 },
  date: { type: Date, required: true },
  sets: { type: Number, required: true, min: 1, validate: integer },
  reps: { type: Number, required: true, min: 1, validate: integer },
  weight: { type: Number, required: true, min: 0, validate: Number.isFinite }
});

module.exports = mongoose.model('Workout', schema);
