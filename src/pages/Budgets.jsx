import { useDialogs } from '../components/Dialogs';
import { Alerts, Notice, PageHead, Pill, ProgressBar, StatStrip } from '../components/ui';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { budgetAlerts, monthCat, monthTotal, progressState } from '../utils/calc';
import { EXPENSE_CATEGORIES, catColor } from '../utils/constants';
import { daysInMonth, monthKey, monthLabel, pct, today } from '../utils/helpers';

export default function Budgets() {
  const { data } = useFinance();
  const { openBudget } = useDialogs();
  const money = useMoney();

  const { budget, tx } = data;
  const cm = monthKey(today());
  const spent = monthTotal(tx, 'expense', cm);
  const daysLeft = daysInMonth(cm) - parseInt(today().slice(8), 10) + 1;
  const p = budget.monthly > 0 ? (spent / budget.monthly) * 100 : 0;
  const remaining = budget.monthly - spent;

  return (
    <>
      <PageHead title="Budgets" subtitle="A monthly total plus a limit for each category. You get an alert once a limit reaches 80%.">
        <button className="btn primary" onClick={openBudget}>
          Edit budget
        </button>
      </PageHead>

      <div className="stack">
        <Alerts alerts={budgetAlerts(data, cm, money)} />

        {budget.monthly > 0 ? (
          <div className="card">
            <div className="cardhead">
              <h2>{monthLabel(cm)} budget</h2>
              <Pill tone={progressState(p) || 'good'}>{p >= 100 ? 'Over budget' : p >= 80 ? 'Close to limit' : 'On track'}</Pill>
            </div>
            <StatStrip
              columns={3}
              items={[
                { label: 'Budget', value: money(budget.monthly) },
                { label: 'Spent', value: money(spent) },
                {
                  label: 'Remaining',
                  value: `${remaining < 0 ? '−' : ''}${money(Math.abs(remaining))}`,
                  tone: remaining < 0 ? 'neg' : '',
                  sub: remaining > 0 ? `About ${money(remaining / daysLeft)} a day for ${daysLeft} more days` : undefined,
                },
              ]}
            />
            <div style={{ marginTop: 14 }}>
              <ProgressBar percent={p} />
            </div>
          </div>
        ) : (
          <Notice>You have not set a monthly budget. Choose an amount to see how much of it is left as you spend.</Notice>
        )}

        <div className="grid2">
          {EXPENSE_CATEGORIES.map((c) => {
            const lim = budget.cats[c] || 0;
            const s = monthCat(tx, c, cm);
            const cp = lim > 0 ? (s / lim) * 100 : 0;
            return (
              <div className="card" style={{ padding: '14px 16px' }} key={c}>
                <div className="row" style={{ border: 0, padding: lim > 0 ? '0 0 8px' : 0 }}>
                  <div>
                    <i className="dot" style={{ background: catColor(c) }} />
                    <b>{c}</b>
                  </div>
                  <div className="num sm">
                    {lim > 0 ? `${money(s)} / ${money(lim)}` : <>{money(s)} <span className="muted">· no limit</span></>}
                  </div>
                </div>
                {lim > 0 && (
                  <>
                    <ProgressBar percent={cp} />
                    <div className="row" style={{ border: 0, padding: '8px 0 0' }}>
                      <span className="muted sm">{cp >= 100 ? `Over by ${money(s - lim)}` : `${money(lim - s)} left`}</span>
                      <Pill tone={progressState(cp) || 'good'}>{pct(cp)}</Pill>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
