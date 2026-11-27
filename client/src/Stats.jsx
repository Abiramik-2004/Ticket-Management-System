import { useEffect, useState } from 'react';
import { api } from './api.js';
import { ACTIVITY_NAMES, STATUS_NAMES, fullDate } from './ui.js';

const Bars = ({ title, rows, names = {} }) => {
  const max = Math.max(1, ...Object.values(rows));
  return (
    <div className="panel stack">
      <h2>{title}</h2>
      {Object.entries(rows).map(([k, n]) => (
        <div key={k} className={`bar bar-${k}`}>
          <span>{names[k] || k}</span>
          <div><i style={{ width: `${(n / max) * 100}%` }} /></div>
          <b>{n}</b>
        </div>
      ))}
    </div>
  );
};

export default function Stats() {
  const [s, setS] = useState(null);
  const [feed, setFeed] = useState([]);
  useEffect(() => {
    api('/admin/stats').then(setS).catch(() => {});
    api('/admin/activity').then((r) => setFeed(r.activity)).catch(() => {});
  }, []);
  if (!s) return <p className="muted">Loading dashboard…</p>;

  const waiting = s.byStatus.open + s.byStatus.in_progress;
  return (
    <section className="stack">
      <p className="lead"><b>{waiting}</b> {waiting === 1 ? 'ticket needs' : 'tickets need'} attention out of {s.total} in total.</p>
      <div className="grid-2">
        <Bars title="By status" rows={s.byStatus} names={STATUS_NAMES} />
        <Bars title="By priority" rows={s.byPriority} />
      </div>
      <div className="panel stack">
        <h2>Latest activity</h2>
        {feed.length === 0 && <p className="muted">Nothing has happened yet.</p>}
        <ol className="timeline">
          {feed.slice(0, 12).map((a) => (
            <li key={a.id}>
              <span><b>{a.actor?.name}</b> {ACTIVITY_NAMES[a.kind] || a.kind} on “{a.meta?.title}”</span>
              <span className="muted small">{fullDate(a.createdAt)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
