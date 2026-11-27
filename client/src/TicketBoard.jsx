import { useEffect, useState } from 'react';
import { api, qs } from './api.js';
import { PRIORITIES, STATUSES } from './TicketForm.jsx';
import StatusTrack from './StatusTrack.jsx';
import { STATUS_NAMES, initials, shortDate } from './ui.js';

export default function TicketBoard({ admin, onOpen, onCreate }) {
  const [f, setF] = useState({ status: '', priority: '', search: '', sort: 'newest', page: 1 });
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const filtering = Boolean(f.status || f.priority || f.search);

  useEffect(() => {
    const t = setTimeout(() => {
      api(`${admin ? '/admin/tickets' : '/tickets'}${qs({ ...f, limit: 8 })}`).then(setData).catch((e) => setErr(e.message));
    }, 250); // debounce the search box
    return () => clearTimeout(t);
  }, [f, admin]);

  const change = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });

  return (
    <section className="stack">
      <div className="toolbar">
        <input className="grow" placeholder="Search by title or description" value={f.search} onChange={change('search')} />
        <select value={f.status} onChange={change('status')} aria-label="Status"><option value="">Any status</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_NAMES[s]}</option>)}</select>
        <select value={f.priority} onChange={change('priority')} aria-label="Priority"><option value="">Any priority</option>{PRIORITIES.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={f.sort} onChange={change('sort')} aria-label="Sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="updated">Recently updated</option></select>
      </div>

      {err && <p className="error" role="alert">{err}</p>}

      {!data ? <p className="muted">Loading tickets…</p> : data.items.length === 0 ? (
        <div className="empty">
          <h3>{filtering ? 'Nothing matches those filters' : admin ? 'No tickets have been raised yet' : 'You have no tickets yet'}</h3>
          <p className="muted">{filtering ? 'Try a different search or clear a filter.' : admin ? 'New tickets will appear here as users submit them.' : 'When something goes wrong, raise a ticket and we will take it from there.'}</p>
          {!filtering && !admin && <button onClick={onCreate}>Create a ticket</button>}
        </div>
      ) : (
        <ul className="tickets">
          {data.items.map((t) => (
            <li key={t.id}>
              <div className={`ticket pr-${t.priority}`} role="button" tabIndex={0} onClick={() => onOpen(t.id)} onKeyDown={(e) => e.key === 'Enter' && onOpen(t.id)}>
                <div className="t-body">
                  <div className="t-title">{t.title}</div>
                  <div className="t-meta">
                    <span className="chip">{t.category}</span>
                    <span className="chip prio">{t.priority} priority</span>
                    {admin && <span className="who-chip"><i className="avatar">{initials(t.author?.name)}</i>{t.author?.name}</span>}
                    <span className="muted small">{shortDate(t.createdAt)}</span>
                  </div>
                </div>
                <div className="t-status">
                  <StatusTrack status={t.status} />
                  <span className={`st st-${t.status}`}>{STATUS_NAMES[t.status]}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && data.pages > 1 && (
        <div className="row pager">
          <button className="ghost" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button>
          <span className="muted small">Page {data.page} of {data.pages}</span>
          <button className="ghost" disabled={f.page >= data.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button>
        </div>
      )}
    </section>
  );
}
