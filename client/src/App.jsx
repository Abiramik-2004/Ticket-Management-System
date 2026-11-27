import { useEffect, useState } from 'react';
import { api, session } from './api.js';
import Auth from './Auth.jsx';
import Bell from './Bell.jsx';
import Stats from './Stats.jsx';
import TicketBoard from './TicketBoard.jsx';
import TicketForm from './TicketForm.jsx';
import TicketView from './TicketView.jsx';
import { initials } from './ui.js';

export default function App() {
  const [me, setMe] = useState(null);
  const [booting, setBooting] = useState(Boolean(session.get()));
  const [tab, setTab] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    if (!session.get()) return;
    api('/auth/me').then((r) => setMe(r.user)).catch(() => session.clear()).finally(() => setBooting(false));
  }, []);

  if (booting) return <p className="center muted">Loading…</p>;
  if (!me) return <Auth onDone={setMe} />;

  const admin = me.role === 'admin';
  const tabs = admin
    ? [['all', 'All tickets'], ['stats', 'Dashboard']]
    : [['mine', 'My tickets'], ['new', 'New ticket']];
  const titles = { all: 'All tickets', stats: 'Dashboard', mine: 'My tickets', new: 'New ticket' };
  const current = tab ?? tabs[0][0];
  const go = (t) => { setTab(t); setOpenId(null); };
  const logout = () => { session.clear(); setMe(null); setTab(null); setOpenId(null); };

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><span className="mark" />AK Helpdesk</div>
        <nav className="nav">
          {tabs.map(([key, name]) => (
            <button key={key} className={`nav-link ${current === key && !openId ? 'active' : ''}`} onClick={() => go(key)}>{name}</button>
          ))}
        </nav>
        <div className="side-foot">
          <Bell onOpenTicket={setOpenId} />
          <div className="who">
            <i className="avatar">{initials(me.name)}</i>
            <div><b>{me.name}</b><span>{admin ? 'Support admin' : 'Customer'}</span></div>
          </div>
          <button className="side-btn" onClick={logout}>Log out</button>
        </div>
      </aside>

      <main className="content">
        {!openId && <h1 className="page-title">{titles[current]}</h1>}
        {openId ? <TicketView id={openId} me={me} onBack={() => setOpenId(null)} />
          : current === 'new' ? <TicketForm onSaved={(t) => { setTab('mine'); setOpenId(t.id); }} />
          : current === 'stats' ? <Stats />
          : <TicketBoard key={current} admin={admin} onOpen={setOpenId} onCreate={() => go('new')} />}
      </main>
    </div>
  );
}
