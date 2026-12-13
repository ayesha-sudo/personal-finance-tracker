import { CategoryBreakdown } from '../components/Charts';
import { useDialogs } from '../components/Dialogs';
import TransactionTable from '../components/TransactionTable';
import { Notice, PageHead, StatStrip } from '../components/ui';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { monthTotal, sortTx } from '../utils/calc';
import { monthKey, monthLabel, sum, today } from '../utils/helpers';

/** Shared page for Income and Expenses management. */
export default function TypePage({ type }) {
  const { data } = useFinance();
  const { openTx } = useDialogs();
  const money = useMoney();
  const income = type === 'income';
  const cm = monthKey(today());

  const list = sortTx(data.tx.filter((t) => t.type === type));
  const thisMonthExpenses = data.tx.filter((t) => t.type === 'expense' && monthKey(t.date) === cm);

  return (
    <>
      <PageHead title={income ? 'Income' : 'Expenses'} subtitle={income ? 'Every source of money coming in.' : 'Everything you spend, by category.'}>
        <button className="btn primary" onClick={() => openTx({ type })}>
          {income ? 'Add income' : 'Add expense'}
        </button>
      </PageHead>

      <div className="stack">
        <StatStrip
          columns={2}
          items={[
            { label: monthLabel(cm), value: money(monthTotal(data.tx, type, cm)) },
            { label: 'All time', value: money(sum(list)), sub: `${list.length} record${list.length === 1 ? '' : 's'}` },
          ]}
        />

        {!income && (
          <div className="card">
            <h2>This month by category</h2>
            <CategoryBreakdown txs={thisMonthExpenses} />
          </div>
        )}

        <div className="card">
          <h2>All {income ? 'income' : 'expense'} records</h2>
          {list.length ? (
            <TransactionTable transactions={list} variant="typed" />
          ) : (
            <Notice>Nothing recorded yet. Use the button above to add your first {income ? 'income' : 'expense'}.</Notice>
          )}
        </div>
      </div>
    </>
  );
}
