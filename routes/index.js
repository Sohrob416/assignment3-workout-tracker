let express = require('express');
let router = express.Router();

// Display the Workout Tracker home page.
router.get('/', function(req, res, next) {
  res.render('index', { title: 'Workout Tracker' });
});

module.exports = router;