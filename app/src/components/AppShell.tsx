import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router';
import { LayoutGrid, PanelLeftClose, PanelLeftOpen, RotateCcw, Search } from 'lucide-react';
import { useStore, useCurrentUser } from '../store/store';
import { ROLE_LABEL } from '../domain/permissions';
import { COUNTRY_PACKS } from '../domain/countryPacks';
import type { CountryCode } from '../domain/types';
import { NAV, visibleFor } from './nav';
import { CommandPalette } from './CommandPalette';
import { Modal } from './ui';

export function SyntheticBanner() {
  return (
    <div className="synthetic-banner" role="note">
      <span>SYNTHETIC PROTOTYPE · NOT FOR CLINICAL USE</span>
      <span style={{ fontWeight: 400 }}>Fictional patients only · simulated integrations, signatures and AI · no real national connectivity</span>
    </div>
  );
}

export function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#0f6e66" />
      <path d="M6 12h4l2-4 2 8 2-4h2" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TopBar({ onSearch, onReset }: { onSearch: () => void; onReset: () => void }) {
  const s = useStore();
  const user = useCurrentUser();
  const sitesInCountry = s.sites.filter((x) => x.country === s.country);
  const myOpenTasks = s.tasks.filter((t) => t.ownerId === user.id && t.status !== 'completed').length;
  const staff = s.users.filter((u) => u.role !== 'patient');
  return (
    <header className="topbar">
      <Link to="/dashboard" className="brand"><Logo /> Cardioveya</Link>
      <Link to="/launcher" className="btn btn-sm" aria-label="App launcher"><LayoutGrid size={16} /></Link>
      <button className="search-trigger" onClick={onSearch} aria-label="Search patients and screens (Ctrl K)">
        <Search size={15} aria-hidden /> <span>Search patients, {COUNTRY_PACKS[s.country].primaryIdentifier.label} or screens</span>
        <span className="spacer" /><span className="kbd">Ctrl K</span>
      </button>
      <label className="sr-only" htmlFor="country">Country pack</label>
      <select id="country" className="select" value={s.country} onChange={(e) => s.setCountry(e.target.value as CountryCode)}>
        {Object.values(COUNTRY_PACKS).map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
      </select>
      <label className="sr-only" htmlFor="site">Site</label>
      <select id="site" className="select" value={s.siteId} onChange={(e) => s.setSite(e.target.value)}>
        {sitesInCountry.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.department}</option>)}
      </select>
      <Link to="/worklists" className="btn btn-sm">Tasks <span className="count">{myOpenTasks}</span></Link>
      <label className="sr-only" htmlFor="role">Demo role</label>
      <select id="role" className="select select-demo" value={s.userId} onChange={(e) => s.switchUser(e.target.value)} title="Demo role switching; not real authentication">
        {staff.map((u) => <option key={u.id} value={u.id}>Demo role: {ROLE_LABEL[u.role]}</option>)}
      </select>
      <button className="btn btn-sm btn-ghost" onClick={onReset} title="Reset demo data"><RotateCcw size={15} /><span className="sr-only">Reset demo data</span></button>
    </header>
  );
}

function NavRail({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const user = useCurrentUser();
  return (
    <nav className="nav" aria-label="Global" data-collapsed={collapsed}>
      <button className="btn btn-ghost btn-sm" onClick={onToggle} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} style={{ alignSelf: collapsed ? 'center' : 'flex-end' }}>
        {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
      </button>
      {NAV.map((g) => {
        const items = g.items.filter((i) => visibleFor(user.role, i));
        if (!items.length) return null;
        return (
          <div key={g.label} role="group" aria-label={g.label}>
            <div className="nav-group">{g.label}</div>
            {items.map((i) => (
              <NavLink key={i.to} to={i.to} title={i.label}>
                <i.icon size={16} aria-hidden />
                <span className="nav-label">{i.label}</span>
                {i.gate && <span className="nav-label chip chip-neutral xs" style={{ marginLeft: 'auto' }}>G{i.gate}</span>}
              </NavLink>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell() {
  const [palette, setPalette] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const density = useStore((s) => s.density);
  const country = useStore((s) => s.country);
  const resetDemo = useStore((s) => s.resetDemo);

  useEffect(() => {
    document.documentElement.lang = COUNTRY_PACKS[country].locale;
  }, [country]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName);
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="app" data-density={density}>
      <a href="#main" className="sr-only">Skip to main content</a>
      <SyntheticBanner />
      <TopBar onSearch={() => setPalette(true)} onReset={() => setConfirmReset(true)} />
      <div className="body">
        <NavRail collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        <main className="main" id="main">
          <Outlet />
        </main>
      </div>
      {palette && <CommandPalette onClose={() => setPalette(false)} />}
      {confirmReset && (
        <Modal
          title="Reset demo data?"
          onClose={() => setConfirmReset(false)}
          footer={<>
            <button className="btn" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => { resetDemo(); setConfirmReset(false); }}>Reset demo data</button>
          </>}
        >
          <p style={{ margin: 0 }}>All changes made in this browser (tasks, notes, signatures, audit) are discarded and the synthetic seed is reloaded. This only affects this browser.</p>
        </Modal>
      )}
    </div>
  );
}
