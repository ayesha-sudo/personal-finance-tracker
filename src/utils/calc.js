import { monthKey, sum, today, pct } from './helpers';
import { EXPENSE_CATEGORIES } from './constants';

export const monthTotal = (tx, type, key) =>
  sum(tx.filter((t) => t.type === type && monthKey(t.date) === key));

export const monthCat = (tx, cat, key, upToDay) =>
  sum(
    tx.filter(
      (t) =>
        t.type === 'expense' &&
        t.category === cat &&
        monthKey(t.date) === key &&
        (!upToDay || parseInt(t.date.slice(8), 10) <= upToDay),
    ),
  );

export function catTotals(txs) {
  const m = {};
  txs.forEach((t) => {
    m[t.category] = (m[t.category] || 0) + t.amount;
  });
  return Object.keys(m)
    .map((cat) => ({ cat, value: m[cat] }))
    .sort((a, b) => b.value - a.value);
}

export const sortTx = (list) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

export const totals = (tx) => ({
  income: sum(tx.filter((t) => t.type === 'income')),
  expense: sum(tx.filter((t) => t.type === 'expense')),
});

export const balanceOf = (data) => {
  const t = totals(data.tx);
  return t.income - t.expense - sum(data.goals, (g) => g.saved);
};

export function budgetAlerts(data, key, money) {
  const { budget, tx } = data;
  const out = [];
  const spent = monthTotal(tx, 'expense', key);
  if (budget.monthly > 0) {
    const p = (spent / budget.monthly) * 100;
    if (p >= 100) out.push({ level: 'bad', text: `You are over your monthly budget by ${money(spent - budget.monthly)}.` });
    else if (p >= 80)
      out.push({ level: 'warn', text: `You have used ${pct(p)} of your monthly budget. ${money(budget.monthly - spent)} is left.` });
  }
  EXPENSE_CATEGORIES.forEach((c) => {
    const lim = budget.cats[c] || 0;
    if (lim <= 0) return;
    const s = monthCat(tx, c, key);
    const p = (s / lim) * 100;
    if (p >= 100) out.push({ level: 'bad', text: `${c} is over its limit by ${money(s - lim)}.` });
    else if (p >= 80) out.push({ level: 'warn', text: `${c} has used ${pct(p)} of its limit. ${money(lim - s)} is left.` });
  });
  return out;
}

export const recurringPerMonth = (b) =>
  b.rec === 'weekly' ? (b.amount * 52) / 12 : b.rec === 'monthly' ? b.amount : b.rec === 'yearly' ? b.amount / 12 : 0;

export const overdueCount = (bills) => bills.filter((b) => !b.paid && b.due < today()).length;

export const progressState = (p) => (p >= 100 ? 'bad' : p >= 80 ? 'warn' : '');
