export const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Education',
  'Health',
  'Entertainment',
  'Other',
];
export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Business', 'Investments', 'Gift', 'Other'];
export const CURRENCIES = ['PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR'];

export const catColor = (cat) => {
  const i = EXPENSE_CATEGORIES.indexOf(cat);
  return `var(--c${(i < 0 ? 7 : i) + 1})`;
};

export const RECURRENCE_LABEL = { none: 'One-time', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/income', label: 'Income' },
  { to: '/expenses', label: 'Expenses' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/goals', label: 'Savings goals' },
  { to: '/bills', label: 'Bills' },
  { to: '/reports', label: 'Reports' },
  { to: '/insights', label: 'Insights' },
  { to: '/profile', label: 'Profile' },
  { to: '/forecast', label: 'Forecast' },
];
