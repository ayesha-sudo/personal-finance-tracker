import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Goal from '../models/Goal.js';
import { asyncHandler, notFound } from '../utils/errors.js';
import { dateStr, nonNegative, positive, reqString } from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

function parseGoal(body = {}) {
  return {
    name: reqString(body.name, 'Goal name', 60),
    target: positive(body.target, 'Target'),
    saved: body.saved == null || body.saved === '' ? 0 : nonNegative(body.saved, 'Saved amount'),
    deadline: dateStr(body.deadline, 'Target date'),
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await Goal.find({ user: req.userId }).sort({ createdAt: 1 }));
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    res.status(201).json(await Goal.create({ ...parseGoal(req.body), user: req.userId }));
  }),
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const goal = await Goal.findOneAndUpdate({ _id: req.params.id, user: req.userId }, parseGoal(req.body), { new: true, runValidators: true });
    if (!goal) throw notFound('Goal not found.');
    res.json(goal);
  }),
);

// Adds money to a goal. $inc keeps this correct even with two requests at once.
router.post(
  '/:id/fund',
  asyncHandler(async (req, res) => {
    const amount = positive(req.body?.amount, 'Amount');
    const goal = await Goal.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { $inc: { saved: amount } }, { new: true });
    if (!goal) throw notFound('Goal not found.');
    res.json(goal);
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!goal) throw notFound('Goal not found.');
    res.status(204).end();
  }),
);

export default router;
