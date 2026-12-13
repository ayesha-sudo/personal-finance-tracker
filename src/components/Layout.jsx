import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../context/ThemeContext';
import { NAV_ITEMS } from '../utils/constants';
import { overdueCount } from '../utils/calc';
import { Logo } from './ui';

export default function Layout() {
  const { user, logout } = useAuth();
  const { data } = useFinance();
  const { theme, toggle } = useTheme();
  const overdue = overdueCount(data.bills);

  return (
    <div className="shell">
      <aside className="side">
        <div className="brandrow">
          <div className="brand" style={{ color: 'var(--accent)' }}>
            <Logo />
            <span style={{ color: 'var(--ink)' }}>
              Finance
              <br />
              Tracker
            </span>
          </div>
          <button className="btn sm" onClick={toggle} aria-label="Switch colour theme">
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>

        <nav className="nav" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              {item.label}
              {item.to === '/bills' && overdue > 0 && (
                <span className="badge" aria-label={`${overdue} overdue`}>
                  {overdue}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="me">
          <div>
            <b>{user.name}</b>
            <div className="muted sm" style={{ overflowWrap: 'anywhere' }}>
              {user.email}
            </div>
          </div>
          <button className="btn sm" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="main" id="main">
        <Outlet />
      </main>
    </div>
  );
}
