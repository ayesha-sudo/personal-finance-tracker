import Bill from '../models/Bill.js';
import Budget from '../models/Budget.js';
import Goal from '../models/Goal.js';
import Transaction from '../models/Transaction.js';
import { addDays, pad, shiftMonth, today } from '../utils/dates.js';

/** Fills the example account with made-up records. Does nothing if it already has data. */
export async function seedDemoData(userId) {
  if (await Transaction.exists({ user: userId })) return;

  const t = today();
  const cm = t.slice(0, 7);
  const tx = [];
  const add = (type, category, amount, date, desc) => tx.push({ user: userId, type, category, amount, date, desc });

  const template = [
    ['Food', 'Groceries', 11500, 3],
    ['Food', 'Dining out', 5200, 12],
    ['Food', 'Groceries', 9800, 18],
    ['Transport', 'Fuel', 6500, 5],
    ['Transport', 'Ride share', 2400, 16],
    ['Shopping', 'Clothes', 8800, 9],
    ['Bills', 'Rent', 45000, 2],
    ['Bills', 'Electricity', 14200, 10],
    ['Bills', 'Internet & phone', 5200, 11],
    ['Education', 'Online course', 7500, 7],
    ['Health', 'Pharmacy', 3100, 14],
    ['Entertainment', 'Cinema & outings', 4300, 20],
  ];

  for (let o = 4; o >= 1; o--) {
    const k = shiftMonth(cm, -o);
    add('income', 'Salary', 185000, `${k}-01`, 'Monthly salary');
    if (o % 2 === 0) add('income', 'Freelance', 32000 + o * 2500, `${k}-15`, 'Website project');
    template.forEach(([cat, desc, amt, day], i) => {
      const factor = 1 + (((o * 37 + i * 17) % 21) - 10) / 100;
      add('expense', cat, Math.round((amt * factor) / 100) * 100, `${k}-${pad(day)}`, desc);
    });
  }

  add('income', 'Salary', 185000, `${cm}-01`, 'Monthly salary');
  const dom = parseInt(t.slice(8), 10);
  [
    ['Bills', 'Rent', 45000, 2],
    ['Bills', 'Electricity', 15500, 3],
    ['Food', 'Groceries', 12400, 3],
    ['Transport', 'Fuel', 6800, 4],
    ['Shopping', 'Shoes', 9500, 4],
  ].forEach(([cat, desc, amt, day]) => {
    if (day <= dom) add('expense', cat, amt, `${cm}-${pad(day)}`, desc);
  });

  await Transaction.insertMany(tx);
  await Budget.findOneAndUpdate(
    { user: userId },
    { monthly: 150000, cats: { Food: 40000, Transport: 15000, Shopping: 25000, Bills: 65000, Education: 15000, Health: 10000, Entertainment: 10000 } },
    { upsert: true },
  );
  await Goal.deleteMany({ user: userId });
  await Goal.insertMany([
    { user: userId, name: 'Emergency fund', target: 300000, saved: 120000, deadline: addDays(t, 180) },
    { user: userId, name: 'New laptop', target: 150000, saved: 85000, deadline: addDays(t, 90) },
    { user: userId, name: 'Family trip', target: 200000, saved: 40000, deadline: addDays(t, 300) },
  ]);
  await Bill.deleteMany({ user: userId });
  await Bill.insertMany([
    { user: userId, name: 'Gas bill', amount: 4800, category: 'Bills', due: addDays(t, 3), rec: 'monthly' },
    { user: userId, name: 'Internet & phone', amount: 5200, category: 'Bills', due: addDays(t, 9), rec: 'monthly' },
    { user: userId, name: 'Streaming subscription', amount: 1500, category: 'Entertainment', due: addDays(t, 12), rec: 'monthly' },
    { user: userId, name: 'Semester fee', amount: 35000, category: 'Education', due: addDays(t, 20), rec: 'none' },
    { user: userId, name: 'Gym membership', amount: 3000, category: 'Health', due: addDays(t, -2), rec: 'monthly' },
    { user: userId, name: 'Car insurance', amount: 28000, category: 'Transport', due: addDays(t, 120), rec: 'yearly' },
  ]);
}
