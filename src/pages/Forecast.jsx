import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { Notice, PageHead } from '../components/ui';
import { useMoney } from '../context/AuthContext';

export default function Forecast() {
  const money = useMoney();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/forecast?months=3').then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!data) return <p>Loading…</p>;

  return (
    <>
      <PageHead title="Expense forecast" subtitle="Predicted spending for this month and the next two, based on your past months." />
      {!data.enough ? (
        <Notice>{data.message}</Notice>
      ) : (
        <div className="stack">
          <div className="card">
            <h2>Total spending</h2>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={[
                ...data.history.map((h) => ({ month: h.month, actual: h.amount })),
                ...data.forecast.map((f) => ({ month: f.month, predicted: f.amount })),
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(v) => money(v)} />
                <Line dataKey="actual" name="Actual" stroke="#0F766E" strokeWidth={2} />
                <Line dataKey="predicted" name="Predicted" stroke="#E8B04B" strokeWidth={2} strokeDasharray="6 4" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <h2>By category, this month</h2>
            <div className="list">
              {data.categories.map((c) => (
                <div className="row" key={c.category}>
                  <div className="t">{c.category}</div>
                  <div className="num">{money(c.forecast[0].amount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}