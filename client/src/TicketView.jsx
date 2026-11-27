import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import TicketForm, { PRIORITIES, STATUSES } from './TicketForm.jsx';
import StatusTrack from './StatusTrack.jsx';
import { ACTIVITY_NAMES, STATUS_NAMES, fullDate, initials } from './ui.js';

export default function TicketView({ id, me, onBack }) {
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState('');
  const admin = me.role === 'admin';

  const load = useCallback(async () => {
    try {
      const [t, c, a] = await Promise.all([api(`/tickets/${id}`), api(`/tickets/${id}/comments`), api(`/tickets/${id}/activity`)]);
      setTicket(t.ticket); setComments(c.comments); setActivity(a.activity);
    } catch (e) { setErr(e.message); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function run(fn) {
    setErr('');
    try { await fn(); await load(); } catch (e) { setErr(e.message); }
  }

  const patch = (changes) => run(() => api(`/admin/tickets/${id}`, { method: 'PATCH', body: changes }));
  const send = (e) => { e.preventDefault(); run(async () => { await api(`/tickets/${id}/comments`, { method: 'POST', body: { body } }); setBody(''); }); };
  const del = () => confirm('Delete this ticket and all its comments? This cannot be undone.') && run(async () => { await api(`/tickets/${id}`, { method: 'DELETE' }); onBack(); });

  if (!ticket) return <section className="stack"><button className="text" onClick={onBack}>‹ Back to tickets</button><p className={err ? 'error' : 'muted'}>{err || 'Loading ticket…'}</p></section>;

  const canEdit = ticket.author?.id === me.id && ticket.status === 'open';
  if (editing) return <TicketForm initial={ticket} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />;

  return (
    <section className="stack">
      <button className="text back" onClick={onBack}>‹ Back to tickets</button>

      <article className={`panel stack pr-${ticket.priority}`}>
        <h1 className="detail-title">{ticket.title}</h1>
        <div className="t-meta">
          <span className="chip">{ticket.category}</span>
          <span className="chip prio">{ticket.priority} priority</span>
          <span className="who-chip"><i className="avatar">{initials(ticket.author?.name)}</i>{ticket.author?.name}</span>
          <span className="muted small">{fullDate(ticket.createdAt)}</span>
        </div>
        <StatusTrack status={ticket.status} labels />
        <p className="pre body">{ticket.description}</p>
        {err && <p className="error" role="alert">{err}</p>}
        {(canEdit || admin) && (
          <div className="row wrap">
            {canEdit && <button className="ghost" onClick={() => setEditing(true)}>Edit ticket</button>}
            <button className="danger" onClick={del}>Delete ticket</button>
          </div>
        )}
      </article>

      {admin && (
        <div className="panel manage">
          <h2>Manage this ticket</h2>
          <div className="row wrap">
            <label className="field"><span>Status</span><select value={ticket.status} onChange={(e) => patch({ status: e.target.value })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_NAMES[s]}</option>)}</select></label>
            <label className="field"><span>Priority</span><select value={ticket.priority} onChange={(e) => patch({ priority: e.target.value })}>{PRIORITIES.map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
        </div>
      )}

      <div className="panel stack">
        <h2>Conversation</h2>
        {comments.length === 0 && <p className="muted">No messages yet. Start the conversation below.</p>}
        <div className="thread">
          {comments.map((c) => {
            const staff = c.author?.role === 'admin';
            return (
              <div key={c.id} className={`msg ${staff ? 'staff' : ''}`}>
                <div className="msg-head"><i className="avatar">{initials(c.author?.name)}</i><b>{c.author?.name}</b>{staff && <span className="chip">Support</span>}<span className="muted small">{fullDate(c.createdAt)}</span></div>
                <div className="pre">{c.body}</div>
              </div>
            );
          })}
        </div>
        {ticket.status !== 'closed' ? (
          <form className="composer" onSubmit={send}>
            <textarea rows="2" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a reply" required />
            <button>Send</button>
          </form>
        ) : <p className="muted small">This ticket is closed, so new messages are turned off.</p>}
      </div>

      <details className="panel">
        <summary>History ({activity.length})</summary>
        <ol className="timeline">
          {activity.map((a) => (
            <li key={a.id}>
              <span><b>{a.actor?.name}</b> {ACTIVITY_NAMES[a.kind] || a.kind}{a.meta?.to ? ` to ${STATUS_NAMES[a.meta.to] || a.meta.to}` : ''}</span>
              <span className="muted small">{fullDate(a.createdAt)}</span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
