const express = require('express');
const mongoose = require('mongoose');
const Workout = require('../models/workout');
const { loadFormToken, verifyForm, requireLogin, renderLogin, checkLogin } = require('../middleware/manage');

const router = express.Router();

router.get('/', (req, res) => {
  res.render('index', { title: 'Workout Tracker' });
});

// Both lists use the same table only the manager list displays edit controls becuase only the manger can access it.
function showList(managing) {
  return async (req, res, next) => {
    try {
      const workouts = await Workout.find().sort({ date: -1, _id: -1 }).lean();
      res.render('workouts', { title: managing ? 'Manage workouts' : 'Workouts', workouts, managing });
    } catch (error) {
      next(error);
    }
  };
}

router.get('/login', loadFormToken, renderLogin);
router.post('/login', verifyForm, loadFormToken, checkLogin);
router.get('/workouts', showList(false));
router.get('/workouts/manage', requireLogin, loadFormToken, showList(true));
router.get('/workouts/new', requireLogin, loadFormToken, (req, res) => {
  res.render('workout-form', { title: 'Add workout', workout: {}, action: '/workouts/new', error: null });
});

function validId(id) {
  return mongoose.isObjectIdOrHexString(id);
}

function workoutFields(body) {
  const { exercise, date, sets, reps, weight } = body || {};
  const parsedDate = new Date(date + 'T00:00:00Z');
  if (
    typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date ||
    [exercise, sets, reps, weight].some((value) => typeof value !== 'string' || !value.trim())
  ) {
    throw new mongoose.Error.ValidationError();
  }
  return { exercise, date: parsedDate, sets, reps, weight };
}

function saveWorkout(editing) {
  return async (req, res, next) => {
    const { id } = req.params;
    const action = editing ? '/workouts/' + id + '/edit' : '/workouts/new';
    if (editing && !validId(id)) return res.sendStatus(404);

    try {
      const fields = workoutFields(req.body);
      if (editing) {
        const result = await Workout.updateOne({ _id: id }, { $set: fields }, { runValidators: true });
        if (!result.matchedCount) return res.sendStatus(404);
      } else {
        
        const workout = new Workout(fields);
        await workout.save();
      }
      res.redirect(303, '/workouts/manage');
    } catch (error) {
      if (error instanceof mongoose.Error.ValidationError) {
        const workout = Object.fromEntries(
          ['exercise', 'date', 'sets', 'reps', 'weight'].map((key) => [
            key, typeof req.body?.[key] === 'string' ? req.body[key] : ''
          ])
        );
        return res.status(400).render('workout-form', {
          title: editing ? 'Edit workout' : 'Add workout',
          workout,
          action,
          error: 'Enter an exercise, a valid date, positive whole numbers for sets and reps, and a weight of zero or more.'
        });
      }
      next(error);
    }
  };
}

router.post('/workouts/new', requireLogin, verifyForm, loadFormToken, saveWorkout(false));
router.get('/workouts/:id/edit', requireLogin, loadFormToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.sendStatus(404);
    const workout = await Workout.findById(id).lean();
    if (!workout) return res.sendStatus(404);
    res.render('workout-form', { title: 'Edit workout', workout, action: '/workouts/' + id + '/edit', error: null });
  } catch (error) {
    next(error);
  }
});
router.post('/workouts/:id/edit', requireLogin, verifyForm, loadFormToken, saveWorkout(true));

// A dedicated confirmation page keeps accidental clicks from deleting a record.
router.get('/workouts/:id/delete', requireLogin, loadFormToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.sendStatus(404);
    const workout = await Workout.findById(id).lean();
    if (!workout) return res.sendStatus(404);
    res.render('workout-delete', { title: 'Delete workout', workout });
  } catch (error) {
    next(error);
  }
});
router.post('/workouts/:id/delete', requireLogin, verifyForm, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!validId(id)) return res.sendStatus(404);
    const result = await Workout.deleteOne({ _id: id });
    if (!result.deletedCount) return res.sendStatus(404);
    res.redirect(303, '/workouts/manage');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
