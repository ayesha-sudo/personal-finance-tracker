import { useMemo, useState } from 'react';
import { useDialogs } from '../components/Dialogs';
import TransactionTable from '../components/TransactionTable';
import { Notice, PageHead } from '../components/ui';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { sortTx, totals } from '../utils/calc';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/constants';
import { toCSV } from '../utils/helpers';

const ALL_CATEGORIES = Array.from(new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]));
const BLANK = { q: '', type: 'all', cat: 'all', from: '', to: '' };

export default function History() {
  const { data } = useFinance();
  const { openTx, openExport } = useDialogs();
  const money = useMoney();
  const [f, setF] = useState(BLANK);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const list = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return sortTx(
      data.tx.filter((t) => {
        if (f.type !== 'all' && t.type !== f.type) return false;
        if (f.cat !== 'all' && t.category !== f.cat) return false;
        if (f.from && t.date < f.from) return false;
        if (f.to && t.date > f.to) return false;
        if (q && `${t.desc} ${t.category}`.toLowerCase().indexOf(q) < 0) return false;
        return true;
      }),
    );
  }, [data.tx, f]);

  const sums = totals(list);
  const exportCsv = () =>
    openExport({
      title: 'Transactions',
      csv: toCSV([['Date', 'Type', 'Category', 'Description', 'Amount'], ...list.map((t) => [t.date, t.type, t.category, t.desc, t.amount])]),
    });

  return (
    <>
      <PageHead title="Transactions" subtitle="Search and filter every income and expense record.">
        <button className="btn" onClick={exportCsv}>
          Export CSV
        </button>
        <button className="btn primary" onClick={() => openTx()}>
          Add transaction
        </button>
      </PageHead>

      <div className="stack">
        <div className="card">
          <div className="filters">
            <label className="field wide" htmlFor="flt-q">
              <span>Search</span>
              <input id="flt-q" type="search" placeholder="Description or category" value={f.q} onChange={set('q')} />
            </label>
            <label className="field" htmlFor="flt-type">
              <span>Type</span>
              <select id="flt-type" value={f.type} onChange={set('type')}>
                <option value="all">All</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </label>
            <label className="field" htmlFor="flt-cat">
              <span>Category</span>
              <select id="flt-cat" value={f.cat} onChange={set('cat')}>
                <option value="all">All</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field" htmlFor="flt-from">
              <span>From</span>
              <input id="flt-from" type="date" value={f.from} onChange={set('from')} />
            </label>
            <label className="field" htmlFor="flt-to">
              <span>To</span>
              <input id="flt-to" type="date" value={f.to} onChange={set('to')} />
            </label>
            <button className="btn" onClick={() => setF(BLANK)}>
              Clear
            </button>
          </div>
        </div>

        <div className="card">
          <div className="row" style={{ paddingTop: 0 }}>
            <span className="muted">
              {list.length} transaction{list.length === 1 ? '' : 's'}
            </span>
            <span className="num sm">
              <span className="pos">+{money(sums.income)}</span> &nbsp; −{money(sums.expense)}
            </span>
          </div>
          {list.length ? <TransactionTable transactions={list} variant="all" /> : <Notice>No transactions match these filters.</Notice>}
        </div>
      </div>
    </>
  );
}
