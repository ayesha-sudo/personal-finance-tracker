import { Router } from 'express';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../constants.js';
import { requireAuth } from '../middleware/auth.js';
import Transaction from '../models/Transaction.js';
import { asyncHandler, badRequest, notFound } from '../utils/errors.js';
import { dateStr, oneOf, optString, positive } from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

export function parseTransaction(body = {}) {
  const type = oneOf(body.type, ['income', 'expense'], 'Type');
  const category = oneOf(body.category, type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES, 'Category');
  return {
    type,
    category,
    amount: positive(body.amount, 'Amount'),
    date: dateStr(body.date, 'Date'),
    desc: optString(body.desc, 'Description', 120),
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await Transaction.find({ user: req.userId }).sort({ date: -1, _id: -1 }));
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const tx = await Transaction.create({ ...parseTransaction(req.body), user: req.userId });
    res.status(201).json(tx);
  }),
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const tx = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.userId }, parseTransaction(req.body), { new: true, runValidators: true });
    if (!tx) throw notFound('Transaction not found.');
    res.json(tx);
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!tx) throw notFound('Transaction not found.');
    res.status(204).end();
  }),
);

export default router;
