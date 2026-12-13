import { Navigate, Route, Routes } from 'react-router-dom';
import { DialogProvider } from './components/Dialogs';
import Layout from './components/Layout';
import { useAuth } from './context/AuthContext';
import { FinanceProvider } from './context/FinanceContext';
import AuthPage from './pages/AuthPage';
import Bills from './pages/Bills';
import Budgets from './pages/Budgets';
import Dashboard from './pages/Dashboard';
import Goals from './pages/Goals';
import History from './pages/History';
import Insights from './pages/Insights';
import Profile from './pages/Profile';
import Reports from './pages/Reports';
import TypePage from './pages/TypePage';
import Forecast from './pages/Forecast';

export default function App() {
  const { user, status, retry } = useAuth();
  if (status === 'loading') return <div className="splash" role="status">Loading…</div>;
  if (status === 'offline')
    return (
      <div className="splash">
        <p>Cannot reach the server. Make sure the backend is running (npm run server), then try again.</p>
        <button className="btn primary" onClick={retry}>
          Try again
        </button>
      </div>
    );
  if (!user) return <AuthPage />;

  // key={user.id} remounts the provider so each account loads its own records from the API
  return (
    <FinanceProvider key={user.id}>
      <DialogProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="income" element={<TypePage type="income" />} />
            <Route path="expenses" element={<TypePage type="expense" />} />
            <Route path="transactions" element={<History />} />
            <Route path="budgets" element={<Budgets />} />
            <Route path="goals" element={<Goals />} />
            <Route path="bills" element={<Bills />} />
            <Route path="reports" element={<Reports />} />
            <Route path="insights" element={<Insights />} />
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="forecast" element={<Forecast />} />
          </Route>
        </Routes>
      </DialogProvider>
    </FinanceProvider>
  );
}
