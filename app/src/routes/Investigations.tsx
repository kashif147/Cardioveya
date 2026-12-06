import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import type { Communication, DiagnosticOrder, DiagnosticReport } from '../domain/types';
import { can, denialReason } from '../domain/permissions';
import { fmtDate, fmtDateTime } from '../domain/format';
import { DataTable, DeniedState, Drawer, EmptyState, Modal, StatusChip, sourceLabel, unitLabel, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { TrendChart } from '../components/TrendChart';

/** Investigation catalogue from PRD §7 (D01–D14). P0 templates are fully modelled; others carry a scope label. */
export const INVESTIGATION_CATALOGUE: { code: string; label: string; p0: boolean }[] = [
  { code: 'D01', label: '12-lead ECG', p0: true },
  { code: 'D02', label: 'Transthoracic echo', p0: true },
  { code: 'D03', label: 'Holter / event monitor', p0: false },
  { code: 'D04', label: 'Exercise ECG / CPET', p0: false },
  { code: 'D05', label: 'Ambulatory BP', p0: false },
  { code: 'D06', label: 'Coronary CTA', p0: false },
  { code: 'D07', label: 'Cardiac MRI', p0: false },
  { code: 'D08', label: 'Nuclear perfusion', p0: false },
  { code: 'D09', label: 'Angiography / right heart cath', p0: false },
  { code: 'D10', label: 'Renal function and electrolytes', p0: true },
  { code: 'D11', label: 'Tilt / autonomic testing', p0: false },
  { code: 'D12', label: 'EP study', p0: false },
  { code: 'D13', label: 'Genetic test', p0: false },
  { code: 'D14', label: 'Device transmission review', p0: false },
];

/* ---------- S09 Investigations ---------- */
export function PatientInvestigations() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const toast = useToast();
  const orders = useStore(useShallow((s) => s.orders.filter((o) => o.patientId === id)));
  const reports = useStore(useShallow((s) => s.reports.filter((r) => r.patientId === id)));
  const obs = useStore(useShallow((s) => s.observations.filter((o) => o.patientId === id && o.code.startsWith('lab.'))));
  const plans = useStore(useShallow((s) => s.plans.filter((p) => p.patientId === id && p.status === 'active')));
  const { placeOrder, simulateResult } = useStore(useShallow((s) => ({ placeOrder: s.placeOrder, simulateResult: s.simulateResult })));
  const [ordering, setOrdering] = useState(false);
  const [openReport, setOpenReport] = useState<string | null>(null);
  const [demoMsg, setDemoMsg] = useState<string | null>(null);
  const canOrder = can(user.role, 'investigation.order');

  const latestFor = (o: DiagnosticOrder) => reports.filter((r) => r.orderId === o.id).sort((a, b) => b.version - a.version)[0];
  const sim = (orderId: string, kind: 'preliminary' | 'final' | 'amended', dup?: boolean) => {
    const r = simulateResult(orderId, kind, dup);
    setDemoMsg(r.ok ? (dup ? 'Duplicate message received and ignored (see audit log).' : `Simulated ${kind} result received.`) : r.reason);
  };
  const codes = [...new Set(obs.map((o) => o.code))];

  return (
    <div className="page">
      <div className="page-title"><h2>Investigations</h2><span className="spacer" />
        <button className="btn btn-primary" disabled={!canOrder} title={canOrder ? undefined : denialReason(user.role, 'investigation.order')!} onClick={() => setOrdering(true)}>Request investigation</button>
      </div>
      <section className="panel">
        <h3>Requests and results</h3>
        <DataTable caption="Investigation requests" rows={[...orders].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))} rowKey={(o) => o.id} empty={<EmptyState title="No investigations requested" />} columns={[
          { key: 't', header: 'Test', render: (o) => <span><b>{o.testLabel}</b> <span className="mono xs">{o.test}</span></span> },
          { key: 'r', header: 'Reason', render: (o) => <span className="small">{o.reason}</span> },
          { key: 'q', header: 'Requested', render: (o) => <span className="small">{fmtDate(o.requestedAt)} · <UserName id={o.requesterId} /></span>, sortValue: (o) => o.requestedAt },
          { key: 'a', header: 'Accession', render: (o) => <span className="mono xs">{o.accession}</span> },
          { key: 's', header: 'Result', render: (o) => { const r = latestFor(o); return r ? <button className="btn btn-sm" onClick={() => setOpenReport(r.id)}><StatusChip status={r.status} label={`${r.status} v${r.version}${r.acknowledgedBy ? ' · ack' : ''}`} /></button> : <StatusChip status={o.status} />; } },
          { key: 'd', header: 'Demo source message', render: (o) => (
            <span className="row demo-controls" style={{ gap: 4 }}>
              <button className="btn btn-sm" onClick={() => sim(o.id, 'preliminary')}>Prelim</button>
              <button className="btn btn-sm" onClick={() => sim(o.id, 'final')}>Final</button>
              <button className="btn btn-sm" onClick={() => sim(o.id, 'amended')}>Amend</button>
              <button className="btn btn-sm" onClick={() => sim(o.id, 'final', true)}>Duplicate</button>
            </span>
          ) },
        ]} />
        {demoMsg && <div className="callout small" role="status">{demoMsg}</div>}
        <p className="xs muted">Source messages are simulated (mock LIS, PACS and ECG). Real systems remain the source of truth.</p>
      </section>
      <section className="panel">
        <h3>Laboratory trends</h3>
        <div className="grid-2">{codes.map((c) => <TrendChart key={c} title={obs.find((o) => o.code === c)!.label} obs={obs.filter((o) => o.code === c)} />)}</div>
      </section>
      {ordering && <OrderModal plans={plans.map((p) => ({ id: p.id, title: p.title }))} onClose={() => setOrdering(false)} onSubmit={(input) => {
        const r = placeOrder({ patientId: id, ...input }); if (!r.ok) return r.reason; setOrdering(false); toast('Investigation requested'); return null;
      }} />}
      {openReport && <ReportDrawer reportId={openReport} onClose={() => setOpenReport(null)} />}
    </div>
  );
}

function OrderModal({ plans, onClose, onSubmit }: { plans: { id: string; title: string }[]; onClose: () => void; onSubmit: (i: { test: string; testLabel: string; reason: string; priority: DiagnosticOrder['priority']; planIds: string[] }) => string | null }) {
  const [test, setTest] = useState('');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState<DiagnosticOrder['priority']>('routine');
  const [planIds, setPlanIds] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const t = INVESTIGATION_CATALOGUE.find((x) => x.code === test);
  return (
    <Modal title="Request investigation" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => { if (!t) { setErr('Choose a test'); return; } setErr(onSubmit({ test, testLabel: t.label, reason, priority, planIds })); }}>Request</button></>}>
      <div className="field"><label htmlFor="ot">Test <span className="req">*</span></label>
        <select id="ot" className="input" value={test} onChange={(e) => setTest(e.target.value)}>
          <option value="">Select…</option>{INVESTIGATION_CATALOGUE.map((x) => <option key={x.code} value={x.code}>{x.code} {x.label}{x.p0 ? '' : ' (template draft)'}</option>)}
        </select>
        {t && !t.p0 && <span className="xs muted">Structured report template for {t.code} is a draft in this prototype; the request and result tracking work.</span>}</div>
      <div className="field"><label htmlFor="or">Clinical question / reason <span className="req">*</span></label><textarea id="or" className="input" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      <div className="field"><label htmlFor="op">Priority</label><select id="op" className="input" value={priority} onChange={(e) => setPriority(e.target.value as DiagnosticOrder['priority'])}><option value="routine">Routine</option><option value="soon">Soon</option><option value="urgent">Urgent</option></select></div>
      {plans.length > 0 && <fieldset className="checks"><legend>Link to care plans</legend>{plans.map((p) => <label key={p.id} className="check-row"><input type="checkbox" checked={planIds.includes(p.id)} onChange={(e) => setPlanIds(e.target.checked ? [...planIds, p.id] : planIds.filter((x) => x !== p.id))} /> {p.title}</label>)}</fieldset>}
      {err && <div className="field-error" role="alert">{err}</div>}
    </Modal>
  );
}

export function ReportDrawer({ reportId, onClose }: { reportId: string; onClose: () => void }) {
  const user = useCurrentUser();
  const toast = useToast();
  const rep = useStore((s) => s.reports.find((r) => r.id === reportId));
  const allVersions = useStore(useShallow((s) => s.reports.filter((r) => r.orderId === rep?.orderId)));
  const order = useStore((s) => s.orders.find((o) => o.id === rep?.orderId));
  const ack = useStore((s) => s.acknowledgeReport);
  const [err, setErr] = useState<string | null>(null);
  if (!rep) return null;
  const versions = [...allVersions].sort((a, b) => b.version - a.version);
  const prev = versions.find((v) => v.id === rep.previousVersionId);
  const canAck = can(user.role, 'result.acknowledge');
  return (
    <Drawer title={`${order?.testLabel ?? rep.test} · v${rep.version}`} onClose={onClose} footer={
      <>{err && <span className="field-error" role="alert">{err}</span>}<span className="spacer" />
        <button className="btn btn-primary" disabled={!canAck || !!rep.acknowledgedBy || rep.status === 'preliminary'} title={!canAck ? denialReason(user.role, 'result.acknowledge')! : rep.status === 'preliminary' ? 'Preliminary results cannot be acknowledged' : undefined}
          onClick={() => { const r = ack(rep.id); if (!r.ok) setErr(r.reason); else toast('Result acknowledged'); }}>{rep.acknowledgedBy ? 'Acknowledged' : 'Acknowledge'}</button></>
    }>
      <div className="stack">
        <div className="row"><StatusChip status={rep.status} /> <span className="small">Issued {fmtDateTime(rep.issuedAt)} · {sourceLabel(rep.source.system)} <span className="mono xs">{rep.source.sourceId}</span></span></div>
        {rep.status === 'amended' && <div className="callout callout-warn small">This result was amended by the source. Previous values are kept below and the review task was reopened.</div>}
        {rep.status === 'preliminary' && <div className="callout callout-warn small">Preliminary. Pending values are shown as Unknown, never as normal.</div>}
        <table className="dt"><caption className="sr-only">Result items</caption>
          <thead><tr><th>Item</th><th>Value</th><th>Previous version</th><th>Range</th></tr></thead>
          <tbody>{rep.items.map((i) => { const p = prev?.items.find((x) => x.code === i.code); return (
            <tr key={i.code}><td>{i.label}</td>
              <td>{i.value === null ? <span className="chip chip-neutral">Unknown (pending)</span> : <b>{i.value} {unitLabel(i.unit)}</b>}</td>
              <td className="small muted">{p ? (p.value === null ? 'Unknown' : `${p.value} ${unitLabel(p.unit)}`) : '—'}{p && p.value !== i.value && <span className="chip chip-warn xs">changed</span>}</td>
              <td className="small">{i.range ?? '—'}</td></tr>); })}</tbody>
        </table>
        {rep.machineFindings && <div className="callout small"><b>Machine statement (not clinician-confirmed):</b> {rep.machineFindings}</div>}
        {rep.conclusion && <p className="small"><b>Report text:</b> {rep.conclusion}</p>}
        {rep.viewerLink && <p className="small">Source viewer (mock): <span className="mono">{rep.viewerLink}</span></p>}
        {rep.acknowledgedBy && <p className="small">Acknowledged by <UserName id={rep.acknowledgedBy} /> {fmtDateTime(rep.acknowledgedAt!)}</p>}
        <h4>Version history</h4>
        <ul className="plain small">{versions.map((v) => <li key={v.id}>v{v.version} · {v.status} · {fmtDateTime(v.issuedAt)}{v.acknowledgedBy && ' · acknowledged'}</li>)}</ul>
      </div>
    </Drawer>
  );
}

/* ---------- S49 Results inbox ---------- */
export function ResultsInbox() {
  const user = useCurrentUser();
  const reports = useStore((s) => s.reports);
  const patients = useStore((s) => s.patients);
  const orders = useStore((s) => s.orders);
  const [openReport, setOpenReport] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  if (!can(user.role, 'result.acknowledge') && user.role !== 'pharmacist') return <div className="page"><DeniedState reason={denialReason(user.role, 'result.acknowledge')!} /></div>;
  // Latest version per order only.
  const latest = Object.values(reports.reduce<Record<string, DiagnosticReport>>((acc, r) => { if (!acc[r.orderId] || acc[r.orderId].version < r.version) acc[r.orderId] = r; return acc; }, {}));
  const rows = latest.filter((r) => showAll || !r.acknowledgedBy).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  return (
    <div className="page">
      <div className="page-title"><h2>Results inbox</h2><span className="spacer" />
        <label className="check-row small"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show acknowledged</label>
      </div>
      <section className="panel">
        <DataTable caption="Results awaiting acknowledgement" rows={rows} rowKey={(r) => r.id} empty={<EmptyState title="No unacknowledged results" />} columns={[
          { key: 'p', header: 'Patient', render: (r) => { const p = patients.find((x) => x.id === r.patientId); return <Link to={`/patients/${r.patientId}/investigations`}>{p?.givenName} {p?.familyName} <span className="mono xs">{p?.demoId}</span></Link>; } },
          { key: 't', header: 'Test', render: (r) => orders.find((o) => o.id === r.orderId)?.testLabel ?? r.test },
          { key: 's', header: 'Status', render: (r) => <StatusChip status={r.status} label={`${r.status} v${r.version}`} />, sortValue: (r) => (r.status === 'amended' ? 0 : r.status === 'final' ? 1 : 2) },
          { key: 'i', header: 'Issued', render: (r) => fmtDateTime(r.issuedAt), sortValue: (r) => r.issuedAt },
          { key: 'a', header: '', render: (r) => <button className="btn btn-sm" onClick={() => setOpenReport(r.id)}>Open</button> },
        ]} />
      </section>
      {openReport && <ReportDrawer reportId={openReport} onClose={() => setOpenReport(null)} />}
    </div>
  );
}

/* ---------- Correspondence (patient tab and global list) ---------- */
const NEXT: Partial<Record<Communication['status'], Communication['status']>> = { draft: 'signed', signed: 'sent', sent: 'delivered', delivered: 'acknowledged' };
const NEXT_LABEL: Partial<Record<Communication['status'], string>> = { draft: 'Sign', signed: 'Send (mock)', sent: 'Simulate delivery', delivered: 'Acknowledge as GP' };

export function Correspondence({ patientScoped }: { patientScoped?: boolean }) {
  const { id } = useParams();
  const comms = useStore(useShallow((s) => s.communications.filter((c) => !patientScoped || c.patientId === id)));
  const patients = useStore((s) => s.patients);
  const advance = useStore((s) => s.advanceCommunication);
  const toast = useToast();
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const c = comms.find((x) => x.id === open);
  return (
    <div className="page">
      <div className="page-title"><h2>Correspondence</h2></div>
      <section className="panel">
        <DataTable caption="Letters and messages" rows={[...comms].sort((a, b) => b.createdAt.localeCompare(a.createdAt))} rowKey={(x) => x.id} empty={<EmptyState title="No correspondence" />} columns={[
          ...(patientScoped ? [] : [{ key: 'p', header: 'Patient', render: (x: Communication) => { const p = patients.find((q) => q.id === x.patientId); return p ? `${p.givenName} ${p.familyName}` : ""; } }]),
          { key: 's', header: 'Subject', render: (x) => <button className="linklike" onClick={() => { setOpen(x.id); setErr(null); }}>{x.subject}</button> },
          { key: 'to', header: 'To', render: (x) => <span className="small">{x.to}</span> },
          { key: 'c', header: 'Created', render: (x) => <span className="small">{fmtDate(x.createdAt)} · <UserName id={x.createdBy} /></span> },
          { key: 'st', header: 'Status', render: (x) => <StatusChip status={x.status} /> },
        ]} />
        <p className="xs muted">Delivery is simulated. No letter leaves the prototype.</p>
      </section>
      {c && (
        <Drawer title={c.subject} onClose={() => setOpen(null)} footer={<>{err && <span className="field-error" role="alert">{err}</span>}<span className="spacer" />
          {NEXT[c.status] && <button className="btn btn-primary" onClick={() => { const r = advance(c.id, NEXT[c.status]!); if (!r.ok) setErr(r.reason); else { setErr(null); toast(`Letter ${NEXT[c.status]}`); } }}>{NEXT_LABEL[c.status]}</button>}</>}>
          <div className="stack">
            <div className="small">To {c.to} · <StatusChip status={c.status} /></div>
            <div className="letter">{c.body}</div>
            <h4>Delivery history</h4>
            <ul className="plain small">{c.history.map((h, i) => <li key={i}>{h.status} · {fmtDateTime(h.at)}{h.by && <> · <UserName id={h.by} /></>}</li>)}</ul>
          </div>
        </Drawer>
      )}
    </div>
  );
}
