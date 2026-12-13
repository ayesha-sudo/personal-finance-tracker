import { Router } from 'express';
import { EXPENSE_CATEGORIES, RECURRENCES } from '../constants.js';
import { requireAuth } from '../middleware/auth.js';
import Bill from '../models/Bill.js';
import Transaction from '../models/Transaction.js';
import { addDays, addMonths, today } from '../utils/dates.js';
import { asyncHandler, badRequest, notFound } from '../utils/errors.js';
import { dateStr, oneOf, positive, reqString } from '../utils/validate.js';

const router = Router();
router.use(requireAuth);

function parseBill(body = {}) {
  return {
    name: reqString(body.name, 'Bill name', 60),
    amount: positive(body.amount, 'Amount'),
    category: oneOf(body.category, EXPENSE_CATEGORIES, 'Category'),
    due: dateStr(body.due, 'Due date'),
    rec: oneOf(body.rec || 'none', RECURRENCES, 'Repeat'),
  };
}

const nextDue = (due, rec) => (rec === 'weekly' ? addDays(due, 7) : rec === 'monthly' ? addMonths(due, 1) : addMonths(due, 12));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await Bill.find({ user: req.userId }).sort({ due: 1 }));
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    res.status(201).json(await Bill.create({ ...parseBill(req.body), user: req.userId }));
  }),
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const bill = await Bill.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { ...parseBill(req.body), paid: false }, { new: true, runValidators: true });
    if (!bill) throw notFound('Bill not found.');
    res.json(bill);
  }),
);

/**
 * Marks a bill as paid. This records an expense transaction too.
 * A recurring bill moves to its next due date instead of staying paid.
 */
router.post(
  '/:id/pay',
  asyncHandler(async (req, res) => {
    const bill = await Bill.findOne({ _id: req.params.id, user: req.userId });
    if (!bill) throw notFound('Bill not found.');
    if (bill.paid) throw badRequest('This bill is already paid.');
    const paidOn = req.body?.date ? dateStr(req.body.date, 'Date') : today();

    const transaction = await Transaction.create({
      user: req.userId,
      type: 'expense',
      category: bill.category,
      amount: bill.amount,
      date: paidOn,
      desc: `Paid: ${bill.name}`,
    });

    if (bill.rec === 'none') bill.paid = true;
    else {
      let due = bill.due;
      do {
        due = nextDue(due, bill.rec);
      } while (due <= paidOn);
      bill.due = due;
    }
    await bill.save();
    res.json({ bill, transaction });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const bill = await Bill.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!bill) throw notFound('Bill not found.');
    res.status(204).end();
  }),
);

export default router;
