import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { api } from '../api';

const FinanceContext = createContext(null);

const replace = (list, item) => list.map((x) => (x.id === item.id ? item : x));
const remove = (list, id) => list.filter((x) => x.id !== id);

/** Local copy of what the server returned. Every change is sent to the API first, then applied here. */
function reducer(state, action) {
  switch (action.type) {
    case 'load':
      return action.data;
    case 'tx/add':
      return { ...state, tx: [...state.tx, action.item] };
    case 'tx/replace':
      return { ...state, tx: replace(state.tx, action.item) };
    case 'tx/delete':
      return { ...state, tx: remove(state.tx, action.id) };
    case 'budget/set':
      return { ...state, budget: action.budget };
    case 'goal/add':
      return { ...state, goals: [...state.goals, action.item] };
    case 'goal/replace':
      return { ...state, goals: replace(state.goals, action.item) };
    case 'goal/delete':
      return { ...state, goals: remove(state.goals, action.id) };
    case 'bill/add':
      return { ...state, bills: [...state.bills, action.item] };
    case 'bill/replace':
      return { ...state, bills: replace(state.bills, action.item) };
    case 'bill/delete':
      return { ...state, bills: remove(state.bills, action.id) };
    case 'bill/paid':
      return { ...state, bills: replace(state.bills, action.bill), tx: [...state.tx, action.transaction] };
    default:
      return state;
  }
}

/** Calls the API for one action and returns the matching reducer action(s). */
async function perform(action) {
  const { type, id, payload } = action;
  switch (type) {
    case 'tx/add':
      return { type, item: await api.post('/transactions', payload) };
    case 'tx/update':
      return { type: 'tx/replace', item: await api.put(`/transactions/${id}`, payload) };
    case 'tx/delete':
      await api.del(`/transactions/${id}`);
      return { type, id };

    case 'budget/set':
      return { type, budget: await api.put('/budget', payload) };

    case 'goal/add':
      return { type, item: await api.post('/goals', payload) };
    case 'goal/update':
      return { type: 'goal/replace', item: await api.put(`/goals/${id}`, payload) };
    case 'goal/fund':
      return { type: 'goal/replace', item: await api.post(`/goals/${id}/fund`, { amount: action.amount }) };
    case 'goal/delete':
      await api.del(`/goals/${id}`);
      return { type, id };

    case 'bill/add':
      return { type, item: await api.post('/bills', payload) };
    case 'bill/update':
      return { type: 'bill/replace', item: await api.put(`/bills/${id}`, payload) };
    case 'bill/delete':
      await api.del(`/bills/${id}`);
      return { type, id };
    case 'bill/pay': {
      const { bill, transaction } = await api.post(`/bills/${id}/pay`, { date: action.date });
      return { type: 'bill/paid', bill, transaction };
    }
    default:
      throw new Error(`Unknown action: ${type}`);
  }
}

const EMPTY = { tx: [], budget: { monthly: 0, cats: {} }, goals: [], bills: [] };

/** Loads one signed-in user's records from the API. Mount with key={user.id} so it resets per user. */
export function FinanceProvider({ children }) {
  const [state, rawDispatch] = useReducer(reducer, EMPTY);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      rawDispatch({ type: 'load', data: await api.get('/data') });
      setStatus('ready');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Async. Rejects with an Error (shown in the dialog) if the server refuses the change. */
  const dispatch = useCallback(async (action) => {
    const result = await perform(action);
    rawDispatch(result);
    return result;
  }, []);

  const value = useMemo(() => ({ data: state, dispatch }), [state, dispatch]);

  if (status === 'loading')
    return (
      <div className="splash" role="status">
        Loading your data…
      </div>
    );
  if (status === 'error')
    return (
      <div className="splash">
        <p>{error}</p>
        <button className="btn primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export const useFinance = () => useContext(FinanceContext);
