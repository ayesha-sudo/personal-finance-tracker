import { useState } from 'react';
import { Field, SelectField } from '../components/Dialogs';
import { PageHead } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CURRENCIES } from '../utils/constants';

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, currency: user.currency, password: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(form);
      setError('');
      setForm((f) => ({ ...f, password: '' }));
      toast('Profile saved');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <PageHead title="Profile" subtitle="Your account details and preferences." />
      <div className="stack" style={{ maxWidth: 620 }}>
        <div className="card">
          <form className="stack" style={{ gap: 14 }} onSubmit={submit}>
            <div className="formgrid">
              <Field label="Full name" id="p-name" required value={form.name} onChange={set('name')} />
              <Field label="Email" id="p-email" value={user.email} disabled readOnly />
              <SelectField label="Currency" id="p-cur" value={form.currency} onChange={set('currency')} options={CURRENCIES} />
              <Field label="New password (optional)" id="p-pass" type="password" autoComplete="new-password" placeholder="At least 6 characters" value={form.password} onChange={set('password')} />
            </div>
            <p className="err" role="alert">
              {error}
            </p>
            <div className="actions">
              <button className="btn primary" type="submit">
                Save changes
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <h2>Session</h2>
          <p className="muted" style={{ marginBottom: 12 }}>
            Your data is stored in this browser only. Signing out does not delete it.
          </p>
          <button className="btn danger" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>
    </>
  );
}
