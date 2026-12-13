import { useDialogs } from '../components/Dialogs';
import { Notice, PageHead, Pill, ProgressBar } from '../components/ui';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { diffDays, fmtDate, pct, sum, today } from '../utils/helpers';

function GoalCard({ goal }) {
  const money = useMoney();
  const { openGoal, openFund, confirm } = useDialogs();
  const p = goal.target > 0 ? (goal.saved / goal.target) * 100 : 0;
  const done = goal.saved >= goal.target;
  const daysLeft = diffDays(goal.deadline, today());
  const perMonth = Math.max(0, goal.target - goal.saved) / Math.max(1, Math.ceil(daysLeft / 30.44));

  return (
    <div className="card goal">
      <div className="cardhead" style={{ margin: 0 }}>
        <h2>{goal.name}</h2>
        {done ? <Pill tone="good">Completed</Pill> : daysLeft < 0 ? <Pill tone="bad">Deadline passed</Pill> : <Pill>{daysLeft} days left</Pill>}
      </div>
      <div>
        <span className="big">{money(goal.saved)}</span> <span className="muted">of {money(goal.target)}</span>
      </div>
      <ProgressBar percent={p} tone={done ? 'good' : ''} />
      <div className="row" style={{ border: 0, padding: 0 }}>
        <span className="muted sm">Target date {fmtDate(goal.deadline)}</span>
        <span className="num sm">{pct(p)}</span>
      </div>
      {!done && daysLeft >= 0 && (
        <div className="muted sm">
          Save about <b className="num" style={{ color: 'var(--ink)' }}>{money(perMonth)}</b> a month to get there.
        </div>
      )}
      <div className="actions">
        <button className="btn sm primary" onClick={() => openFund({ goal })}>
          Add funds
        </button>
        <button className="btn sm" onClick={() => openGoal({ goal })}>
          Edit
        </button>
        <button
          className="btn sm danger"
          onClick={() =>
            confirm({
              message: 'Delete this savings goal? The money counted toward it returns to your balance.',
              action: { type: 'goal/delete', id: goal.id },
              toast: 'Goal deleted',
            })
          }
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default function Goals() {
  const { data } = useFinance();
  const { openGoal } = useDialogs();
  const money = useMoney();
  const { goals } = data;

  return (
    <>
      <PageHead
        title="Savings goals"
        subtitle={goals.length ? `${money(sum(goals, (g) => g.saved))} saved of ${money(sum(goals, (g) => g.target))} across all goals.` : 'Set a target and a date, then watch the bar fill.'}
      >
        <button className="btn primary" onClick={() => openGoal()}>
          New goal
        </button>
      </PageHead>

      {goals.length ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))', gap: 18 }}>
          {goals.map((g) => (
            <GoalCard key={g.id} goal={g} />
          ))}
        </div>
      ) : (
        <Notice>You have no savings goals yet. Try something like “Emergency fund” with a target of three months of expenses.</Notice>
      )}
    </>
  );
}
