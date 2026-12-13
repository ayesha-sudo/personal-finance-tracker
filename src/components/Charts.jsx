import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMoney } from '../context/AuthContext';
import { catTotals } from '../utils/calc';
import { catColor } from '../utils/constants';
import { compactNum, pct, sum } from '../utils/helpers';
import { Notice } from './ui';

const tick = { fill: 'var(--muted)', fontSize: 11, fontFamily: 'var(--mono)' };
const tooltipStyle = {
  contentStyle: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--ink)' },
  labelStyle: { color: 'var(--ink)', fontWeight: 600 },
  itemStyle: { color: 'var(--ink)' },
  cursor: { fill: 'var(--surface2)' },
};

/** data: [{ label, income, expense }] */
export function IncomeExpenseChart({ data, ariaLabel }) {
  const money = useMoney();
  return (
    <div className="chartbox" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={3}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: 'var(--line)' }} />
          <YAxis tick={tick} tickLine={false} axisLine={false} width={46} tickFormatter={compactNum} />
          <Tooltip {...tooltipStyle} formatter={(v) => money(v)} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: 'var(--muted)' }} />
          <Bar dataKey="income" name="Income" fill="var(--c1)" radius={[3, 3, 0, 0]} maxBarSize={22} />
          <Bar dataKey="expense" name="Expenses" fill="var(--c2)" radius={[3, 3, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Donut plus a ranked list. txs: expense transactions for the period. */
export function CategoryBreakdown({ txs }) {
  const money = useMoney();
  const rows = catTotals(txs);
  const total = sum(rows, (r) => r.value);
  if (!total) return <Notice>No expenses in this period yet.</Notice>;
  return (
    <div className="donutwrap">
      <div className="donutbox" role="img" aria-label="Spending by category">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="cat" innerRadius={52} outerRadius={82} paddingAngle={1} stroke="var(--surface)" strokeWidth={2}>
              {rows.map((r) => (
                <Cell key={r.cat} fill={catColor(r.cat)} />
              ))}
            </Pie>
            <Tooltip {...tooltipStyle} formatter={(v) => money(v)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="center">
          <span className="muted sm">Spent</span>
          <b>{money(total, true)}</b>
        </div>
      </div>
      <div className="list">
        {rows.map((r) => (
          <div className="row" key={r.cat}>
            <div>
              <i className="dot" style={{ background: catColor(r.cat) }} />
              {r.cat}
            </div>
            <div className="num">
              {money(r.value)} <span className="muted sm">{pct((r.value / total) * 100)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
