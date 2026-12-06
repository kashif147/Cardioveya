import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store/store';
import type { Patient } from '../domain/types';
import { fmtDate, fmtDateTime } from '../domain/format';
import { DataTable, EmptyState, StatusChip } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { DueCell } from './PatientOverview';
import { CardioOncPanel, DevicePanel, MdtPanel, MonitoringPanel, ProcedurePanel, RehabPanel, feedState } from './SpecialtyPanels';

const name = (p?: Patient) => (p ? `${p.familyName.toUpperCase()}, ${p.givenName}` : '');
function PatientCell({ p, to = 'services' }: { p?: Patient; to?: string }) {
  if (!p) return null;
  return <Link to={`/patients/${p.id}/${to}`}>{name(p)}<div className="xs muted">{p.demoId}</div></Link>;
}

/* Generic service cohort (S-service pages): patients on an active plan of the template, with service-specific columns. */
function ServiceCohort({ title, templateIds, intro, extra, children }: {
  title: string; templateIds: string[]; intro?: ReactNode; extra?: { header: string; render: (patientId: string) => ReactNode }; children?: ReactNode;
}) {
  const plans = useStore(useShallow((s) => s.plans.filter((p) => templateIds.includes(p.templateId) && p.status === 'active')));
  const patients = useStore((s) => s.patients);
  const tasks = useStore((s) => s.tasks);
  return (
    <div className="page">
      <div className="page-title"><h2>{title}</h2><span className="small muted">{plans.length} patient(s) on an active plan</span></div>
      {intro}
      <section className="panel">
        <DataTable caption={`${title} cohort`} rows={plans} rowKey={(p) => p.id} empty={<EmptyState title="No patients on this pathway" />} columns={[
          { key: 'p', header: 'Patient', render: (pl) => <PatientCell p={patients.find((x) => x.id === pl.patientId)} />, sortValue: (pl) => name(patients.find((x) => x.id === pl.patientId)) },
          { key: 'pl', header: 'Plan', render: (pl) => <span>{pl.title} <span className="xs muted">v{pl.templateVersion}</span></span> },
          { key: 'o', header: 'Owner', render: (pl) => <UserName id={pl.owner} /> },
          { key: 'r', header: 'Next review', render: (pl) => (pl.nextReview ? <DueCell due={pl.nextReview} /> : <span className="muted">Not set</span>), sortValue: (pl) => pl.nextReview ?? '9' },
          { key: 't', header: 'Open tasks', render: (pl) => tasks.filter((t) => t.planIds.includes(pl.id) && t.status !== 'completed').length },
          ...(extra ? [{ key: 'x', header: extra.header, render: (pl: { patientId: string }) => extra.render(pl.patientId) }] : []),
        ]} />
      </section>
      {children}
    </div>
  );
}

export const HeartFailureService = () => <ServiceCohort title="Heart failure service" templateIds={['tpl-hf']} extra={{ header: 'Medication changes in review', render: (pid) => <ReviewCount pid={pid} /> }} />;
function ReviewCount({ pid }: { pid: string }) {
  const n = useStore((s) => s.medicationChanges.filter((c) => c.patientId === pid && c.status === 'review').length);
  return n ? <Link to={`/patients/${pid}/titration`}><StatusChip status="review" label={`${n} to sign`} /></Link> : <span className="muted small">None</span>;
}
export const AfService = () => <ServiceCohort title="Rhythm and AF service" templateIds={['tpl-af']} extra={{ header: 'Open reconciliation', render: (pid) => <RecCount pid={pid} /> }} />;
function RecCount({ pid }: { pid: string }) {
  const n = useStore((s) => s.reconciliation.filter((r) => r.patientId === pid && r.status === 'open').length);
  return n ? <Link to={`/patients/${pid}/medications`}><StatusChip status="warning" label={`${n} open`} /></Link> : <span className="muted small">None</span>;
}

export function ProceduresService() {
  const cases = useStore((s) => s.procedures);
  const patients = useStore((s) => s.patients);
  return (
    <div className="page">
      <div className="page-title"><h2>Cath lab and procedures</h2></div>
      <section className="panel">
        <DataTable caption="Procedure cases" rows={cases} rowKey={(c) => c.id} empty={<EmptyState title="No cases" />} columns={[
          { key: 'p', header: 'Patient', render: (c) => <PatientCell p={patients.find((x) => x.id === c.patientId)} /> },
          { key: 'pr', header: 'Procedure', render: (c) => c.procedure },
          { key: 'o', header: 'Operator', render: (c) => <UserName id={c.operatorId} /> },
          { key: 's', header: 'Stage', render: (c) => <StatusChip status={c.stage === 'discharged' ? 'completed' : c.stage === 'cancelled' ? 'cancelled' : 'active'} label={c.stage} /> },
          { key: 'r', header: 'Readiness', render: (c) => { const n = c.checklist.filter((x) => x.status === 'open').length; return n ? <StatusChip status="warning" label={`${n} open item(s)`} /> : <StatusChip status="completed" label="Complete" />; } },
        ]} />
      </section>
      <p className="small muted">EP procedures (F18) use a draft template in this prototype. Registry staging is part of Gate 6.</p>
    </div>
  );
}

export function DevicesService() {
  const devices = useStore((s) => s.devices);
  const txs = useStore((s) => s.transmissions);
  const feeds = useStore((s) => s.feeds);
  const patients = useStore((s) => s.patients);
  const queue = txs.filter((t) => t.status === 'new').sort((a, b) => (a.kind === b.kind ? a.receivedAt.localeCompare(b.receivedAt) : a.kind === 'alert' ? -1 : 1));
  return (
    <div className="page">
      <div className="page-title"><h2>Device clinic</h2><span className="small muted">{queue.length} transmission(s) to review</span></div>
      <section className="panel">
        <h3>Review queue (alerts first, then oldest)</h3>
        <DataTable caption="Device review queue" rows={queue} rowKey={(t) => t.id} empty={<EmptyState title="Nothing to review" />} columns={[
          { key: 'p', header: 'Patient', render: (t) => <PatientCell p={patients.find((x) => x.id === t.patientId)} /> },
          { key: 'k', header: 'Type', render: (t) => <StatusChip status={t.kind === 'alert' ? 'warning' : 'neutral'} label={t.kind === 'alert' ? `Alert · vendor ${t.vendorPriority}` : 'Scheduled'} /> },
          { key: 'r', header: 'Received', render: (t) => fmtDateTime(t.receivedAt) },
          { key: 's', header: 'Summary', render: (t) => <span className="small">{t.summary}</span> },
        ]} />
      </section>
      <section className="panel">
        <h3>Device register</h3>
        <DataTable caption="Devices" rows={devices} rowKey={(d) => d.id} columns={[
          { key: 'p', header: 'Patient', render: (d) => <PatientCell p={patients.find((x) => x.id === d.patientId)} /> },
          { key: 't', header: 'Device', render: (d) => <span>{d.type}<div className="xs muted">{d.model} · {d.serial}</div></span> },
          { key: 'i', header: 'Implanted', render: (d) => fmtDate(d.implantDate) },
          { key: 'f', header: 'Feed', render: (d) => { const f = feeds.find((x) => x.id === d.feedId); return f ? (feedState(f.lastReceived, f.staleAfterHours) === 'stale' ? <StatusChip status="warning" label="Stale" /> : <span className="small">{fmtDateTime(f.lastReceived)}</span>) : '—'; } },
        ]} />
      </section>
    </div>
  );
}

export function StructuralService() {
  return (
    <ServiceCohort title="Structural and valve service" templateIds={['tpl-valve']} extra={{ header: 'Heart Team', render: (pid) => <MdtStatus pid={pid} /> }}>
      <p className="small"><Link to="/mdt">Open Heart Team meetings</Link></p>
    </ServiceCohort>
  );
}
function MdtStatus({ pid }: { pid: string }) {
  const c = useStore((s) => s.mdtCases.find((x) => x.patientId === pid));
  return c ? <StatusChip status={c.status === 'signed' ? 'signed' : 'active'} label={`${c.status} · ${fmtDate(c.meeting)}`} /> : <span className="muted small">No case</span>;
}

export function MdtMeetings() {
  const cases = useStore((s) => s.mdtCases);
  const patients = useStore((s) => s.patients);
  return (
    <div className="page">
      <div className="page-title"><h2>MDT and Heart Team meetings</h2></div>
      <section className="panel">
        <DataTable caption="Cases" rows={cases} rowKey={(c) => c.id} empty={<EmptyState title="No cases listed" />} columns={[
          { key: 'm', header: 'Meeting', render: (c) => fmtDate(c.meeting), sortValue: (c) => c.meeting },
          { key: 'p', header: 'Patient', render: (c) => <PatientCell p={patients.find((x) => x.id === c.patientId)} /> },
          { key: 'q', header: 'Question', render: (c) => <span className="small">{c.question}</span> },
          { key: 's', header: 'Status', render: (c) => <StatusChip status={c.status === 'signed' ? 'signed' : c.status === 'draft' ? 'draft' : 'active'} label={c.status} /> },
        ]} />
      </section>
    </div>
  );
}

export function RehabService() {
  const eps = useStore((s) => s.rehab);
  const patients = useStore((s) => s.patients);
  return (
    <div className="page">
      <div className="page-title"><h2>Cardiac rehabilitation</h2></div>
      <section className="panel">
        <DataTable caption="Rehab episodes" rows={eps} rowKey={(e) => e.id} empty={<EmptyState title="No referrals" />} columns={[
          { key: 'p', header: 'Patient', render: (e) => <PatientCell p={patients.find((x) => x.id === e.patientId)} /> },
          { key: 's', header: 'Stage', render: (e) => <StatusChip status={e.stage === 'completed' ? 'completed' : 'active'} label={e.stage} /> },
          { key: 'a', header: 'Attendance', render: (e) => `${e.sessions.filter((x) => x.attended).length}${e.sessionsPlanned ? ` / ${e.sessionsPlanned}` : ''} attended, ${e.sessions.filter((x) => !x.attended).length} missed` },
          { key: 'r', header: 'Referred', render: (e) => fmtDate(e.history[0]?.at) },
        ]} />
      </section>
    </div>
  );
}

export function MonitoringService() {
  const feeds = useStore((s) => s.feeds);
  const reviews = useStore((s) => s.feedReviews);
  const patients = useStore((s) => s.patients);
  const rows = [...feeds].sort((a, b) => (feedState(b.lastReceived, b.staleAfterHours) === 'stale' ? 1 : 0) - (feedState(a.lastReceived, a.staleAfterHours) === 'stale' ? 1 : 0));
  return (
    <div className="page">
      <div className="page-title"><h2>Remote monitoring</h2><span className="chip chip-neutral xs">Product scope P2</span></div>
      <div className="callout-warn small" role="note">Readings are reviewed during service hours (demo: weekdays 08:00–16:30). They are not monitored continuously.</div>
      <section className="panel">
        <DataTable caption="Monitoring feeds" rows={rows} rowKey={(f) => f.id} columns={[
          { key: 'p', header: 'Patient', render: (f) => <PatientCell p={patients.find((x) => x.id === f.patientId)} to="monitoring" /> },
          { key: 'l', header: 'Feed', render: (f) => f.label },
          { key: 'r', header: 'Last received', render: (f) => <span>{fmtDateTime(f.lastReceived)} {feedState(f.lastReceived, f.staleAfterHours) === 'stale' && <StatusChip status="warning" label="Stale" />}</span>, sortValue: (f) => f.lastReceived },
          { key: 'v', header: 'Last review', render: (f) => { const r = reviews.filter((x) => x.feedId === f.id).sort((a, b) => b.at.localeCompare(a.at))[0]; return r ? `${fmtDate(r.at)}` : <span className="muted">Never</span>; } },
        ]} />
      </section>
    </div>
  );
}

export function PreventionService() {
  const responses = useStore((s) => s.formResponses);
  return (
    <ServiceCohort title="Prevention" templateIds={['tpl-prev']} intro={<p className="small muted">Risk results are entered by clinicians from the country's approved tool, with model name and version. Cardioveya does not calculate risk.</p>}
      extra={{ header: 'Latest F04 risk (as entered)', render: (pid) => { const r = responses.filter((x) => x.patientId === pid && x.formId === 'F04' && x.status === 'signed').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]; return r ? <span className="small">{String(r.answers['prev.risk-result']?.value ?? 'unknown')}% · {String(r.answers['prev.risk-model-name']?.value ?? '')}</span> : <Link className="small" to={`/patients/${pid}/assessment?form=F04`}>Record F04</Link>; } }} />
  );
}
export function CardioOncologyService() {
  return <ServiceCohort title="Cardio-oncology" templateIds={['tpl-co']} intro={<p className="small muted">Oncology treatment is shown read-only from the (mock) oncology system. Surveillance intervals are set by clinicians.</p>} extra={{ header: 'Next surveillance', render: (pid) => <NextSv pid={pid} /> }} />;
}
function NextSv({ pid }: { pid: string }) {
  const it = useStore(useShallow((s) => s.surveillance.filter((x) => x.patientId === pid && x.status === 'planned').sort((a, b) => a.due.localeCompare(b.due))))[0];
  return it ? <span className="small">{it.testLabel} · <DueCell due={it.due} /></span> : <span className="muted small">None planned</span>;
}

/* ---------- Patient "Care services" tab: all specialty panels relevant to this patient ---------- */
export function PatientServices() {
  const { id = '' } = useParams();
  const procs = useStore(useShallow((s) => s.procedures.filter((x) => x.patientId === id).map((x) => x.id)));
  const rehab = useStore(useShallow((s) => s.rehab.filter((x) => x.patientId === id).map((x) => x.id)));
  const mdt = useStore(useShallow((s) => s.mdtCases.filter((x) => x.patientId === id).map((x) => x.id)));
  const hasDevice = useStore((s) => s.devices.some((x) => x.patientId === id));
  const hasCo = useStore((s) => s.plans.some((p) => p.patientId === id && p.templateId === 'tpl-co' && p.status === 'active'));
  const nothing = !procs.length && !rehab.length && !mdt.length && !hasDevice && !hasCo;
  return (
    <div className="page">
      <div className="page-title"><h2>Care services</h2></div>
      {nothing && <EmptyState title="No procedures, devices, rehab, Heart Team or cardio-oncology records for this patient" />}
      {procs.map((c) => <ProcedurePanel key={c} caseId={c} />)}
      {rehab.map((r) => <RehabPanel key={r} episodeId={r} />)}
      {hasDevice && <DevicePanel patientId={id} />}
      {mdt.map((m) => <MdtPanel key={m} caseId={m} />)}
      {hasCo && <CardioOncPanel patientId={id} />}
    </div>
  );
}

export function PatientMonitoring() {
  const { id = '' } = useParams();
  return <div className="page"><div className="page-title"><h2>Monitoring</h2></div><MonitoringPanel patientId={id} /></div>;
}

/* ---------- S43 Schedule (read-only aggregation of dated commitments; no booking engine in the prototype) ---------- */
export function Schedule() {
  const patients = useStore((s) => s.patients);
  const plans = useStore((s) => s.plans);
  const procs = useStore((s) => s.procedures);
  const mdt = useStore((s) => s.mdtCases);
  const sv = useStore((s) => s.surveillance);
  const rows = [
    ...plans.filter((p) => p.status === 'active' && p.nextReview).map((p) => ({ id: `pl-${p.id}`, at: p.nextReview!, patientId: p.patientId, what: `${p.title} plan review`, kind: 'Review' })),
    ...procs.filter((c) => c.stage === 'scheduled' && c.scheduledFor).map((c) => ({ id: `pc-${c.id}`, at: c.scheduledFor!, patientId: c.patientId, what: c.procedure, kind: 'Procedure' })),
    ...mdt.filter((c) => c.status !== 'signed').map((c) => ({ id: `mdt-${c.id}`, at: c.meeting, patientId: c.patientId, what: 'Heart Team meeting', kind: 'MDT' })),
    ...sv.filter((x) => x.status === 'planned').map((x) => ({ id: `sv-${x.id}`, at: x.due, patientId: x.patientId, what: `${x.testLabel} (surveillance)`, kind: 'Surveillance' })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <div className="page">
      <div className="page-title"><h2>Schedule</h2><span className="small muted">Dated commitments across services. Booking is simulated; the PAS remains the source of truth for appointments.</span></div>
      <section className="panel">
        <DataTable caption="Upcoming" rows={rows} rowKey={(r) => r.id} empty={<EmptyState title="Nothing scheduled" />} columns={[
          { key: 'd', header: 'Date', render: (r) => <DueCell due={r.at} />, sortValue: (r) => r.at },
          { key: 'k', header: 'Type', render: (r) => <span className="chip chip-neutral xs">{r.kind}</span> },
          { key: 'w', header: 'What', render: (r) => r.what },
          { key: 'p', header: 'Patient', render: (r) => <PatientCell p={patients.find((x) => x.id === r.patientId)} /> },
        ]} />
      </section>
    </div>
  );
}
