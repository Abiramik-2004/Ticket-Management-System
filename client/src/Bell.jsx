import { useEffect, useState } from 'react';
import { api } from './api.js';

export default function Bell({ onOpenTicket }) {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const refresh = () => api('/notifications').then(setData).catch(() => {});

  useEffect(() => { refresh(); const t = setInterval(refresh, 20000); return () => clearInterval(t); }, []);

  const click = async (n) => { await api(`/notifications/${n.id}/read`, { method: 'PATCH' }); setOpen(false); refresh(); onOpenTicket(n.ticket); };
  const readAll = async () => { await api('/notifications/read-all', { method: 'POST' }); refresh(); };

  return (
    <div className="bell">
      <button className="side-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        Notifications {data.unread > 0 && <b className="badge">{data.unread}</b>}
      </button>
      {open && (
        <div className="menu">
          <div className="row between"><strong>Notifications</strong><button className="text small" onClick={readAll}>Mark all as read</button></div>
          {data.items.length === 0 && <p className="muted small">You're all caught up.</p>}
          {data.items.map((n) => <div key={n.id} role="button" tabIndex={0} className={`note ${n.readAt ? '' : 'unread'}`} onClick={() => click(n)} onKeyDown={(e) => e.key === 'Enter' && click(n)}>{n.message}</div>)}
        </div>
      )}
    </div>
  );
}
