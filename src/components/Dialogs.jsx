import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useMoney } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { useToast } from '../context/ToastContext';
import { balanceOf } from '../utils/calc';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/constants';
import { addDays, isDate, toNumber, today } from '../utils/helpers';

const DialogContext = createContext(null);
export const useDialogs = () => useContext(DialogContext);

/* ---------- building blocks ---------- */

export function Field({ label, id, className = '', children, ...input }) {
  return (
    <label className={`field ${className}`} htmlFor={id}>
      <span>{label}</span>
      {children || <input id={id} {...input} />}
    </label>
  );
}

export function SelectField({ label, id, value, onChange, options, className = '' }) {
  return (
    <label className={`field ${className}`} htmlFor={id}>
      <span>{label}</span>
      <select id={id} value={value} onChange={onChange}>
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function Modal({ title, wide, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const first = ref.current?.querySelector('input:not([type=hidden]),select,textarea');
    first?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Form with an error line and Cancel/Submit. onSubmit returns an error string, or nothing on success. */
function FormModal({ title, submitLabel = 'Save', danger, wide, onClose, onSubmit, children }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const handle = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const err = await onSubmit();
      if (err) {
        setError(err);
        setBusy(false);
      } else onClose();
    } catch (ex) {
      setError(ex.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };
  return (
    <Modal title={title} wide={wide} onClose={onClose}>
      <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {children}
        <p className="err" role="alert">
          {error}
        </p>
        <div className="mfoot">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={`btn ${danger ? 'danger' : 'primary'}`} disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ---------- individual dialogs ---------- */

function TxDialog({ type, tx, onClose }) {
  const { dispatch } = useFinance();
  const toast = useToast();
  const [form, setForm] = useState(() => ({
    type: tx?.type || type || 'expense',
    amount: tx?.amount ?? '',
    category: tx?.category || (type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]),
    date: tx?.date || today(),
    desc: tx?.desc || '',
  }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const cats = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const canPickType = !tx && !type;

  const changeType = (e) => {
    const t = e.target.value;
    setForm((f) => ({ ...f, type: t, category: (t === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0] }));
  };

  const submit = async () => {
    const amount = toNumber(form.amount);
    if (!(amount > 0)) return 'Enter an amount greater than zero.';
    if (!isDate(form.date)) return 'Choose a valid date.';
    const payload = { type: form.type, category: form.category, amount, date: form.date, desc: form.desc.trim() };
    await dispatch(tx ? { type: 'tx/update', id: tx.id, payload } : { type: 'tx/add', payload });
    toast(tx ? 'Changes saved' : 'Added');
    return null;
  };

  const kind = form.type === 'income' ? 'income' : 'expense';
  return (
    <FormModal title={`${tx ? 'Edit' : 'Add'} ${canPickType ? 'transaction' : kind}`} submitLabel={tx ? 'Save changes' : 'Add'} onClose={onClose} onSubmit={submit}>
      <div className="formgrid">
        {canPickType && <SelectField label="Type" id="f-type" className="full" value={form.type} onChange={changeType} options={[['expense', 'Expense'], ['income', 'Income']]} />}
        <Field label="Amount" id="f-amount" type="number" step="0.01" min="0.01" inputMode="decimal" required value={form.amount} onChange={set('amount')} />
        <SelectField label="Category" id="f-category" value={form.category} onChange={set('category')} options={cats} />
        <Field label="Date" id="f-date" type="date" required value={form.date} onChange={set('date')} />
        <Field label="Description" id="f-desc" className="full" maxLength={120} placeholder="Optional" value={form.desc} onChange={set('desc')} />
      </div>
    </FormModal>
  );
}

function BudgetDialog({ onClose }) {
  const { data, dispatch } = useFinance();
  const toast = useToast();
  const [monthly, setMonthly] = useState(data.budget.monthly || '');
  const [cats, setCats] = useState(() => Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, data.budget.cats[c] || ''])));

  const submit = async () => {
    const m = monthly === '' ? 0 : toNumber(monthly);
    if (!(m >= 0)) return 'Monthly budget must be zero or more.';
    const out = {};
    for (const c of EXPENSE_CATEGORIES) {
      if (cats[c] === '') continue;
      const n = toNumber(cats[c]);
      if (!(n >= 0)) return `${c} limit must be zero or more.`;
      if (n > 0) out[c] = n;
    }
    await dispatch({ type: 'budget/set', payload: { monthly: m, cats: out } });
    toast('Budget saved');
    return null;
  };

  return (
    <FormModal title="Edit budget" onClose={onClose} onSubmit={submit}>
      <div className="formgrid">
        <Field label="Monthly budget" id="b-monthly" className="full" type="number" min="0" step="1" inputMode="decimal" placeholder="0" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
        {EXPENSE_CATEGORIES.map((c) => (
          <Field key={c} label={`${c} limit`} id={`b-${c}`} type="number" min="0" step="1" inputMode="decimal" placeholder="No limit" value={cats[c]} onChange={(e) => setCats((s) => ({ ...s, [c]: e.target.value }))} />
        ))}
      </div>
      <p className="muted sm">Leave a category blank to track it without a limit.</p>
    </FormModal>
  );
}

function GoalDialog({ goal, onClose }) {
  const { dispatch } = useFinance();
  const toast = useToast();
  const [f, setF] = useState({
    name: goal?.name || '',
    target: goal?.target ?? '',
    saved: goal?.saved ?? 0,
    deadline: goal?.deadline || addDays(today(), 180),
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async () => {
    const name = f.name.trim();
    const target = toNumber(f.target);
    const saved = f.saved === '' ? 0 : toNumber(f.saved);
    if (!name) return 'Give the goal a name.';
    if (!(target > 0)) return 'Target must be greater than zero.';
    if (!(saved >= 0)) return 'Saved amount cannot be negative.';
    if (!isDate(f.deadline)) return 'Choose a target date.';
    const payload = { name, target, saved, deadline: f.deadline };
    await dispatch(goal ? { type: 'goal/update', id: goal.id, payload } : { type: 'goal/add', payload });
    toast('Goal saved');
    return null;
  };

  return (
    <FormModal title={goal ? 'Edit goal' : 'New savings goal'} onClose={onClose} onSubmit={submit}>
      <div className="formgrid">
        <Field label="Goal name" id="g-name" className="full" required maxLength={60} placeholder="Emergency fund" value={f.name} onChange={set('name')} />
        <Field label="Target amount" id="g-target" type="number" min="1" step="1" inputMode="decimal" required value={f.target} onChange={set('target')} />
        <Field label="Saved so far" id="g-saved" type="number" min="0" step="1" inputMode="decimal" value={f.saved} onChange={set('saved')} />
        <Field label="Target date" id="g-deadline" className="full" type="date" required value={f.deadline} onChange={set('deadline')} />
      </div>
    </FormModal>
  );
}

function FundDialog({ goal, onClose }) {
  const { data, dispatch } = useFinance();
  const money = useMoney();
  const toast = useToast();
  const [amount, setAmount] = useState('');

  const submit = async () => {
    const a = toNumber(amount);
    if (!(a > 0)) return 'Enter an amount greater than zero.';
    await dispatch({ type: 'goal/fund', id: goal.id, amount: a });
    toast(goal.saved + a >= goal.target ? 'Goal reached!' : 'Funds added');
    return null;
  };

  return (
    <FormModal title={`Add funds to ${goal.name}`} submitLabel="Add funds" onClose={onClose} onSubmit={submit}>
      <p className="muted">
        {money(goal.saved)} saved of {money(goal.target)}. You have {money(Math.max(0, balanceOf(data)))} available.
      </p>
      <Field label="Amount to add" id="fund-amount" type="number" min="0.01" step="0.01" inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} />
    </FormModal>
  );
}

function BillDialog({ bill, onClose }) {
  const { dispatch } = useFinance();
  const toast = useToast();
  const [f, setF] = useState({
    name: bill?.name || '',
    amount: bill?.amount ?? '',
    category: bill?.category || 'Bills',
    due: bill?.due || addDays(today(), 7),
    rec: bill?.rec || 'none',
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async () => {
    const name = f.name.trim();
    const amount = toNumber(f.amount);
    if (!name) return 'Give the bill a name.';
    if (!(amount > 0)) return 'Enter an amount greater than zero.';
    if (!isDate(f.due)) return 'Choose a due date.';
    const payload = { name, amount, category: f.category, due: f.due, rec: f.rec };
    await dispatch(bill ? { type: 'bill/update', id: bill.id, payload } : { type: 'bill/add', payload });
    toast('Bill saved');
    return null;
  };

  return (
    <FormModal title={bill ? 'Edit bill' : 'Add bill'} onClose={onClose} onSubmit={submit}>
      <div className="formgrid">
        <Field label="Name" id="bill-name" className="full" required maxLength={60} placeholder="Electricity" value={f.name} onChange={set('name')} />
        <Field label="Amount" id="bill-amount" type="number" min="0.01" step="0.01" inputMode="decimal" required value={f.amount} onChange={set('amount')} />
        <SelectField label="Category" id="bill-category" value={f.category} onChange={set('category')} options={EXPENSE_CATEGORIES} />
        <Field label="Due date" id="bill-due" type="date" required value={f.due} onChange={set('due')} />
        <SelectField label="Repeats" id="bill-rec" value={f.rec} onChange={set('rec')} options={[['none', 'One-time'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['yearly', 'Yearly']]} />
      </div>
    </FormModal>
  );
}

function ConfirmDialog({ message, action, toastText, onClose }) {
  const { dispatch } = useFinance();
  const toast = useToast();
  return (
    <FormModal
      title="Please confirm"
      submitLabel="Delete"
      danger
      onClose={onClose}
      onSubmit={async () => {
        await dispatch(action);
        if (toastText) toast(toastText);
        return null;
      }}
    >
      <p>{message}</p>
    </FormModal>
  );
}

function ExportDialog({ title, csv, onClose }) {
  const toast = useToast();
  const ref = useRef(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv);
      toast('Copied to clipboard');
    } catch {
      ref.current?.focus();
      ref.current?.select();
      toast('Press Ctrl+C or ⌘C to copy');
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Modal title={title} wide onClose={onClose}>
      <textarea ref={ref} readOnly value={csv} aria-label="CSV data" />
      <div className="mfoot">
        <button className="btn" onClick={onClose}>
          Close
        </button>
        <button className="btn" onClick={copy}>
          Copy CSV
        </button>
        <button className="btn primary" onClick={download}>
          Download .csv
        </button>
      </div>
    </Modal>
  );
}

/* ---------- provider ---------- */

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const close = useCallback(() => setDialog(null), []);

  const api = useMemo(
    () => ({
      openTx: (opts = {}) => setDialog({ kind: 'tx', ...opts }),
      openBudget: () => setDialog({ kind: 'budget' }),
      openGoal: (opts = {}) => setDialog({ kind: 'goal', ...opts }),
      openFund: (opts) => setDialog({ kind: 'fund', ...opts }),
      openBill: (opts = {}) => setDialog({ kind: 'bill', ...opts }),
      openExport: (opts) => setDialog({ kind: 'export', ...opts }),
      confirm: (opts) => setDialog({ kind: 'confirm', ...opts }),
    }),
    [],
  );

  return (
    <DialogContext.Provider value={api}>
      {children}
      {dialog?.kind === 'tx' && <TxDialog type={dialog.type} tx={dialog.tx} onClose={close} />}
      {dialog?.kind === 'budget' && <BudgetDialog onClose={close} />}
      {dialog?.kind === 'goal' && <GoalDialog goal={dialog.goal} onClose={close} />}
      {dialog?.kind === 'fund' && <FundDialog goal={dialog.goal} onClose={close} />}
      {dialog?.kind === 'bill' && <BillDialog bill={dialog.bill} onClose={close} />}
      {dialog?.kind === 'export' && <ExportDialog title={dialog.title} csv={dialog.csv} onClose={close} />}
      {dialog?.kind === 'confirm' && <ConfirmDialog message={dialog.message} action={dialog.action} toastText={dialog.toast} onClose={close} />}
    </DialogContext.Provider>
  );
}
