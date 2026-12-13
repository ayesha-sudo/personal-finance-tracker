import { useMemo, useState } from 'react';
import { CategoryBreakdown, IncomeExpenseChart } from '../components/Charts';
import { useDialogs } from '../components/Dialogs';
import { PageHead, StatStrip } from '../components/ui';
import { useAuth, useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { catTotals, monthCat, sortTx, totals } from '../utils/calc';
import { catColor } from '../utils/constants';
import { monthKey, monthLabel, pct, shiftMonth, toCSV, today } from '../utils/helpers';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKS = ['Days 1–7', 'Days 8–14', 'Days 15–21', 'Day 22+'];

export default function Reports() {
  const { user } = useAuth();
  const { data } = useFinance();
  const { openExport } = useDialogs();
  const money = useMoney();

  const cm = monthKey(today());
  const [mode, setMode] = useState('monthly');
  const [month, setMonth] = useState(cm);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const monthly = mode === 'monthly';

  const report = useMemo(() => {
    const txs = data.tx.filter((t) => (monthly ? monthKey(t.date) === month : t.date.slice(0, 4) === year));
    const labels = monthly ? WEEKS : MONTHS;
    const rows = labels.map((label) => ({ label, income: 0, expense: 0 }));
    txs.forEach((t) => {
      const i = monthly ? Math.min(3, Math.floor((parseInt(t.date.slice(8), 10) - 1) / 7)) : parseInt(t.date.slice(5, 7), 10) - 1;
      rows[i][t.type] += t.amount;
    });
    return { txs, rows, ...totals(txs) };
  }, [data.tx, monthly, month, year]);

  const net = report.income - report.expense;
  const expenseTxs = report.txs.filter((t) => t.type === 'expense');
  const catRows = catTotals(expenseTxs);
  const catSum = catRows.reduce((s, r) => s + r.value, 0);
  const monthOptions = Array.from({ length: 12 }, (_, i) => shiftMonth(cm, -i));
  const yearOptions = Array.from({ length: 4 }, (_, i) => String(new Date().getFullYear() - i));

  const exportCsv = () => {
    const rows = [
      ['Personal Finance Tracker report'],
      ['Period', monthly ? monthLabel(month) : year],
      ['Currency', user.currency],
      [],
      ['Total income', report.income],
      ['Total expenses', report.expense],
      ['Net', net],
      [],
      ['Income vs expenses'],
      [monthly ? 'Week' : 'Month', 'Income', 'Expenses'],
      ...report.rows.map((r) => [r.label, r.income, r.expense]),
      [],
      ['Expenses by category'],
      ['Category', 'Amount'],
      ...catRows.map((r) => [r.cat, r.value]),
      [],
      ['Transactions'],
      ['Date', 'Type', 'Category', 'Description', 'Amount'],
      ...sortTx(report.txs).map((t) => [t.date, t.type, t.category, t.desc, t.amount]),
    ];
    openExport({ title: `Report ${monthly ? month : year}`, csv: toCSV(rows) });
  };

  return (
    <>
      <PageHead title="Reports & analytics" subtitle="Income against expenses, and where the money went.">
        <button className="btn" onClick={exportCsv}>
          Export CSV
        </button>
      </PageHead>

      <div className="stack">
        <div className="card">
          <div className="actions" style={{ alignItems: 'flex-end' }}>
            <div className="seg" role="group" aria-label="Report period">
              <button aria-pressed={monthly} onClick={() => setMode('monthly')}>
                Monthly
              </button>
              <button aria-pressed={!monthly} onClick={() => setMode('yearly')}>
                Yearly
              </button>
            </div>
            {monthly ? (
              <label className="field" htmlFor="r-month" style={{ minWidth: 170 }}>
                <span>Month</span>
                <select id="r-month" value={month} onChange={(e) => setMonth(e.target.value)}>
                  {monthOptions.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="field" htmlFor="r-year" style={{ minWidth: 120 }}>
                <span>Year</span>
                <select id="r-year" value={year} onChange={(e) => setYear(e.target.value)}>
                  {yearOptions.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        <StatStrip
          items={[
            { label: 'Income', value: money(report.income), tone: 'pos' },
            { label: 'Expenses', value: money(report.expense) },
            { label: 'Net', value: `${net < 0 ? '−' : ''}${money(Math.abs(net))}`, tone: net < 0 ? 'neg' : 'pos' },
            { label: 'Savings rate', value: report.income > 0 ? pct((net / report.income) * 100) : '—' },
          ]}
        />

        <div className="card">
          <h2>Income vs. expenses</h2>
          <IncomeExpenseChart data={report.rows} ariaLabel="Income versus expenses" />
        </div>

        <div className="card">
          <h2>Expenses by category</h2>
          <CategoryBreakdown txs={expenseTxs} />
          {catRows.length > 0 && (
            <div className="tblwrap" style={{ marginTop: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="r">Spent</th>
                    <th className="r">Share</th>
                    {monthly && <th className="r">Vs. previous month</th>}
                  </tr>
                </thead>
                <tbody>
                  {catRows.map((r) => {
                    const prev = monthly ? monthCat(data.tx, r.cat, shiftMonth(month, -1)) : 0;
                    const change = prev > 0 ? ((r.value - prev) / prev) * 100 : null;
                    return (
                      <tr key={r.cat}>
                        <td>
                          <i className="dot" style={{ background: catColor(r.cat) }} />
                          {r.cat}
                        </td>
                        <td className="r num">{money(r.value)}</td>
                        <td className="r num">{pct((r.value / catSum) * 100)}</td>
                        {monthly && <td className="r num">{change == null ? 'new' : `${change >= 0 ? '+' : '−'}${pct(Math.abs(change))}`}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
