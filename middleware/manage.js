const { randomBytes, timingSafeEqual } = require('node:crypto');

function loadFormToken(req, res, next) {
  if (!req.session.formToken) req.session.formToken = randomBytes(32).toString('hex');
  res.locals.csrf = req.session.formToken;
  next();
}

function verifyForm(req, res, next) {
  if (!req.session.formToken || req.body?.csrf !== req.session.formToken) {
    return res.status(403).send('Reload the form and try again.');
  }
  next();
}

function requireLogin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (!req.session.manager) return res.redirect(303, '/login');
  next();
}

function renderLogin(req, res) {
  res.set('Cache-Control', 'no-store');
  res.render('login', { title: 'Manager login', message: '' });
}

function checkLogin(req, res, next) {
  const password = process.env.WORKOUT_ADMIN_PASSWORD;
  if (!password) return res.status(503).send('Set WORKOUT_ADMIN_PASSWORD to enable editing.');
  const supplied = Buffer.from(typeof req.body?.password === 'string' ? req.body.password : '');
  const expected = Buffer.from(password);
  if (req.body?.username !== 'admin' || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return res.status(401).render('login', { title: 'Manager login', message: 'Incorrect username or password.' });
  }
  req.session.regenerate((error) => {
    if (error) return next(error);
    req.session.manager = true;
    req.session.save((saveError) => {
      if (saveError) return next(saveError);
      res.redirect(303, '/workouts/manage');
    });
  });
}

module.exports = { loadFormToken, verifyForm, requireLogin, renderLogin, checkLogin };
