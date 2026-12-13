import { useMemo } from 'react';
import { Notice, PageHead } from '../components/ui';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { budgetAlerts, catTotals, monthCat, monthTotal, overdueCount } from '../utils/calc';
import { EXPENSE_CATEGORIES, catColor } from '../utils/constants';
import { diffDays, monthKey, monthLabel, pct, shiftMonth, sum, today } from '../utils/helpers';

/** Builds the list of plain-language suggestions from the user's records. */
function buildSuggestions(data, money) {
  const t = today();
  const cm = monthKey(t);
  const pm = shiftMonth(cm, -1);
  const dom = parseInt(t.slice(8), 10);
  const { tx } = data;
  const out = [];

  const top = catTotals(tx.filter((x) => x.type === 'expense' && monthKey(x.date) === cm));
  const total = sum(top, (x) => x.value);
  const lastIncome = monthTotal(tx, 'income', pm);
  const lastExpense = monthTotal(tx, 'expense', pm);

  if (total > 0 && top[0].value / total >= 0.4)
    out.push({ tone: 'info', title: `${top[0].cat} is your biggest cost`, text: `${top[0].cat} makes up ${pct((top[0].value / total) * 100)} of this month’s spending so far. A small cut there goes further than trimming smaller categories.` });

  EXPENSE_CATEGORIES.forEach((c) => {
    const now = monthCat(tx, c, cm);
    const before = monthCat(tx, c, pm, dom);
    if (before > 0 && now > before * 1.25 && now - before >= 1000)
      out.push({ tone: 'warn', title: `${c} is running ahead of last month`, text: `You have spent ${money(now)} on ${c.toLowerCase()} so far, which is ${pct(((now - before) / before) * 100)} more than the same days last month (${money(before)}).` });
  });

  budgetAlerts(data, cm, money).forEach((a) =>
    out.push({ tone: 'warn', title: a.level === 'bad' ? 'Budget limit passed' : 'Budget limit getting close', text: a.text }),
  );

  if (data.budget.monthly <= 0)
    out.push({ tone: 'info', title: 'Set a monthly budget', text: `A budget gives the alerts something to measure against. Start with last month’s spending (${money(lastExpense)}) and trim it by 10%.` });

  if (lastIncome > 0) {
    const rate = ((lastIncome - lastExpense) / lastIncome) * 100;
    if (rate < 10) out.push({ tone: 'warn', title: 'Low savings rate last month', text: `You kept ${pct(rate)} of your income in ${monthLabel(pm)}. Many people aim for at least 20%.` });
    else if (rate >= 20) out.push({ tone: 'good', title: 'Strong savings rate', text: `You kept ${pct(rate)} of your income in ${monthLabel(pm)}. Moving part of that into a savings goal makes it count.` });
  }

  const avgNet = [1, 2, 3].reduce((s, n) => {
    const k = shiftMonth(cm, -n);
    return s + monthTotal(tx, 'income', k) - monthTotal(tx, 'expense', k);
  }, 0) / 3;
  data.goals.forEach((g) => {
    const remaining = g.target - g.saved;
    const daysLeft = diffDays(g.deadline, t);
    if (remaining <= 0 || daysLeft < 0) return;
    const need = remaining / Math.max(1, Math.ceil(daysLeft / 30.44));
    if (avgNet > 0 && need > avgNet)
      out.push({ tone: 'warn', title: `${g.name} needs more than you usually save`, text: `It needs about ${money(need)} a month, and your recent average surplus is ${money(avgNet)}. Consider a later deadline or a smaller target.` });
  });

  const od = overdueCount(data.bills);
  if (od > 0) out.push({ tone: 'warn', title: `${od} overdue bill${od === 1 ? '' : 's'}`, text: 'Paying overdue bills first avoids late fees. You can mark them paid on the Bills page.' });

  if (!out.length) out.push({ tone: 'good', title: 'Nothing needs attention', text: 'Your spending, budget and bills look steady. Check back as the month goes on.' });
  return out;
}

export default function Insights() {
  const { data } = useFinance();
  const money = useMoney();
  const t = today();
  const cm = monthKey(t);
  const pm = shiftMonth(cm, -1);
  const dom = parseInt(t.slice(8), 10);

  const top = useMemo(() => catTotals(data.tx.filter((x) => x.type === 'expense' && monthKey(x.date) === cm)), [data.tx, cm]);
  const suggestions = useMemo(() => buildSuggestions(data, money), [data, money]);
  const comparison = EXPENSE_CATEGORIES.map((c) => ({
    cat: c,
    last: monthCat(data.tx, c, pm),
    lastToDate: monthCat(data.tx, c, pm, dom),
    now: monthCat(data.tx, c, cm),
  })).filter((r) => r.last > 0 || r.now > 0);
  const maxTop = top.length ? top[0].value : 1;

  return (
    <>
      <PageHead title="Smart spending insights" subtitle="Simple observations based on your own records." />
      <div className="stack">
        <div className="grid2">
          <div className="card">
            <h2>Highest spending this month</h2>
            {top.length ? (
              <div className="list">
                {top.slice(0, 5).map((x) => (
                  <div className="row" key={x.cat} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                    <div className="row" style={{ border: 0, padding: 0 }}>
                      <span>
                        <i className="dot" style={{ background: catColor(x.cat) }} />
                        {x.cat}
                      </span>
                      <span className="num">{money(x.value)}</span>
                    </div>
                    <div className="bar">
                      <i style={{ width: `${(x.value / maxTop) * 100}%`, background: catColor(x.cat) }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Notice>No expenses recorded this month yet.</Notice>
            )}
          </div>

          <div className="card">
            <h2>Suggestions</h2>
            <div className="stack" style={{ gap: 10 }}>
              {suggestions.map((s, i) => (
                <div className={`insight ${s.tone}`} key={i}>
                  <b>{s.title}</b>
                  <span className="muted">{s.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <h2>
            {monthLabel(cm, true)} compared with {monthLabel(pm, true)}
          </h2>
          <p className="muted sm" style={{ margin: '-6px 0 10px' }}>
            This month covers days 1–{dom}. The change compares the same days of last month.
          </p>
          {comparison.length ? (
            <div className="tblwrap">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="r">Last month (full)</th>
                    <th className="r">This month so far</th>
                    <th className="r">Change vs. same days</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((r) => {
                    const ch = r.lastToDate > 0 ? ((r.now - r.lastToDate) / r.lastToDate) * 100 : null;
                    return (
                      <tr key={r.cat}>
                        <td>
                          <i className="dot" style={{ background: catColor(r.cat) }} />
                          {r.cat}
                        </td>
                        <td className="r num">{money(r.last)}</td>
                        <td className="r num">{money(r.now)}</td>
                        <td className={`r num ${ch == null ? '' : ch > 0 ? 'neg' : 'pos'}`}>{ch == null ? '—' : `${ch > 0 ? '+' : '−'}${pct(Math.abs(ch))}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Notice>Add a few expenses to see month-to-month comparisons.</Notice>
          )}
        </div>
      </div>
    </>
  );
}
