const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../src/db');
const { flash } = require('../src/middleware');

const router = express.Router();

router.get('/login', async (req, res) => {
  if (req.session.userId) return res.redirect('/');
  const flashMsg = req.session.flash || null;
  req.session.flash = null;
  const reps = await db.getReps();
  res.render('login', { title: 'Sign in', flash: flashMsg, error: null, reps });
});

router.post('/login', async (req, res, next) => {
  try {
    const { login_type, username, password, user_id, pin } = req.body;
    const flashMsg = null;

    if (login_type === 'admin') {
      const user = username ? await db.getUserByUsername(String(username).trim()) : null;
      if (!user || !password || !bcrypt.compareSync(String(password), user.password_hash)) {
        const reps = await db.getReps();
        return res.status(401).render('login', {
          title: 'Sign in', flash: null, error: 'Incorrect username or password.', reps,
        });
      }
      req.session.userId = user.id;
      return res.redirect('/');
    }

    if (login_type === 'rep') {
      const userId = Number(user_id);
      if (!userId || !pin) {
        const reps = await db.getReps();
        return res.status(401).render('login', {
          title: 'Sign in', flash: null, error: 'Select your name and enter your PIN.', reps,
        });
      }
      const user = await db.getUserForAuth(userId);
      if (!user || user.role !== 'rep' || !user.pin_hash || !bcrypt.compareSync(String(pin), user.pin_hash)) {
        const reps = await db.getReps();
        return res.status(401).render('login', {
          title: 'Sign in', flash: null, error: 'Incorrect PIN.', reps,
        });
      }
      if (user.is_active === false) {
        const reps = await db.getReps();
        return res.status(401).render('login', {
          title: 'Sign in', flash: null, error: 'This account has been deactivated. Please contact an administrator.', reps,
        });
      }
      req.session.userId = user.id;
      return res.redirect('/');
    }

    const reps = await db.getReps();
    res.status(400).render('login', {
      title: 'Sign in', flash: null, error: 'Please choose how you want to sign in.', reps,
    });
  } catch (err) {
    next(err);
  }
});

const SIGNUP_FIELDS = ['name', 'email', 'phone', 'abn', 'bank_name', 'bank_bsb', 'bank_account'];
const SIGNUP_LABELS = {
  name: 'Full name',
  email: 'Email',
  phone: 'Phone',
  abn: 'ABN',
  bank_name: 'Bank name',
  bank_bsb: 'BSB',
  bank_account: 'Account number',
};

function renderSignup(res, status, error, values = {}) {
  return res.status(status).render('signup', { title: 'Create account', flash: null, error, values });
}

router.get('/signup', async (req, res) => {
  if (req.session.userId) return res.redirect('/');
  const flashMsg = req.session.flash || null;
  req.session.flash = null;
  res.render('signup', { title: 'Create account', flash: flashMsg, error: null, values: {} });
});

router.post('/signup', async (req, res, next) => {
  try {
    const body = req.body || {};
    const values = {};
    for (const field of SIGNUP_FIELDS) values[field] = String(body[field] || '').trim();
    const cleanPin = String(body.pin || '').trim();
    const cleanPinConfirm = String(body.pin_confirm || '').trim();

    const missing = SIGNUP_FIELDS.filter((field) => !values[field]);
    if (missing.length || !cleanPin) {
      const labels = [...missing.map((field) => SIGNUP_LABELS[field]), ...(cleanPin ? [] : ['PIN'])];
      return renderSignup(res, 400, `Please complete: ${labels.join(', ')}.`, values);
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      return renderSignup(res, 400, 'PIN must be exactly 4 digits.', values);
    }
    if (cleanPin !== cleanPinConfirm) {
      return renderSignup(res, 400, 'PINs do not match.', values);
    }

    const username = values.name.toLowerCase().replace(/\s+/g, '.');
    const existing = await db.getUserByUsername(username);
    if (existing) {
      return renderSignup(res, 400, 'An account with that name already exists. Sign in instead, or use your full name as registered.', values);
    }

    await db.createRepUser({ ...values, pin: cleanPin });

    // Sign the new rep straight in so they land on the dashboard.
    const user = await db.getUserByUsername(username);
    req.session.userId = user.id;
    res.redirect('/');
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  req.session = null;
  res.redirect('/login');
});

module.exports = router;
