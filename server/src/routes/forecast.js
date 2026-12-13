import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Transaction from '../models/Transaction.js';
import { asyncHandler } from '../utils/errors.js';
import { shiftMonth, today } from '../utils/dates.js';

const router = Router();
router.use(requireAuth);

// Least-squares line through the points (0, ys[0]), (1, ys[1]) ... returns x -> predicted y
function fitLine(ys) {
  const n = ys.length;
  const mx = (n - 1) / 2;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  return (x) => Math.max(0, my + slope * (x - mx));
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const count = Math.min(Math.max(parseInt(req.query.months, 10) || 3, 1), 6);
    const current = today().slice(0, 7); // this month is incomplete, so it is not used for training
    const tx = await Transaction.find({ user: req.userId, type: 'expense' }).lean();

    const total = {};
    const byCat = {};
    tx.forEach((t) => {
      const k = t.date.slice(0, 7);
      if (k >= current) return;
      total[k] = (total[k] || 0) + t.amount;
      byCat[t.category] = byCat[t.category] || {};
      byCat[t.category][k] = (byCat[t.category][k] || 0) + t.amount;
    });

    const keys = Object.keys(total).sort();
    if (keys.length < 3) {
      return res.json({ enough: false, message: 'Add expenses for at least 3 full months to see a forecast.' });
    }

    // every month from the first one to last month, so a month with no spending counts as 0
    const first = keys[0];
    const months = [];
    for (let k = first; k < current; k = shiftMonth(k, 1)) months.push(k);

    const future = Array.from({ length: count }, (_, i) => shiftMonth(current, i));
    const predict = (series) => {
      const f = fitLine(months.map((k) => series[k] || 0));
      return future.map((month, i) => ({ month, amount: Math.round(f(months.length + i)) }));
    };

    res.json({
      enough: true,
      history: months.map((k) => ({ month: k, amount: total[k] || 0 })),
      forecast: predict(total),
      categories: Object.keys(byCat)
        .map((category) => ({ category, forecast: predict(byCat[category]) }))
        .sort((a, b) => b.forecast[0].amount - a.forecast[0].amount),
    });
  }),
);

export default router;