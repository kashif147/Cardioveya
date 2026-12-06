import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import type { MedicationChange, MedicationRequest, Observation } from '../domain/types';
import { can, denialReason } from '../domain/permissions';
import { daysSince, fmtDate, fmtDateTime } from '../domain/format';
import { DataTable, EmptyState, Modal, StatusChip, ValueCell, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { TrendChart } from '../components/TrendChart';
import { MED_CLASS } from '../store/clinical';

/** Placeholder staleness window for labs in titration checks. Governance must approve the real value (G-register H05). */
export const LAB_STALE_DAYS = 30;

const DISCREPANCY: Record<string, string> = {
  none: 'No discrepancy', dose: 'Dose differs', 'missing-from-list': 'Missing from a list', 'start-date': 'Start date differs', 'duplicate-indication': 'Possible duplicate indication',
};

/* ---------- S07 Medications and reconciliation (F13) ---------- */
export function PatientMedications() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const meds = useStore(useShallow((s) => s.medications.filter((m) => m.patientId === id)));
  const recs = useStore(useShallow((s) => s.reconciliation.filter((r) => r.patientId === id)));
  const changes = useStore(useShallow((s) => s.medicationChanges.filter((c) => c.patientId === id)));
  const plans = useStore(useShallow((s) => s.plans.filter((p) => p.patientId === id)));
  const resolve = useStore((s) => s.resolveReconciliation);
  const toast = useToast();
  const [tab, setTab] = useState<'active' | 'rec' | 'history'>('active');
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolution, setResolution] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const canProp = can(user.role, 'medication.propose');
  const open = recs.filter((r) => r.status === 'open');
  const planLabel = (pid: string) => plans.find((p) => p.id === pid)?.title ?? pid;

  const active = meds.filter((m) => ['active', 'held', 'review', 'signed'].includes(m.status));
  const history = [...meds.filter((m) => !active.includes(m))].sort((a, b) => b.start.localeCompare(a.start));

  return (
    <div className="page">
      <div className="page-title"><h2>Medications</h2><span className="spacer" />
        <Link className="btn" to="../titration">Open titration workspace</Link>
      </div>
      <div className="row" role="tablist" aria-label="Medication views">
        {([['active', `Active (${active.length})`], ['rec', `Reconciliation (${open.length} open)`], ['history', 'History and changes']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`btn btn-sm ${tab === k ? 'btn-primary' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {open.length > 0 && tab !== 'rec' && <div className="callout callout-warn" role="status">{open.length} reconciliation item{open.length > 1 ? 's' : ''} need review. Lists from other sources are shown side by side; nothing is merged automatically.</div>}

      {tab === 'active' && (
        <section className="panel">
          <DataTable caption="Active medications" rows={active} rowKey={(m) => m.id} empty={<EmptyState title="No active medications" />} columns={[
            { key: 'm', header: 'Medicine', render: (m) => <span><b>{m.medicine}</b> <span className="chip chip-neutral xs" title="Demo medicine dictionary code">{m.code.code}</span></span>, sortValue: (m) => m.medicine },
            { key: 'd', header: 'Dose (synthetic)', render: (m) => <span>{m.dose} {m.frequency} · {m.route}</span> },
            { key: 'i', header: 'Indication / plan', render: (m) => <span className="small">{m.indications.map(planLabel).join(', ')}</span> },
            { key: 's', header: 'Since', render: (m) => fmtDate(m.start), sortValue: (m) => m.start },
            { key: 'p', header: 'Prescriber', render: (m) => <UserName id={m.prescriberId} /> },
            { key: 'st', header: 'Status', render: (m) => {
              const pend = changes.find((c) => c.medicationId === m.id && c.status === 'review');
              return <span className="row" style={{ gap: 4 }}><StatusChip status={m.status} />{pend && <StatusChip status="review" label={`change to ${pend.toDose} in review`} />}</span>;
            } },
          ]} />
          <p className="xs muted">Doses are synthetic display values for the demo. Cardioveya does not suggest doses; every change is entered and signed by a clinician.</p>
        </section>
      )}

      {tab === 'rec' && (
        <section className="panel">
          <DataTable caption="Medication reconciliation" rows={recs} rowKey={(r) => r.id} empty={<EmptyState title="Nothing to reconcile" />} columns={[
            { key: 'm', header: 'Medicine', render: (r) => <b>{r.medicine}</b> },
            { key: 'h', header: 'This service', render: (r) => r.hospital ?? <span className="muted">Not listed</span> },
            { key: 'g', header: 'GP list (mock import)', render: (r) => r.gp ?? <span className="muted">Not listed</span> },
            { key: 'p', header: 'Patient reported', render: (r) => r.patientReported ?? <span className="muted">Not asked</span> },
            { key: 'x', header: 'Discrepancy', render: (r) => r.discrepancy === 'none' ? <span className="muted small">None</span> : <StatusChip status="warning" label={DISCREPANCY[r.discrepancy]} /> },
            { key: 's', header: 'Status', render: (r) => r.status === 'resolved' ? <span className="small"><StatusChip status="completed" label="resolved" /> {r.resolution} · <UserName id={r.resolvedBy} /></span> : <StatusChip status="open" /> },
            { key: 'a', header: '', render: (r) => r.status === 'open' ? <button className="btn btn-sm" disabled={!canProp} title={canProp ? undefined : denialReason(user.role, 'medication.propose')!} onClick={() => { setResolving(r.id); setResolution(''); setReason(''); setErr(null); }}>Resolve</button> : null },
          ]} />
        </section>
      )}

      {tab === 'history' && (
        <div className="grid-2">
          <section className="panel">
            <h3>Change requests</h3>
            <DataTable caption="Medication change requests" rows={changes} rowKey={(c) => c.id} empty={<EmptyState title="No change requests" />} columns={[
              { key: 'm', header: 'Change', render: (c) => <span><b>{c.medicine}</b> {c.fromDose} → {c.toDose}</span> },
              { key: 'b', header: 'Proposed', render: (c) => <span className="small"><UserName id={c.proposedBy} /> · {fmtDate(c.proposedAt)}</span> },
              { key: 's', header: 'Status', render: (c) => <span className="small"><StatusChip status={c.status} />{c.signedBy && <> by <UserName id={c.signedBy} /></>}{c.returnReason && <> · {c.returnReason}</>}</span> },
            ]} />
          </section>
          <section className="panel">
            <h3>Previous orders</h3>
            <DataTable caption="Superseded and stopped orders" rows={history} rowKey={(m) => m.id} empty={<EmptyState title="No previous orders" />} columns={[
              { key: 'm', header: 'Medicine', render: (m) => <b>{m.medicine}</b> },
              { key: 'd', header: 'Dose', render: (m) => `${m.dose} ${m.frequency}` },
              { key: 's', header: 'Status', render: (m) => <StatusChip status={m.status} /> },
              { key: 't', header: 'Started', render: (m) => fmtDate(m.start) },
            ]} />
          </section>
        </div>
      )}

      {resolving && (
        <Modal title="Resolve reconciliation item" onClose={() => setResolving(null)} footer={<><button className="btn" onClick={() => setResolving(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { const r = resolve(resolving, resolution, reason); if (!r.ok) setErr(r.reason); else { setResolving(null); toast('Reconciliation recorded'); } }}>Record</button></>}>
          <div className="field"><label htmlFor="rres">Resolution <span className="req">*</span></label>
            <select id="rres" className="input" value={resolution} onChange={(e) => setResolution(e.target.value)}>
              <option value="">Select…</option>
              <option>This service list is correct</option><option>GP list is correct; update ours</option><option>Patient-reported is correct</option><option>Stop medicine</option><option>Refer to prescriber</option>
            </select></div>
          <div className="field"><label htmlFor="rreason">Reason <span className="req">*</span></label><input id="rreason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
    </div>
  );
}

/* ---------- S08 Titration workspace (F14) ---------- */
export interface TitrationCheck { id: string; text: string; severity: 'warn' | 'info' }

/** Checks are data-quality and process checks only. No clinical thresholds or dose rules are encoded. */
export function computeChecks(input: { obs: Observation[]; med: MedicationRequest | undefined; feeds: { label: string; lastReceived: string; staleAfterHours: number }[]; openRec: number }): TitrationCheck[] {
  const out: TitrationCheck[] = [];
  const latest = (code: string) => input.obs.filter((o) => o.code === code).sort((a, b) => b.clinicalTime.localeCompare(a.clinicalTime))[0];
  for (const [code, label] of [['lab.egfr', 'eGFR'], ['lab.potassium', 'Potassium']] as const) {
    const o = latest(code);
    if (!o) out.push({ id: `${code}-missing`, text: `No ${label} on record.`, severity: 'warn' });
    else if (o.value === null) out.push({ id: `${code}-unknown`, text: `Latest ${label} is pending or unknown (${o.status}, ${o.source.sourceId ?? o.source.system}). It is not treated as normal.`, severity: 'warn' });
    else if (o.status === 'preliminary') out.push({ id: `${code}-prelim`, text: `Latest ${label} is preliminary.`, severity: 'warn' });
    else if (daysSince(o.clinicalTime) > LAB_STALE_DAYS) out.push({ id: `${code}-stale`, text: `Latest known ${label} is ${daysSince(o.clinicalTime)} days old (demo staleness window ${LAB_STALE_DAYS} days, needs governance approval).`, severity: 'warn' });
  }
  for (const f of input.feeds) {
    const hrs = (Date.now() - new Date(f.lastReceived).getTime()) / 36e5;
    if (hrs > f.staleAfterHours) out.push({ id: `feed-${f.label}`, text: `${f.label} feed last received ${fmtDateTime(f.lastReceived)}; home readings may be incomplete.`, severity: 'warn' });
  }
  if (input.openRec) out.push({ id: 'rec-open', text: `${input.openRec} medication reconciliation item(s) still open.`, severity: 'warn' });
  for (const fl of input.med?.flags ?? []) out.push({ id: `flag-${fl}`, text: `Mock interaction/allergy service: ${fl}`, severity: 'warn' });
  return out;
}

export function Titration() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const toast = useToast();
  const meds = useStore(useShallow((s) => s.medications.filter((m) => m.patientId === id && m.status === 'active')));
  const obs = useStore(useShallow((s) => s.observations.filter((o) => o.patientId === id)));
  const feeds = useStore(useShallow((s) => s.feeds.filter((f) => f.patientId === id)));
  const changes = useStore(useShallow((s) => s.medicationChanges.filter((c) => c.patientId === id)));
  const openRec = useStore((s) => s.reconciliation.filter((r) => r.patientId === id && r.status === 'open').length);
  const users = useStore((s) => s.users);
  const { proposeChange, signChange, returnChange } = useStore(useShallow((s) => ({ proposeChange: s.proposeChange, signChange: s.signChange, returnChange: s.returnChange })));

  const inReview = changes.filter((c) => c.status === 'review');
  const [selId, setSelId] = useState<string | null>(inReview[0]?.id ?? null);
  const sel = changes.find((c) => c.id === selId);
  const [proposing, setProposing] = useState(false);
  const [returning, setReturning] = useState(false);
  const [retReason, setRetReason] = useState('');
  const [acks, setAcks] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const med = useStore((s) => s.medications.find((m) => m.id === sel?.medicationId));
  const checks = useMemo(() => computeChecks({ obs, med, feeds, openRec }), [obs, med, feeds, openRec]);
  const series = (code: string) => obs.filter((o) => o.code === code);
  const canSign = can(user.role, 'medication.sign');
  const npOut = user.role === 'nurse-practitioner' && sel && !user.scope?.includes(MED_CLASS[sel.medicine] ?? '');

  const doSign = () => {
    if (!sel) return;
    const r = signChange(sel.id, checks.map((c) => c.id), acks);
    if (!r.ok) { setErr(r.reason); return; }
    setErr(null); setAcks([]); toast(`${sel.medicine} change signed. Previous order superseded, monitoring task and GP letter draft created.`);
  };

  return (
    <div className="page">
      <div className="page-title"><h2>Titration workspace</h2><span className="spacer" />
        <button className="btn" disabled={!can(user.role, 'medication.propose')} title={can(user.role, 'medication.propose') ? undefined : denialReason(user.role, 'medication.propose')!} onClick={() => { setProposing(true); setErr(null); }}>Propose change</button>
      </div>
      <div className="titration">
        <section className="panel" aria-label="Current regimen">
          <h3>Current regimen</h3>
          <ul className="plain stack" style={{ gap: 6 }}>
            {meds.map((m) => <li key={m.id}><b>{m.medicine}</b> <span className="small">{m.dose} {m.frequency}</span></li>)}
          </ul>
          <h3 style={{ marginTop: 12 }}>Proposals</h3>
          {changes.length === 0 && <p className="small muted">No proposals.</p>}
          <ul className="plain stack" style={{ gap: 6 }}>
            {changes.map((c) => (
              <li key={c.id}><button className={`btn btn-sm ${c.id === selId ? 'btn-primary' : ''}`} style={{ width: '100%', justifyContent: 'space-between' }} onClick={() => { setSelId(c.id); setAcks([]); setErr(null); }}>
                <span>{c.medicine} {c.fromDose} → {c.toDose}</span><StatusChip status={c.status} />
              </button></li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Evidence">
          <h3>Evidence</h3>
          <div className="stack">
            <TrendChart title="Heart rate" obs={series('obs.hr')} />
            <TrendChart title="Systolic BP" obs={series('obs.sbp')} />
            <TrendChart title="Weight" obs={series('obs.weight')} />
            <TrendChart title="Potassium" obs={series('lab.potassium')} />
            <div className="row small"><span>Latest eGFR:</span><ValueCell obs={series('lab.egfr').sort((a, b) => b.clinicalTime.localeCompare(a.clinicalTime))[0]} staleDays={LAB_STALE_DAYS} /></div>
          </div>
        </section>

        <section className="panel" aria-label="Decision">
          <h3>Decision</h3>
          {!sel ? <EmptyState title="Select or propose a change" /> : (
            <div className="stack">
              <div><b>{sel.medicine}</b> {sel.fromDose} {sel.fromFrequency} → <b>{sel.toDose} {sel.toFrequency}</b></div>
              <div className="small">Proposed by <UserName id={sel.proposedBy} /> · {fmtDateTime(sel.proposedAt)}</div>
              <div className="small"><b>Rationale:</b> {sel.rationale}</div>
              <div className="small"><b>Monitoring:</b> {sel.monitoring.title}, due {fmtDate(sel.monitoring.due)}, <UserName id={sel.monitoring.ownerId} /></div>
              <div className="small"><b>GP notification:</b> {sel.notifyGp ? 'letter draft on signing' : 'not requested'}</div>
              {sel.status === 'review' && (
                <>
                  <fieldset className="checks">
                    <legend>Checks to acknowledge ({checks.length})</legend>
                    {checks.length === 0 && <p className="small muted">No data-quality checks raised.</p>}
                    {checks.map((c) => (
                      <label key={c.id} className="check-row">
                        <input type="checkbox" checked={acks.includes(c.id)} onChange={(e) => setAcks(e.target.checked ? [...acks, c.id] : acks.filter((a) => a !== c.id))} />
                        <span>{c.text}</span>
                      </label>
                    ))}
                    <p className="xs muted">Checks flag missing, pending or old data only. They are not dose advice.</p>
                  </fieldset>
                  {npOut && <div className="callout callout-warn small">{sel.medicine} is outside your demo prescribing scope. Signing will be refused and audited.</div>}
                  {err && <div className="field-error" role="alert">{err}</div>}
                  <div className="row">
                    <button className="btn btn-primary" onClick={doSign} disabled={!canSign} title={canSign ? undefined : denialReason(user.role, 'medication.sign')!}>Sign change</button>
                    <button className="btn" onClick={() => { setReturning(true); setRetReason(''); }} disabled={!canSign}>Return to proposer</button>
                  </div>
                </>
              )}
              {sel.status === 'signed' && <div className="callout callout-ok small">Signed by <UserName id={sel.signedBy} /> {fmtDateTime(sel.signedAt!)}. {sel.acknowledgedFlags.length} check(s) acknowledged.</div>}
              {sel.status === 'returned' && <div className="callout callout-warn small">Returned: {sel.returnReason}</div>}
            </div>
          )}
        </section>
      </div>

      {proposing && <ProposeModal patientId={id} meds={meds} users={users.filter((u) => ['hf-nurse', 'consultant', 'nurse-practitioner', 'pharmacist'].includes(u.role))} onClose={() => setProposing(false)} onSubmit={(input) => {
        const r = proposeChange(input); if (!r.ok) return r.reason; setProposing(false); setSelId(r.id ?? null); setAcks([]); toast('Change proposed and sent for signing'); return null;
      }} />}
      {returning && sel && (
        <Modal title="Return to proposer" onClose={() => setReturning(false)} footer={<><button className="btn" onClick={() => setReturning(false)}>Cancel</button><button className="btn btn-primary" onClick={() => { const r = returnChange(sel.id, retReason); if (!r.ok) setErr(r.reason); else { setReturning(false); toast('Returned to proposer'); } }}>Return</button></>}>
          <div className="field"><label htmlFor="ret">Reason <span className="req">*</span></label><input id="ret" className="input" value={retReason} onChange={(e) => setRetReason(e.target.value)} /></div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
    </div>
  );
}

function ProposeModal({ patientId, meds, users, onClose, onSubmit }: {
  patientId: string; meds: MedicationRequest[]; users: { id: string; name: string }[]; onClose: () => void;
  onSubmit: (input: Omit<MedicationChange, 'id' | 'status' | 'proposedBy' | 'proposedAt' | 'acknowledgedFlags'>) => string | null;
}) {
  const [medId, setMedId] = useState('');
  const [toDose, setToDose] = useState('');
  const [toFreq, setToFreq] = useState('');
  const [rationale, setRationale] = useState('');
  const [monTitle, setMonTitle] = useState('');
  const [monDue, setMonDue] = useState('');
  const [monOwner, setMonOwner] = useState(users[0]?.id ?? '');
  const [notifyGp, setNotifyGp] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const m = meds.find((x) => x.id === medId);
  const submit = () => {
    if (!m) { setErr('Choose a medicine'); return; }
    if (!monTitle.trim() || !monDue) { setErr('Enter a monitoring task and due date'); return; }
    const e = onSubmit({ patientId, medicationId: m.id, medicine: m.medicine, fromDose: m.dose, fromFrequency: m.frequency, toDose, toFrequency: toFreq || m.frequency, kind: 'dose-change', rationale, observationsReviewed: [], monitoring: { title: monTitle, due: new Date(monDue).toISOString(), ownerId: monOwner }, notifyGp });
    setErr(e);
  };
  return (
    <Modal title="Propose medication change" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={submit}>Send for signing</button></>}>
      <div className="field"><label htmlFor="pm">Medicine <span className="req">*</span></label>
        <select id="pm" className="input" value={medId} onChange={(e) => { setMedId(e.target.value); const mm = meds.find((x) => x.id === e.target.value); setToFreq(mm?.frequency ?? ''); }}>
          <option value="">Select…</option>{meds.map((x) => <option key={x.id} value={x.id}>{x.medicine} ({x.dose} {x.frequency})</option>)}
        </select></div>
      <div className="row wrap">
        <div className="field"><label htmlFor="pd">New dose <span className="req">*</span></label><input id="pd" className="input" value={toDose} onChange={(e) => setToDose(e.target.value)} placeholder="Clinician-entered" /></div>
        <div className="field"><label htmlFor="pf">Frequency</label><input id="pf" className="input" value={toFreq} onChange={(e) => setToFreq(e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="pr">Rationale <span className="req">*</span></label><textarea id="pr" className="input" rows={3} value={rationale} onChange={(e) => setRationale(e.target.value)} /></div>
      <div className="field"><label htmlFor="pmt">Monitoring task <span className="req">*</span></label><input id="pmt" className="input" value={monTitle} onChange={(e) => setMonTitle(e.target.value)} placeholder="e.g. Repeat renal labs" /></div>
      <div className="row wrap">
        <div className="field"><label htmlFor="pmd">Due <span className="req">*</span></label><input id="pmd" type="date" className="input" value={monDue} onChange={(e) => setMonDue(e.target.value)} /></div>
        <div className="field"><label htmlFor="pmo">Owner</label><select id="pmo" className="input" value={monOwner} onChange={(e) => setMonOwner(e.target.value)}>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
      </div>
      <label className="check-row"><input type="checkbox" checked={notifyGp} onChange={(e) => setNotifyGp(e.target.checked)} /> Draft a GP letter when signed</label>
      <p className="xs muted">No dose is suggested. The interval and monitoring plan are the clinician's decision.</p>
      {err && <div className="field-error" role="alert">{err}</div>}
    </Modal>
  );
}
