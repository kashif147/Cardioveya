import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import { can, denialReason, ROLE_LABEL } from '../domain/permissions';
import { COUNTRY_PACKS } from '../domain/countryPacks';
import { ageYears, fmtDate, fmtDateTime } from '../domain/format';
import type { RoleId } from '../domain/types';
import { DataTable, DeniedState, EmptyState, StatusChip } from '../components/ui';
import { NAV, visibleFor } from '../components/nav';
import { UserName } from '../components/PathwayLanes';

/* ---------- S01 Role dashboard: actionable queues only ---------- */
export function Dashboard() {
  const user = useCurrentUser();
  const tasks = useStore((s) => s.tasks);
  const referrals = useStore((s) => s.referrals);
  const feeds = useStore((s) => s.feeds);
  const mine = tasks.filter((t) => t.ownerId === user.id && t.status !== 'completed');
  const overdue = mine.filter((t) => new Date(t.due).getTime() < Date.now() - 864e5 / 2);
  const teamOverdue = tasks.filter((t) => t.status !== 'completed' && new Date(t.due).getTime() < Date.now());
  const toTriage = referrals.filter((r) => r.state === 'received' || r.state === 'triage');
  const stale = feeds.filter((f) => (Date.now() - new Date(f.lastReceived).getTime()) / 36e5 > f.staleAfterHours);

  const queues: { label: string; count: number; to: string; note: string; roles?: RoleId[] }[] = [
    { label: 'My open tasks', count: mine.length, to: '/worklists?scope=mine&status=open', note: 'Assigned to you, not completed' },
    { label: 'My overdue tasks', count: overdue.length, to: '/worklists?scope=mine&status=open', note: 'Past due date' },
    { label: 'Team overdue tasks', count: teamOverdue.length, to: '/worklists?scope=all&status=open', note: 'All owners', roles: ['consultant', 'service-manager', 'hf-nurse', 'nurse-practitioner'] },
    { label: 'Referrals to triage', count: toTriage.length, to: '/referrals', note: 'Received or in triage (Gate 5 screen)', roles: ['consultant', 'registrar', 'admin'] },
    { label: 'Stale monitoring feeds', count: stale.length, to: '/monitoring', note: 'No data within the configured window (Gate 5 screen)', roles: ['consultant', 'hf-nurse', 'nurse-practitioner', 'physiologist'] },
  ];
  const visible = queues.filter((q) => !q.roles || q.roles.includes(user.role));

  return (
    <div className="page">
      <div className="page-title"><h1>Good day, {user.name.split(' ').slice(0, 2).join(' ')}</h1><span className="small muted">{ROLE_LABEL[user.role]} · demo role</span></div>
      <div className="launcher-grid">
        {visible.map((q) => (
          <Link key={q.label} to={q.to} className="launcher-tile" aria-label={`${q.label}: ${q.count}`}>
            <span className="small muted">{q.label}</span>
            <span style={{ fontSize: 24, fontWeight: 700, color: q.count && q.label.includes('verdue') ? 'var(--danger-text)' : 'var(--text)' }}>{q.count}</span>
            <span className="xs muted">{q.note}</span>
          </Link>
        ))}
      </div>
      <section className="panel">
        <div className="panel-head"><h2>Next tasks</h2><Link to="/worklists" className="small">Open worklists</Link></div>
        {mine.length ? (
          <DataTable caption="Next tasks" rows={[...mine].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6)} rowKey={(t) => t.id} columns={[
            { key: 'p', header: 'Patient', render: (t) => <PatientLink id={t.patientId} /> },
            { key: 't', header: 'Task', render: (t) => t.title },
            { key: 'd', header: 'Due', render: (t) => fmtDate(t.due) },
            { key: 's', header: 'Status', render: (t) => <StatusChip status={t.status} /> },
          ]} />
        ) : <EmptyState title="No open tasks assigned to you">Switch demo role (top bar) to see another persona's queue.</EmptyState>}
      </section>
    </div>
  );
}

function PatientLink({ id }: { id: string }) {
  const p = useStore((s) => s.patients.find((x) => x.id === id));
  if (!p) return <>Unknown patient</>;
  return <Link to={`/patients/${p.id}/overview`}>{p.familyName.toUpperCase()}, {p.givenName} <span className="xs muted">{p.demoId}</span></Link>;
}

/* ---------- S03 Patients ---------- */
export function Patients() {
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const siteF = params.get('site') ?? '';
  const patients = useStore((s) => s.patients);
  const sites = useStore((s) => s.sites);
  const conditions = useStore((s) => s.conditions);
  const country = useStore((s) => s.country);
  const ns = COUNTRY_PACKS[country].primaryIdentifier;
  const rows = useMemo(() => patients.filter((p) => (!siteF || p.siteId === siteF) && (!q || `${p.givenName} ${p.familyName} ${p.demoId} ${p.identifiers.map((i) => i.value).join(' ')}`.toLowerCase().includes(q.toLowerCase()))), [patients, q, siteF]);
  // Potential duplicate warning: same family name + DOB (REF-02: never merges silently).
  const dupes = patients.filter((a, i) => patients.some((b, j) => j !== i && a.familyName === b.familyName && a.dob === b.dob));
  if (!can(user.role, 'record.view')) return <div className="page"><DeniedState reason={denialReason(user.role, 'record.view')!} /></div>;
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };
  return (
    <div className="page">
      <div className="page-title"><h1>Patients</h1><span className="small muted">Synthetic DEMO records only</span></div>
      <div className="row wrap">
        <label className="sr-only" htmlFor="pq">Search</label>
        <input id="pq" className="input" style={{ minWidth: 280 }} placeholder={`Name, DEMO id or ${ns.label}`} value={q} onChange={(e) => set('q', e.target.value)} />
        <label className="sr-only" htmlFor="ps">Site</label>
        <select id="ps" className="select" value={siteF} onChange={(e) => set('site', e.target.value)}>
          <option value="">All sites</option>
          {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className="btn" disabled title="Creating a synthetic patient arrives with the referral workflow in Gate 5">New synthetic patient</button>
      </div>
      {dupes.length > 0 && <div className="callout-warn">Potential duplicate records found. They are listed for review and are never merged automatically.</div>}
      <section className="panel">
        <DataTable caption="Patients" rows={rows} rowKey={(p) => p.id} empty={<EmptyState title="No patients match">Check spelling or clear the site filter.</EmptyState>} columns={[
          { key: 'n', header: 'Name', render: (p) => <PatientLink id={p.id} />, sortValue: (p) => p.familyName },
          { key: 'id', header: ns.label, render: (p) => <span className="mono">{p.identifiers.find((i) => i.namespace === ns.namespace)?.value ?? 'Not recorded'}</span> },
          { key: 'dob', header: 'DOB · age', render: (p) => `${fmtDate(p.dob)} · ${ageYears(p.dob)} y`, sortValue: (p) => p.dob },
          { key: 'c', header: 'Active conditions', render: (p) => conditions.filter((c) => c.patientId === p.id && c.status === 'active').map((c) => c.label).join(' · ') },
          { key: 's', header: 'Site', render: (p) => sites.find((s) => s.id === p.siteId)?.name, sortValue: (p) => p.siteId },
        ]} />
      </section>
    </div>
  );
}

/* ---------- S27 Launcher ---------- */
export function Launcher() {
  const user = useCurrentUser();
  const recent = useStore((s) => s.recentPatientIds);
  return (
    <div className="page">
      <h1>App launcher</h1>
      {recent.length > 0 && can(user.role, 'record.view') && (
        <section className="panel"><h2>Recent patients</h2><div className="row wrap" style={{ marginTop: 8 }}>{recent.map((id) => <PatientLink key={id} id={id} />)}</div></section>
      )}
      {NAV.map((g) => {
        const items = g.items.filter((i) => visibleFor(user.role, i));
        if (!items.length) return null;
        return (
          <section key={g.label} className="stack">
            <h2>{g.label}</h2>
            <div className="launcher-grid">
              {items.map((i) => (
                <Link key={i.to} to={i.to} className="launcher-tile">
                  <span className="row"><i.icon size={18} aria-hidden /><b>{i.label}</b></span>
                  <span className="xs muted">{i.gate ? `Planned in Gate ${i.gate}` : 'Available'}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ---------- S19 Audit (global) and patient audit ---------- */
export function AuditLog({ patientScoped }: { patientScoped?: boolean }) {
  const { id } = useParams();
  const user = useCurrentUser();
  const audit = useStore(useShallow((s) => (patientScoped ? s.audit.filter((a) => a.patientId === id) : s.audit)));
  const patients = useStore((s) => s.patients);
  const [outcome, setOutcome] = useState('');
  if (!patientScoped && !can(user.role, 'audit.view')) return <div className="page"><DeniedState reason={denialReason(user.role, 'audit.view')!} /></div>;
  const rows = audit.filter((a) => !outcome || a.outcome === outcome);
  return (
    <div className="page">
      <div className="page-title">
        {patientScoped ? <h2>Audit for this record</h2> : <h1>Audit log</h1>}
        <span className="small muted">Read-only · this browser's demo session</span>
        <label className="sr-only" htmlFor="ao">Outcome</label>
        <select id="ao" className="select" value={outcome} onChange={(e) => setOutcome(e.target.value)}><option value="">All outcomes</option><option value="success">Success</option><option value="denied">Denied</option></select>
      </div>
      <section className="panel">
        <DataTable caption="Audit events" rows={rows} rowKey={(a) => a.id} empty={<EmptyState title="No audit events yet">Actions you take (opening records, changing tasks, AI decisions, role switches) appear here.</EmptyState>} columns={[
          { key: 'at', header: 'Time', render: (a) => fmtDateTime(a.at), sortValue: (a) => a.at },
          { key: 'actor', header: 'Actor · role', render: (a) => <span className="small"><UserName id={a.actorId} /> · {ROLE_LABEL[a.role]}</span> },
          { key: 'act', header: 'Action', render: (a) => <span className="mono small">{a.action}</span>, sortValue: (a) => a.action },
          ...(patientScoped ? [] : [{ key: 'p', header: 'Patient', render: (a: (typeof rows)[number]) => (a.patientId ? patients.find((p) => p.id === a.patientId)?.demoId : '—') }]),
          { key: 'ch', header: 'Old → new', render: (a) => <span className="small">{a.oldValue ?? ''}{a.newValue ? ` → ${a.newValue}` : ''}</span> },
          { key: 'r', header: 'Reason', render: (a) => <span className="small">{a.reason ?? ''}</span> },
          { key: 'o', header: 'Outcome', render: (a) => <StatusChip status={a.outcome === 'denied' ? 'overdue' : 'completed'} label={a.outcome} /> },
          { key: 'c', header: 'Correlation', render: (a) => <span className="mono xs">{a.correlationId}</span> },
        ]} />
      </section>
    </div>
  );
}

/* ---------- S26 Country and terminology ---------- */
export function CountrySettings() {
  const country = useStore((s) => s.country);
  const setCountry = useStore((s) => s.setCountry);
  const packs = Object.values(COUNTRY_PACKS);
  const rows: [string, (p: (typeof packs)[number]) => string][] = [
    ['Primary patient identifier', (p) => p.primaryIdentifier.label],
    ['Provider identifiers', (p) => p.providerIdentifiers],
    ['SNOMED CT edition', (p) => p.snomedEdition],
    ['Medicines dictionary', (p) => p.medicinesDictionary],
    ['Reporting classification', (p) => p.classification],
    ['FHIR profile family', (p) => p.fhirProfiles],
    ['Registries', (p) => p.registries.map((r) => `${r.name} (${r.depth})`).join('; ')],
    ['AF stroke-risk tools', (p) => p.afRiskTools.join('; ')],
    ['Prevention risk tools', (p) => p.preventionRiskTools.join('; ')],
    ['Locale', (p) => `${p.locale} · dates DD MMM YYYY · time zone from site`],
  ];
  return (
    <div className="page">
      <div className="page-title"><h1>Country packs and terminology</h1><span className="chip chip-warn">Candidate requirements · not verified · no real national connectivity</span></div>
      <section className="panel table-wrap">
        <table className="dt">
          <caption className="sr-only">Country pack comparison</caption>
          <thead><tr><th scope="col">Element</th>{packs.map((p) => <th key={p.code} scope="col">{p.name}{p.code === country && ' (active)'}</th>)}</tr></thead>
          <tbody>
            {rows.map(([label, fn]) => <tr key={label}><th scope="row" style={{ textTransform: 'none', fontSize: 'var(--fs-md)' }}>{label}</th>{packs.map((p) => <td key={p.code} style={p.code === country ? { background: 'var(--accent-weak)' } : undefined}>{fn(p)}</td>)}</tr>)}
            <tr><th scope="row" /> {packs.map((p) => <td key={p.code}>{p.code === country ? <StatusChip status="active" /> : <button className="btn btn-sm" onClick={() => setCountry(p.code)}>Switch to {p.code}</button>}</td>)}</tr>
          </tbody>
        </table>
      </section>
      <p className="small muted">Switching country changes labels, identifiers shown, value sets and registry lists. It does not change stored clinical data. Editing packs is part of the Terminology Manager studio (Gate 6).</p>
    </div>
  );
}

/* ---------- About / documentation ---------- */
export function About() {
  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <h1>About this prototype</h1>
      <p>Cardioveya is an independent, synthetic prototype of a cardiovascular treatment and care management platform. It is not a medical device, is not for clinical use, and makes no claim of regulatory compliance.</p>
      <ul>
        <li>All patients, users, organisations and identifiers are fictional (DEMO-001 to DEMO-007).</li>
        <li>Signatures, integrations and AI outputs are simulated; there are no network calls to clinical systems or AI services.</li>
        <li>Medication doses in demo data are synthetic display values, not a dosing reference. No clinical thresholds, scores or rules are calculated.</li>
        <li>SNOMED CT codes marked DEMO are demonstration concepts and must be verified against the current national edition.</li>
      </ul>
      <p>Design documents (traceability, workflows, information architecture, data model, design system, safety register) are kept alongside the source in the project folder.</p>
    </div>
  );
}
