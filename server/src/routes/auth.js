import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { CURRENCIES } from '../constants.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import User from '../models/User.js';
import { seedDemoData } from '../seed/demoData.js';
import { HttpError, asyncHandler, badRequest } from '../utils/errors.js';
import { oneOf, reqString } from '../utils/validate.js';

const router = Router();
export const DEMO_EMAIL = 'demo@example.com';

// Slow down password guessing and bulk sign-ups.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, currency: u.currency, demo: u.demo });
const session = (u) => ({ token: signToken(u._id), user: publicUser(u) });

function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 6) throw badRequest('Use a password with at least 6 characters.');
  if (password.length > 128) throw badRequest('Password is too long.');
}

router.post(
  '/register',
  limiter,
  asyncHandler(async (req, res) => {
    const { email, password, currency } = req.body || {};
    const name = reqString(req.body?.name, 'Name');
    const cleanEmail = reqString(email, 'Email', 120).toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) throw badRequest('Enter a valid email address.');
    checkPassword(password);
    const cur = currency ? oneOf(currency, CURRENCIES, 'Currency') : 'PKR';
    if (await User.exists({ email: cleanEmail })) throw new HttpError(409, 'An account with this email already exists. Try signing in.');
    const user = await User.create({ name, email: cleanEmail, currency: cur, passwordHash: await bcrypt.hash(password, 10) });
    res.status(201).json(session(user));
  }),
);

router.post(
  '/login',
  limiter,
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = await User.findOne({ email });
    const ok = user && !user.demo && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) throw new HttpError(401, 'Email or password is incorrect.');
    res.json(session(user));
  }),
);

// Signs in to a shared example account that is filled with made-up data.
router.post(
  '/demo',
  asyncHandler(async (_req, res) => {
    let user = await User.findOne({ email: DEMO_EMAIL });
    if (!user) {
      user = await User.create({
        name: 'Demo User',
        email: DEMO_EMAIL,
        currency: 'PKR',
        demo: true,
        passwordHash: await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10), // nobody can log in with a password
      });
    }
    await seedDemoData(user._id);
    res.json(session(user));
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw new HttpError(401, 'Please sign in again.');
    res.json({ user: publicUser(user) });
  }),
);

router.patch(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw new HttpError(401, 'Please sign in again.');
    const { currency, password } = req.body || {};
    user.name = reqString(req.body?.name, 'Name');
    if (currency) user.currency = oneOf(currency, CURRENCIES, 'Currency');
    if (password) {
      if (user.demo) throw badRequest('The example account cannot have a password.');
      checkPassword(password);
      user.passwordHash = await bcrypt.hash(password, 10);
    }
    await user.save();
    res.json({ user: publicUser(user) });
  }),
);

export default router;
