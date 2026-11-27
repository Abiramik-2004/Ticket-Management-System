import { useState } from 'react';
import { api } from './api.js';

export const CATEGORIES = ['bug', 'billing', 'account', 'feature', 'other'];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

export default function TicketForm({ initial, onSaved, onCancel }) {
  const [form, setForm] = useState(
    initial ? { title: initial.title, description: initial.description, category: initial.category, priority: initial.priority }
            : { title: '', description: '', category: 'other', priority: 'medium' }
  );
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      const res = initial
        ? await api(`/tickets/${initial.id}`, { method: 'PATCH', body: form })
        : await api('/tickets', { method: 'POST', body: form });
      onSaved(res.ticket);
    } catch (e2) {
      setErr(e2.message);
    }
  }

  return (
    <form className="panel stack form-narrow" onSubmit={submit}>
      <h2>{initial ? 'Edit your ticket' : 'What do you need help with?'}</h2>
      <label className="field"><span>Summary</span><input placeholder="e.g. I can't reset my password" value={form.title} onChange={set('title')} required /></label>
      <label className="field"><span>Details</span><textarea rows="6" placeholder="What happened, and what did you expect?" value={form.description} onChange={set('description')} required /></label>
      <div className="row">
        <label className="field grow"><span>Category</span><select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field grow"><span>How urgent is it?</span><select value={form.priority} onChange={set('priority')}>{PRIORITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      {err && <p className="error" role="alert">{err}</p>}
      <div className="row">
        <button>{initial ? 'Save changes' : 'Submit ticket'}</button>
        {onCancel && <button type="button" className="text" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
