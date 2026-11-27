import { useState } from 'react';
import { api, session } from './api.js';
import StatusTrack from './StatusTrack.jsx';

export default function Auth({ onDone }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const login = mode === 'login';

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const body = login ? { email: form.email, password: form.password } : form;
      const { token, user } = await api(`/auth/${mode}`, { method: 'POST', body });
      session.set(token);
      onDone(user);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand"><span className="mark" />Helpdesk</div>
        <div>
          <h1>Tell us what's broken. We'll keep you posted.</h1>
          <p>Raise a ticket, follow it from open to resolved, and talk to support in one place.</p>
          <div className="hero-demo"><StatusTrack status="in_progress" labels /></div>
        </div>
        <p className="small hero-foot">Support replies show up in your notifications.</p>
      </section>

      <form className="auth-form" onSubmit={submit}>
        <h2>{login ? 'Welcome back' : 'Create your account'}</h2>
        <p className="muted">{login ? 'Sign in to see your tickets.' : 'It takes less than a minute.'}</p>
        {!login && <label className="field"><span>Name</span><input value={form.name} onChange={set('name')} required /></label>}
        <label className="field"><span>Email</span><input type="email" value={form.email} onChange={set('email')} required /></label>
        <label className="field"><span>Password</span><input type="password" placeholder="At least 8 characters" value={form.password} onChange={set('password')} required /></label>
        {err && <p className="error" role="alert">{err}</p>}
        <button disabled={busy}>{busy ? 'Please wait…' : login ? 'Sign in' : 'Create account'}</button>
        <button type="button" className="text" onClick={() => { setMode(login ? 'register' : 'login'); setErr(''); }}>
          {login ? 'New here? Create an account' : 'Already registered? Sign in'}
        </button>
      </form>
    </div>
  );
}
