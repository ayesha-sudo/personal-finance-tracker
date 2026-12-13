import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { IncomeExpenseChart } from '../components/Charts';
import { useDialogs } from '../components/Dialogs';
import TransactionTable from '../components/TransactionTable';
import { Alerts, DueBadge, Notice, PageHead, ProgressBar, StatStrip } from '../components/ui';
import { useAuth, useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { balanceOf, budgetAlerts, monthTotal, sortTx, totals } from '../utils/calc';
import { fmtDate, monthKey, monthLabel, pct, shiftMonth, sum, today } from '../utils/helpers';

export default function Dashboard() {
  const { user } = useAuth();
  const { data } = useFinance();
  const { openTx } = useDialogs();
  const money = useMoney();

  const cm = monthKey(today());
  const all = totals(data.tx);
  const savings = sum(data.goals, (g) => g.saved);
  const balance = balanceOf(data);
  const mi = monthTotal(data.tx, 'income', cm);
  const me = monthTotal(data.tx, 'expense', cm);
  const net = mi - me;
  const alerts = budgetAlerts(data, cm, money);

  const chartData = useMemo(
    () =>
      [5, 4, 3, 2, 1, 0].map((i) => {
        const k = shiftMonth(cm, -i);
        return { label: monthLabel(k, true), income: monthTotal(data.tx, 'income', k), expense: monthTotal(data.tx, 'expense', k) };
      }),
    [data.tx, cm],
  );
  const recent = sortTx(data.tx).slice(0, 6);
  const bills = data.bills.filter((b) => !b.paid).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
  const budgetPct = data.budget.monthly > 0 ? (me / data.budget.monthly) * 100 : 0;

  return (
    <>
      <PageHead eyebrow={monthLabel(cm)} title={`Hello, ${user.name.split(' ')[0]}`}>
        <button className="btn" onClick={() => openTx({ type: 'income' })}>
          Add income
        </button>
        <button className="btn primary" onClick={() => openTx({ type: 'expense' })}>
          Add expense
        </button>
      </PageHead>

      <div className="stack">
        {user.demo && <Notice>You are viewing example data in the demo account. Everything here is made up, and you can edit or delete it.</Notice>}
        <Alerts alerts={alerts} />

        <StatStrip
          items={[
            { label: 'Total income', value: money(all.income), tone: 'pos', sub: 'All time' },
            { label: 'Total expenses', value: money(all.expense), sub: 'All time' },
            { label: 'Current balance', value: money(balance), tone: balance < 0 ? 'neg' : '', sub: 'After money set aside for goals' },
            { label: 'Total savings', value: money(savings), sub: `Across ${data.goals.length} goal${data.goals.length === 1 ? '' : 's'}` },
          ]}
        />

        <div className="split">
          <div className="card">
            <div className="cardhead">
              <h2>Last six months</h2>
            </div>
            <IncomeExpenseChart data={chartData} ariaLabel="Income and expenses for the last six months" />
          </div>

          <div className="card">
            <h2>{monthLabel(cm)} summary</h2>
            <div className="list">
              <div className="row">
                <span className="muted">Income</span>
                <span className="num pos">{money(mi)}</span>
              </div>
              <div className="row">
                <span className="muted">Expenses</span>
                <span className="num">{money(me)}</span>
              </div>
              <div className="row">
                <span className="muted">Net</span>
                <span className={`num ${net < 0 ? 'neg' : 'pos'}`}>
                  {net < 0 ? '−' : ''}
                  {money(Math.abs(net))}
                </span>
              </div>
              <div className="row">
                <span className="muted">Savings rate</span>
                <span className="num">{mi > 0 ? pct((net / mi) * 100) : '—'}</span>
              </div>
            </div>
            {data.budget.monthly > 0 ? (
              <div style={{ marginTop: 14 }}>
                <div className="row" style={{ border: 0, padding: '0 0 6px' }}>
                  <span className="muted">Budget used</span>
                  <span className="num">
                    {money(me)} / {money(data.budget.monthly)}
                  </span>
                </div>
                <ProgressBar percent={budgetPct} />
              </div>
            ) : (
              <p className="muted sm" style={{ marginTop: 14 }}>
                No monthly budget yet. <Link className="link" to="/budgets">Set one</Link>
              </p>
            )}
          </div>
        </div>

        <div className="split">
          <div className="card">
            <div className="cardhead">
              <h2>Recent transactions</h2>
              <Link className="link" to="/transactions">View all</Link>
            </div>
            {recent.length ? (
              <TransactionTable transactions={recent} variant="compact" />
            ) : (
              <Notice>No transactions yet. Add your first income or expense to see your numbers fill in.</Notice>
            )}
          </div>

          <div className="card">
            <div className="cardhead">
              <h2>Upcoming bills</h2>
              <Link className="link" to="/bills">Manage</Link>
            </div>
            {bills.length ? (
              <div className="list">
                {bills.map((b) => (
                  <div className="row" key={b.id}>
                    <div>
                      <div className="t">{b.name}</div>
                      <div className="muted sm">{fmtDate(b.due)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="num">{money(b.amount)}</div>
                      <DueBadge due={b.due} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Notice>No bills added yet.</Notice>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
