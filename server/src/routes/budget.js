import { Router } from 'express';
import { EXPENSE_CATEGORIES } from '../constants.js';
import { requireAuth } from '../middleware/auth.js';
import Budget, { budgetToJSON } from '../models/Budget.js';
import { asyncHandler, badRequest } from '../utils/errors.js';
import { nonNegative } from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(budgetToJSON(await Budget.findOne({ user: req.userId })));
  }),
);

router.put(
  '/',
  asyncHandler(async (req, res) => {
    const monthly = nonNegative(req.body?.monthly ?? 0, 'Monthly budget');
    const input = req.body?.cats || {};
    if (typeof input !== 'object' || Array.isArray(input)) throw badRequest('Category limits are not valid.');
    const cats = {};
    for (const [cat, value] of Object.entries(input)) {
      if (!EXPENSE_CATEGORIES.includes(cat)) throw badRequest(`${cat} is not a valid category.`);
      const n = nonNegative(value, `${cat} limit`);
      if (n > 0) cats[cat] = n;
    }
    const doc = await Budget.findOneAndUpdate({ user: req.userId }, { monthly, cats }, { new: true, upsert: true, setDefaultsOnInsert: true });
    res.json(budgetToJSON(doc));
  }),
);

export default router;
