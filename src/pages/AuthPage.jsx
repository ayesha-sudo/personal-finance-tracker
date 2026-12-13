import { useState } from 'react';
import { Field, SelectField } from '../components/Dialogs';
import { Logo } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { CURRENCIES } from '../utils/constants';

export default function AuthPage() {
  const { login, register, loginDemo } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', currency: 'PKR' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await (registering ? register(form) : login(form));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const startDemo = async () => {
    setBusy(true);
    try {
      await loginDemo();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode(registering ? 'login' : 'register');
    setError('');
  };

  return (
    <div className="auth">
      <div className="auth-l">
        <div className="brand">
          <Logo />
          Personal Finance Tracker
        </div>
        <div>
          <h1>Know where it went.</h1>
          <p style={{ marginTop: 14, maxWidth: '38ch', opacity: 0.9 }}>
            Record income and spending, hold yourself to a budget, and keep an eye on the goals you are saving for.
          </p>
        </div>
        <div className="facts">
          <div><span>Budget alerts</span><span>at 80% of a limit</span></div>
          <div><span>Reports</span><span>monthly and yearly</span></div>
          <div><span>Bills</span><span>weekly to yearly</span></div>
        </div>
      </div>

      <div className="auth-r">
        <div>
          <h2 style={{ fontSize: '1.5rem' }}>{registering ? 'Create your account' : 'Sign in'}</h2>
          <p className="muted" style={{ marginTop: 4 }}>{registering ? 'It takes under a minute.' : 'Welcome back.'}</p>
        </div>

        <form onSubmit={submit}>
          {registering && <Field label="Full name" id="a-name" required autoComplete="name" value={form.name} onChange={set('name')} />}
          <Field label="Email" id="a-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
          <Field label="Password" id="a-pass" type="password" required minLength={6} autoComplete={registering ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} />
          {registering && (
            <>
              <Field label="Confirm password" id="a-pass2" type="password" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
              <SelectField label="Currency" id="a-cur" value={form.currency} onChange={set('currency')} options={CURRENCIES} />
            </>
          )}
          <p className="err" role="alert">{error}</p>
          <button className="btn primary" type="submit" disabled={busy}>
            {registering ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="muted sm">
          {registering ? 'Already registered? ' : 'New here? '}
          <button className="link" onClick={switchMode}>
            {registering ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <div className="divider">or</div>
        <button className="btn" onClick={startDemo} disabled={busy}>
          Explore with example data
        </button>
        <p className="muted sm">Your account and records are saved in the database, so you can sign in from any device.</p>
      </div>
    </div>
  );
}
