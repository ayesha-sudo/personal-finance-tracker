import { useMoney } from '../context/AuthContext';
import { catColor } from '../utils/constants';
import { fmtDate } from '../utils/helpers';
import { useDialogs } from './Dialogs';
import { Pill } from './ui';

/**
 * variant: 'compact' (dashboard, no actions) | 'typed' (income/expense pages) | 'all' (history, shows type column)
 */
export default function TransactionTable({ transactions, variant = 'typed' }) {
  const money = useMoney();
  const { openTx, confirm } = useDialogs();
  const showActions = variant !== 'compact';
  const showType = variant === 'all';

  return (
    <div className="tblwrap">
      <table className={variant === 'compact' ? 'compact' : undefined}>
        {variant !== 'compact' && (
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              {showType && <th>Type</th>}
              <th className="r">Amount</th>
              {showActions && <th />}
            </tr>
          </thead>
        )}
        <tbody>
          {transactions.map((t) => {
            const income = t.type === 'income';
            return (
              <tr key={t.id}>
                <td className="num">{fmtDate(t.date)}</td>
                <td>{t.desc || '—'}</td>
                <td>
                  <i className="dot" style={{ background: income ? 'var(--good)' : catColor(t.category) }} />
                  {t.category}
                </td>
                {showType && (
                  <td>
                    <Pill tone={income ? 'good' : ''}>{income ? 'Income' : 'Expense'}</Pill>
                  </td>
                )}
                <td className={`r num ${income ? 'pos' : ''}`}>
                  {income ? '+' : '−'}
                  {money(t.amount)}
                </td>
                {showActions && (
                  <td className="act">
                    <button className="link" onClick={() => openTx({ tx: t })}>
                      Edit
                    </button>
                    <button
                      className="link bad"
                      onClick={() =>
                        confirm({
                          message: 'Delete this transaction? This cannot be undone.',
                          action: { type: 'tx/delete', id: t.id },
                          toast: 'Deleted',
                        })
                      }
                    >
                      Delete
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
