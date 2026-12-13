import { useDialogs } from '../components/Dialogs';
import { DueBadge, Notice, PageHead, Pill, StatStrip } from '../components/ui';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { useToast } from '../context/ToastContext';
import { overdueCount, recurringPerMonth } from '../utils/calc';
import { RECURRENCE_LABEL } from '../utils/constants';
import { addDays, fmtDate, sum, today } from '../utils/helpers';

function BillRow({ bill }) {
  const money = useMoney();
  const toast = useToast();
  const { dispatch } = useFinance();
  const { openBill, confirm } = useDialogs();

  const pay = async () => {
    try {
      const { bill: updated } = await dispatch({ type: 'bill/pay', id: bill.id, date: today() });
      toast(updated.paid ? 'Marked paid and added to expenses' : `Paid. Next due ${fmtDate(updated.due)}`);
    } catch (err) {
      toast(err.message);
    }
  };

  return (
    <div className="row">
      <div>
        <div className="t">{bill.name}</div>
        <div className="muted sm">
          {bill.category} · due {fmtDate(bill.due)} · <Pill tone="acc">{RECURRENCE_LABEL[bill.rec]}</Pill>
        </div>
      </div>
      <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
        <div className="num">{money(bill.amount)}</div>
        {bill.paid ? <Pill tone="good">Paid</Pill> : <DueBadge due={bill.due} />}
        <div>
          {!bill.paid && (
            <button className="link" onClick={pay}>
              Mark paid
            </button>
          )}
          <button className="link" onClick={() => openBill({ bill })}>
            Edit
          </button>
          <button className="link bad" onClick={() => confirm({ message: 'Delete this bill?', action: { type: 'bill/delete', id: bill.id }, toast: 'Bill deleted' })}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Bills() {
  const { data } = useFinance();
  const { openBill } = useDialogs();
  const money = useMoney();

  const open = data.bills.filter((b) => !b.paid).sort((a, b) => a.due.localeCompare(b.due));
  const paid = data.bills.filter((b) => b.paid);
  const week = open.filter((b) => b.due <= addDays(today(), 7));
  const recurring = data.bills.filter((b) => b.rec !== 'none');
  const overdue = overdueCount(data.bills);

  return (
    <>
      <PageHead title="Bills & payments" subtitle="Due dates, recurring payments and subscriptions in one place.">
        <button className="btn primary" onClick={() => openBill()}>
          Add bill
        </button>
      </PageHead>

      <div className="stack">
        <StatStrip
          columns={3}
          items={[
            { label: 'Due within 7 days', value: money(sum(week)), sub: `${week.length} bill${week.length === 1 ? '' : 's'}` },
            { label: 'Overdue', value: overdue, tone: overdue ? 'neg' : '' },
            { label: 'Recurring per month', value: money(sum(recurring, recurringPerMonth)), sub: `${recurring.length} recurring` },
          ]}
        />

        <div className="card">
          <h2>Upcoming</h2>
          {open.length ? (
            <div className="list">
              {open.map((b) => (
                <BillRow key={b.id} bill={b} />
              ))}
            </div>
          ) : (
            <Notice>No unpaid bills. Add one to track its due date.</Notice>
          )}
        </div>

        {paid.length > 0 && (
          <div className="card">
            <h2>Paid</h2>
            <div className="list">
              {paid.map((b) => (
                <BillRow key={b.id} bill={b} />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
