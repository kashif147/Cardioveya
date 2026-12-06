import { useState } from 'react';
import { Link } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import type { Action } from '../domain/permissions';
import { can, denialReason } from '../domain/permissions';
import type { FeedReview, ProcedureStage, RehabStage, Transmission } from '../domain/types';
import { daysSince, fmtDate, fmtDateTime } from '../domain/format';
import { DataTable, Drawer, EmptyState, Modal, StatusChip, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { TrendChart } from '../components/TrendChart';
import { DEVICE_DISCONNECT_DAYS_PLACEHOLDER, ONCOLOGY_EXPOSURE } from '../data/seed5c';
import { INVESTIGATION_CATALOGUE, ReportDrawer } from './Investigations';

/* Shared helpers */
function useAct() {
  const toast = useToast();
  return (r: { ok: true } | { ok: false; reason: string }, okMsg: string, onErr?: (m: string) => void) => {
    if (!r.ok) { if (onErr) onErr(r.reason); else toast(r.reason, true); return false; }
    toast(okMsg); return true;
  };
}
function Gate({ action, children }: { action: Action; children: (allowed: boolean, why?: string) => React.ReactNode }) {
  const user = useCurrentUser();
  return <>{children(can(user.role, action), denialReason(user.role, action) ?? undefined)}</>;
}
function ReasonModal({ title, label = 'Reason', onClose, onSubmit }: { title: string; label?: string; onClose: () => void; onSubmit: (v: string) => string | null }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal title={title} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => setErr(onSubmit(v))}>Confirm</button></>}>
      <div className="field"><label htmlFor="rm-v">{label} <span className="req">*</span></label><input id="rm-v" className="input" value={v} onChange={(e) => setV(e.target.value)} autoFocus /></div>
      {err && <div className="field-error" role="alert">{err}</div>}
    </Modal>
  );
}
export function feedState(lastReceived: string, staleAfterHours: number) {
  const hrs = (Date.now() - new Date(lastReceived).getTime()) / 36e5;
  return hrs > staleAfterHours ? 'stale' : 'current';
}

/* ---------- Procedures (S12, F16, F17, F21, F25) ---------- */
const NEXT_STAGE: Partial<Record<ProcedureStage, ProcedureStage>> = { requested: 'readiness', readiness: 'scheduled', scheduled: 'in-lab', 'in-lab': 'recovery', recovery: 'discharged' };
const STAGE_LABEL: Record<ProcedureStage, string> = { requested: 'Requested', readiness: 'Readiness checks', scheduled: 'Scheduled', 'in-lab': 'In lab', recovery: 'Recovery', discharged: 'Discharged', cancelled: 'Cancelled' };

export function ProcedurePanel({ caseId }: { caseId: string }) {
  const pc = useStore((s) => s.procedures.find((x) => x.id === caseId))!;
  const com = useStore((s) => s.communications.find((c) => c.id === pc.dischargeCommId));
  const { setChecklistItem, advanceProcedure, draftDischargeSummary } = useStore(useShallow((s) => ({ setChecklistItem: s.setChecklistItem, advanceProcedure: s.advanceProcedure, draftDischargeSummary: s.draftDischargeSummary })));
  const act = useAct();
  const [naFor, setNaFor] = useState<string | null>(null);
  const [cancel, setCancel] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const next = NEXT_STAGE[pc.stage];
  const open = pc.checklist.filter((c) => c.status === 'open').length;
  const editable = pc.stage === 'requested' || pc.stage === 'readiness';
  return (
    <section className="panel" aria-label={pc.procedure}>
      <div className="panel-head"><h3 style={{ margin: 0 }}>{pc.procedure}</h3><StatusChip status={pc.stage === 'discharged' ? 'completed' : pc.stage === 'cancelled' ? 'cancelled' : 'active'} label={STAGE_LABEL[pc.stage]} /></div>
      <ol className="stage-track" aria-label="Stages">
        {(['requested', 'readiness', 'scheduled', 'in-lab', 'recovery', 'discharged'] as ProcedureStage[]).map((st) => <li key={st} className={st === pc.stage ? 'current' : pc.history.some((h) => h.stage === st) ? 'done' : ''}>{STAGE_LABEL[st]}</li>)}
      </ol>
      <div className="small muted">Operator <UserName id={pc.operatorId} />{pc.scheduledFor && <> · {pc.stage === 'scheduled' ? 'scheduled' : 'performed'} {fmtDate(pc.scheduledFor)}</>}</div>
      <h4>Readiness checklist (F16) {open > 0 && <span className="chip chip-warn xs">{open} open</span>}</h4>
      <Gate action="procedure.update">{(allowed, why) => (
        <ul className="plain stack" style={{ gap: 4 }}>
          {pc.checklist.map((c) => (
            <li key={c.id} className="row" style={{ justifyContent: 'space-between' }}>
              <span className="small">{c.status === 'done' ? '✓' : c.status === 'na' ? '–' : '○'} {c.label}{c.status === 'na' && <span className="muted"> · not applicable: {c.reason}</span>}</span>
              {editable && <span className="row" style={{ gap: 4 }}>
                {c.status !== 'done' && <button className="btn btn-sm" disabled={!allowed} title={why} onClick={() => act(setChecklistItem(pc.id, c.id, 'done'), 'Checklist updated')}>Done</button>}
                {c.status !== 'na' && <button className="btn btn-sm btn-ghost" disabled={!allowed} title={why} onClick={() => setNaFor(c.id)}>N/A</button>}
                {c.status !== 'open' && <button className="btn btn-sm btn-ghost" disabled={!allowed} title={why} onClick={() => act(setChecklistItem(pc.id, c.id, 'open'), 'Reopened')}>Reopen</button>}
              </span>}
            </li>
          ))}
        </ul>
      )}</Gate>
      {pc.stage === 'recovery' && (
        <div className="callout small">
          Before discharge: record recovery (<Link to={`/patients/${pc.patientId}/assessment?form=F21`}>F21</Link>), reconcile medicines, then draft and sign the shared-care summary (F25).
          {com ? <> Summary: <StatusChip status={com.status} /> <Link to={`/patients/${pc.patientId}/discharge`}>open in correspondence</Link></> : (
            <Gate action="letter.send">{(allowed, why) => <> <button className="btn btn-sm" disabled={!allowed} title={why} onClick={() => act(draftDischargeSummary(pc.id), 'Summary drafted from the record', setErr)}>Draft summary from record</button></>}</Gate>
          )}
        </div>
      )}
      {err && <div className="field-error" role="alert">{err}</div>}
      <Gate action="procedure.update">{(allowed, why) => (
        <div className="row">
          {next && <button className="btn btn-primary" disabled={!allowed} title={why} onClick={() => { setErr(null); act(advanceProcedure(pc.id, next), `Moved to ${STAGE_LABEL[next]}`, setErr); }}>Move to {STAGE_LABEL[next].toLowerCase()}</button>}
          {['requested', 'readiness', 'scheduled'].includes(pc.stage) && <button className="btn" disabled={!allowed} onClick={() => setCancel(true)}>Cancel case</button>}
        </div>
      )}</Gate>
      {naFor && <ReasonModal title="Mark not applicable" onClose={() => setNaFor(null)} onSubmit={(v) => { const r = setChecklistItem(pc.id, naFor, 'na', v); if (!r.ok) return r.reason; setNaFor(null); return null; }} />}
      {cancel && <ReasonModal title="Cancel procedure" onClose={() => setCancel(false)} onSubmit={(v) => { const r = advanceProcedure(pc.id, 'cancelled', v); if (!r.ok) return r.reason; setCancel(false); return null; }} />}
    </section>
  );
}

/* ---------- Devices (S13, F19, F20, D14) ---------- */
const DISP: Record<NonNullable<Transmission['disposition']>, string> = { 'no-action': 'No action', 'contact-patient': 'Contact patient', 'book-clinic': 'Book clinic', escalate: 'Escalate to EP' };

export function DevicePanel({ patientId }: { patientId: string }) {
  const devices = useStore(useShallow((s) => s.devices.filter((d) => d.patientId === patientId)));
  const txs = useStore(useShallow((s) => s.transmissions.filter((t) => t.patientId === patientId)));
  const feeds = useStore((s) => s.feeds);
  const meds = useStore(useShallow((s) => s.medications.filter((m) => m.patientId === patientId && m.status === 'active')));
  const simulate = useStore((s) => s.simulateTransmission);
  const act = useAct();
  const [open, setOpen] = useState<string | null>(null);
  if (!devices.length) return null;
  return (
    <>
      {devices.map((dv) => {
        const feed = feeds.find((f) => f.id === dv.feedId);
        const lastDays = feed ? daysSince(feed.lastReceived) : null;
        const disconnected = lastDays !== null && lastDays > DEVICE_DISCONNECT_DAYS_PLACEHOLDER;
        const rows = txs.filter((t) => t.deviceId === dv.id).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
        return (
          <section className="panel" key={dv.id} aria-label="Implanted device">
            <div className="panel-head"><h3 style={{ margin: 0 }}>{dv.type}</h3>
              {disconnected ? <StatusChip status="warning" label={`Disconnected: no transmission for ${lastDays} d`} /> : <span className="small muted">Last transmission {feed ? fmtDateTime(feed.lastReceived) : 'unknown'}</span>}
            </div>
            <div className="small">{dv.manufacturer} · {dv.model} · serial <span className="mono">{dv.serial}</span> · implanted {fmtDate(dv.implantDate)} · leads {dv.leads.join(', ')}</div>
            <p className="xs muted">Disconnected after {DEVICE_DISCONNECT_DAYS_PLACEHOLDER} days without a transmission (placeholder; set by local protocol). Vendor priority is shown as received and not re-scored.</p>
            <DataTable caption="Transmissions" rows={rows} rowKey={(t) => t.id} empty={<EmptyState title="No transmissions" />} columns={[
              { key: 'r', header: 'Received', render: (t) => fmtDateTime(t.receivedAt), sortValue: (t) => t.receivedAt },
              { key: 'k', header: 'Type', render: (t) => <StatusChip status={t.kind === 'alert' ? 'warning' : 'neutral'} label={t.kind === 'alert' ? `Alert · vendor ${t.vendorPriority}` : 'Scheduled'} /> },
              { key: 's', header: 'Summary', render: (t) => <span className="small">{t.summary}</span> },
              { key: 'st', header: 'Review', render: (t) => t.status === 'new' ? <StatusChip status="open" label="New" /> : <span className="small">{DISP[t.disposition!]} · <UserName id={t.reviewedBy} /></span> },
              { key: 'a', header: '', render: (t) => <button className="btn btn-sm" onClick={() => setOpen(t.id)}>{t.status === 'new' ? 'Review' : 'View'}</button> },
            ]} />
            <div className="row demo-controls small"><span className="muted">Demo source messages:</span>
              <button className="btn btn-sm" onClick={() => act(simulate(dv.id, 'scheduled'), 'Scheduled transmission received')}>Scheduled</button>
              <button className="btn btn-sm" onClick={() => act(simulate(dv.id, 'alert'), 'Alert received')}>Alert</button>
              <button className="btn btn-sm" onClick={() => act(simulate(dv.id, 'scheduled', rows[0]?.id), 'Duplicate ignored (see audit log)')} disabled={!rows.length}>Duplicate of latest</button>
            </div>
          </section>
        );
      })}
      {open && <TransmissionDrawer id={open} context={meds.map((m) => m.medicine).join(', ')} onClose={() => setOpen(null)} />}
    </>
  );
}

function TransmissionDrawer({ id, context, onClose }: { id: string; context: string; onClose: () => void }) {
  const tx = useStore((s) => s.transmissions.find((t) => t.id === id))!;
  const conditions = useStore(useShallow((s) => s.conditions.filter((c) => c.patientId === tx.patientId && c.status === 'active').map((c) => c.label)));
  const review = useStore((s) => s.reviewTransmission);
  const act = useAct();
  const [disp, setDisp] = useState<NonNullable<Transmission['disposition']>>('no-action');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <Drawer title={`${tx.kind === 'alert' ? 'Device alert' : 'Scheduled transmission'} · ${fmtDateTime(tx.receivedAt)}`} onClose={onClose} footer={tx.status === 'new' ? (
      <Gate action="device.review">{(allowed, why) => <>{err && <span className="field-error" role="alert">{err}</span>}<span className="spacer" />
        {tx.kind === 'scheduled' && <button className="btn" disabled={!allowed} title={why} onClick={() => { if (act(review(tx.id, 'no-action'), 'Cleared: no action', setErr)) onClose(); }}>Clear: no action</button>}
        <button className="btn btn-primary" disabled={!allowed} title={why} onClick={() => { if (act(review(tx.id, disp, note), 'Review recorded', setErr)) onClose(); }}>Record review</button></>}</Gate>
    ) : undefined}>
      <div className="stack">
        <div className="small"><b>{tx.summary}</b> · vendor priority {tx.vendorPriority} (as received)</div>
        <table className="dt"><caption className="sr-only">Transmission items</caption><tbody>{tx.items.map((i) => <tr key={i.label}><td>{i.label}</td><td>{i.value}</td></tr>)}</tbody></table>
        <div className="callout small"><b>Context:</b> {conditions.join('; ') || 'No active problems'}. Active medicines: {context || 'none recorded'}.</div>
        {tx.status === 'new' ? (
          <>
            <div className="field"><label htmlFor="tx-d">Disposition</label><select id="tx-d" className="input" value={disp} onChange={(e) => setDisp(e.target.value as typeof disp)}>{Object.entries(DISP).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
            <div className="field"><label htmlFor="tx-n">Review note {tx.kind === 'alert' && <span className="req">*</span>}</label><textarea id="tx-n" className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
            <p className="xs muted">Routine scheduled transmissions can be cleared in one step. Alerts need a full review with a note.</p>
          </>
        ) : <div className="small">Reviewed by <UserName id={tx.reviewedBy} /> {fmtDateTime(tx.reviewedAt!)}: {DISP[tx.disposition!]}{tx.note && ` · ${tx.note}`}</div>}
      </div>
    </Drawer>
  );
}

/* ---------- Rehab (S14, F22, F23) ---------- */
const REHAB_NEXT: Partial<Record<RehabStage, RehabStage>> = { referred: 'intake', intake: 'active', active: 'completed' };

export function RehabPanel({ episodeId }: { episodeId: string }) {
  const re = useStore((s) => s.rehab.find((x) => x.id === episodeId))!;
  const { advanceRehab, recordRehabSession } = useStore(useShallow((s) => ({ advanceRehab: s.advanceRehab, recordRehabSession: s.recordRehabSession })));
  const act = useAct();
  const [planned, setPlanned] = useState('');
  const [missed, setMissed] = useState(false);
  const [stop, setStop] = useState<RehabStage | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const next = REHAB_NEXT[re.stage];
  const attended = re.sessions.filter((s) => s.attended).length;
  return (
    <section className="panel" aria-label="Cardiac rehabilitation">
      <div className="panel-head"><h3 style={{ margin: 0 }}>Cardiac rehabilitation</h3><StatusChip status={re.stage === 'completed' ? 'completed' : ['declined', 'withdrawn'].includes(re.stage) ? 'cancelled' : 'active'} label={re.stage} /></div>
      <div className="small">Sessions attended {attended}{re.sessionsPlanned ? ` of ${re.sessionsPlanned} planned` : ''} · missed {re.sessions.length - attended}</div>
      {re.stage === 'intake' && <p className="small">Record intake with <Link to={`/patients/${re.patientId}/assessment?form=F22`}>F22 Rehabilitation intake</Link>, then set the planned sessions.</p>}
      <Gate action="rehab.update">{(allowed, why) => (
        <div className="stack">
          {re.stage === 'intake' && <div className="field" style={{ maxWidth: 220 }}><label htmlFor="re-p">Planned sessions (clinician-set)</label><input id="re-p" className="input" inputMode="numeric" value={planned} onChange={(e) => setPlanned(e.target.value.replace(/\D/g, ''))} /></div>}
          <div className="row wrap">
            {next && <button className="btn btn-primary" disabled={!allowed} title={why} onClick={() => { setErr(null); act(advanceRehab(re.id, next, { sessionsPlanned: planned ? Number(planned) : undefined }), `Rehab ${next}`, setErr); }}>{next === 'intake' ? 'Start intake' : next === 'active' ? 'Start programme' : 'Mark completed'}</button>}
            {re.stage === 'active' && <>
              <button className="btn" disabled={!allowed} title={why} onClick={() => act(recordRehabSession(re.id, true), 'Session recorded')}>Record attended session</button>
              <button className="btn" disabled={!allowed} title={why} onClick={() => setMissed(true)}>Record missed session</button>
            </>}
            {['referred', 'intake'].includes(re.stage) && <button className="btn btn-ghost" disabled={!allowed} onClick={() => setStop('declined')}>Declined</button>}
            {['referred', 'intake', 'active'].includes(re.stage) && <button className="btn btn-ghost" disabled={!allowed} onClick={() => setStop('withdrawn')}>Withdrawn</button>}
          </div>
        </div>
      )}</Gate>
      {err && <div className="field-error" role="alert">{err}</div>}
      {re.sessions.length > 0 && <ul className="plain small">{re.sessions.map((s) => <li key={s.id}>{fmtDateTime(s.at)} · {s.attended ? 'attended' : `missed (${s.reason})`}</li>)}</ul>}
      {missed && <ReasonModal title="Missed session" label="Reason for non-attendance (or unknown)" onClose={() => setMissed(false)} onSubmit={(v) => { const r = recordRehabSession(re.id, false, v); if (!r.ok) return r.reason; setMissed(false); return null; }} />}
      {stop && <ReasonModal title={`Mark ${stop}`} onClose={() => setStop(null)} onSubmit={(v) => { const r = advanceRehab(re.id, stop, { reason: v }); if (!r.ok) return r.reason; setStop(null); return null; }} />}
    </section>
  );
}

/* ---------- Heart Team / MDT (S29, F27) ---------- */
export function MdtPanel({ caseId }: { caseId: string }) {
  const c = useStore((s) => s.mdtCases.find((x) => x.id === caseId))!;
  const reports = useStore(useShallow((s) => s.reports.filter((r) => c.evidence.includes(r.id))));
  const users = useStore((s) => s.users);
  const { listMdtCase, recordMdtDiscussion, signMdt } = useStore(useShallow((s) => ({ listMdtCase: s.listMdtCase, recordMdtDiscussion: s.recordMdtDiscussion, signMdt: s.signMdt })));
  const act = useAct();
  const [openRep, setOpenRep] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ participants: c.participants, options: c.options ?? '', preference: c.preference ?? '', decision: c.decision ?? '', dissent: c.dissent ?? '', ownerId: c.ownerId ?? '', reviewDate: c.reviewDate ? c.reviewDate.slice(0, 10) : '' });
  const clinicians = users.filter((u) => ['consultant', 'interventional', 'registrar', 'sonographer', 'nurse-practitioner', 'hf-nurse'].includes(u.role));
  const sorted = [...reports].sort((a, b) => a.issuedAt.localeCompare(b.issuedAt));
  return (
    <section className="panel" aria-label="Heart Team case">
      <div className="panel-head"><h3 style={{ margin: 0 }}>Heart Team case · meeting {fmtDate(c.meeting)}</h3><StatusChip status={c.status === 'signed' ? 'signed' : c.status === 'draft' ? 'draft' : 'active'} label={c.status} /></div>
      <p className="small"><b>Question:</b> {c.question}</p>
      <h4>Evidence pack</h4>
      <table className="dt"><caption className="sr-only">Evidence</caption>
        <thead><tr><th>Study</th><th>Date</th><th>Key value (as reported)</th><th>Method</th><th /></tr></thead>
        <tbody>{sorted.map((r) => <tr key={r.id}><td>{r.test} echo</td><td>{fmtDate(r.issuedAt)}</td><td>{r.items.map((i) => `${i.label} ${i.value ?? 'unknown'} ${i.unit}`).join('; ')}</td><td className="small">{r.conclusion?.match(/Method: ([^.]+)/)?.[1] ?? 'not stated'}</td><td><button className="btn btn-sm" onClick={() => setOpenRep(r.id)}>Open</button></td></tr>)}</tbody>
      </table>
      {sorted.length > 1 && (() => { const m = sorted.map((r) => r.conclusion?.match(/Method: ([^.]+)/)?.[1]); return <p className="xs muted">{m.every((x) => x && x === m[0]) ? `Same method across studies (${m[0]}); comparison is like-for-like.` : 'Methods differ between studies; compare with caution.'} Severity is as stated by the reporting cardiologist.</p>; })()}
      {c.status === 'draft' && <Gate action="plan.activate">{(allowed, why) => <button className="btn btn-primary" disabled={!allowed} title={why} onClick={() => act(listMdtCase(c.id), 'Listed for the meeting', setErr)}>List for meeting</button>}</Gate>}
      {(c.status === 'listed' || c.status === 'discussed') && !editing && <button className="btn" onClick={() => setEditing(true)}>{c.status === 'listed' ? 'Record discussion (F27)' : 'Edit discussion'}</button>}
      {editing && (
        <div className="stack">
          <fieldset className="checks"><legend>Participants <span className="req">*</span></legend>
            {clinicians.map((u) => <label key={u.id} className="check-row"><input type="checkbox" checked={f.participants.includes(u.id)} onChange={(e) => setF({ ...f, participants: e.target.checked ? [...f.participants, u.id] : f.participants.filter((p) => p !== u.id) })} /> {u.name} · {u.title}</label>)}
          </fieldset>
          {([['options', 'Options discussed'], ['preference', 'Patient preferences (or why not assessed)'], ['decision', 'Decision'], ['dissent', 'Dissent (optional)']] as const).map(([k, l]) => (
            <div className="field" key={k}><label htmlFor={`mdt-${k}`}>{l} {k !== 'dissent' && <span className="req">*</span>}</label><textarea id={`mdt-${k}`} className="input" rows={2} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
          ))}
          <div className="row wrap">
            <div className="field"><label htmlFor="mdt-o">Owner <span className="req">*</span></label><select id="mdt-o" className="input" value={f.ownerId} onChange={(e) => setF({ ...f, ownerId: e.target.value })}><option value="">Select…</option>{clinicians.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
            <div className="field"><label htmlFor="mdt-r">Review date <span className="req">*</span></label><input id="mdt-r" type="date" className="input" value={f.reviewDate} onChange={(e) => setF({ ...f, reviewDate: e.target.value })} /></div>
          </div>
          <div className="row"><button className="btn" onClick={() => setEditing(false)}>Cancel</button><button className="btn btn-primary" onClick={() => { setErr(null); if (act(recordMdtDiscussion(c.id, { ...f, reviewDate: f.reviewDate ? new Date(f.reviewDate).toISOString() : undefined }), 'Discussion recorded', setErr)) setEditing(false); }}>Save discussion</button></div>
        </div>
      )}
      {c.status !== 'draft' && c.status !== 'listed' && !editing && (
        <div className="small stack" style={{ gap: 4 }}>
          <div><b>Participants:</b> {c.participants.map((p) => users.find((u) => u.id === p)?.name).join(', ')}</div>
          <div><b>Options:</b> {c.options}</div><div><b>Patient preference:</b> {c.preference}</div><div><b>Decision:</b> {c.decision}</div>
          <div><b>Dissent:</b> {c.dissent || 'None recorded'}</div><div><b>Owner:</b> <UserName id={c.ownerId} /> · review {c.reviewDate && fmtDate(c.reviewDate)}</div>
          {c.status === 'signed' && <div className="callout-ok">Signed by <UserName id={c.signedBy} /> {fmtDateTime(c.signedAt!)}. Action task and GP letter draft created.</div>}
        </div>
      )}
      {c.status === 'discussed' && !editing && <Gate action="mdt.sign">{(allowed, why) => <button className="btn btn-primary" disabled={!allowed} title={why} onClick={() => act(signMdt(c.id), 'Heart Team decision signed', setErr)}>Sign decision (simulated)</button>}</Gate>}
      {err && <div className="field-error" role="alert">{err}</div>}
      {openRep && <ReportDrawer reportId={openRep} onClose={() => setOpenRep(null)} />}
    </section>
  );
}

/* ---------- Cardio-oncology (S15, F26) ---------- */
export function CardioOncPanel({ patientId }: { patientId: string }) {
  const exp = ONCOLOGY_EXPOSURE[patientId];
  const efReports = useStore(useShallow((s) => s.reports.filter((r) => r.patientId === patientId && r.items.some((i) => i.code === 'echo.ef'))));
  const efObs = useStore(useShallow((s) => s.observations.filter((o) => o.patientId === patientId && o.code === 'echo.ef')));
  const items = useStore(useShallow((s) => s.surveillance.filter((x) => x.patientId === patientId)));
  const plan = useStore((s) => s.plans.find((p) => p.patientId === patientId && p.templateId === 'tpl-co' && p.status === 'active'));
  const letters = useStore(useShallow((s) => s.communications.filter((c) => c.patientId === patientId && c.kind === 'specialist-letter')));
  const { addSurveillance, requestSurveillance, cancelSurveillance, draftLetter } = useStore(useShallow((s) => ({ addSurveillance: s.addSurveillance, requestSurveillance: s.requestSurveillance, cancelSurveillance: s.cancelSurveillance, draftLetter: s.draftLetter })));
  const act = useAct();
  const [adding, setAdding] = useState(false);
  const [test, setTest] = useState('D02');
  const [due, setDue] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [joint, setJoint] = useState(false);
  const [jointText, setJointText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  if (!exp && !plan) return null;
  const sorted = [...efReports].sort((a, b) => a.issuedAt.localeCompare(b.issuedAt));
  const base = sorted[0]; const last = sorted.at(-1);
  const ef = (r?: typeof base) => r?.items.find((i) => i.code === 'echo.ef')?.value;
  const method = (r?: typeof base) => r?.conclusion?.match(/Method: ([^.]+)/)?.[1];
  return (
    <section className="panel" aria-label="Cardio-oncology">
      <div className="panel-head"><h3 style={{ margin: 0 }}>Cardio-oncology surveillance</h3><span className="chip chip-neutral xs">Product release P1</span></div>
      {exp && <div className="callout small"><b>{exp.source}:</b> {exp.regimen}. Status: {exp.status}. Updated {fmtDate(exp.updated)} by {exp.oncologist}. Cardioveya never changes the oncology plan.</div>}
      {base && last && base !== last && (
        <div className="small">
          LVEF {ef(base)}% ({fmtDate(base.issuedAt)}) → <b>{ef(last)}%</b> ({fmtDate(last.issuedAt)}): {Math.abs((ef(base) ?? 0) - (ef(last) ?? 0))} percentage points {(ef(last) ?? 0) < (ef(base) ?? 0) ? 'lower' : 'higher'} than baseline.{' '}
          {method(base) && method(base) === method(last) ? <span className="chip chip-ok xs">Same method: {method(base)}</span> : <span className="chip chip-warn xs">Method differs or not stated</span>}
          <div className="xs muted">Descriptive comparison only. Interpretation and any action are clinical decisions made jointly with oncology.</div>
        </div>
      )}
      {efObs.length > 1 && <TrendChart title="LVEF" obs={efObs} height={120} />}
      <h4>Surveillance plan (intervals set by clinicians)</h4>
      <DataTable caption="Surveillance items" rows={items} rowKey={(x) => x.id} empty={<EmptyState title="No surveillance planned" />} columns={[
        { key: 't', header: 'Test', render: (x) => x.testLabel },
        { key: 'd', header: 'Due', render: (x) => fmtDate(x.due), sortValue: (x) => x.due },
        { key: 'b', header: 'Set by', render: (x) => <UserName id={x.setBy} /> },
        { key: 's', header: 'Status', render: (x) => <StatusChip status={x.status === 'cancelled' ? 'cancelled' : x.status === 'planned' ? 'open' : 'active'} label={x.status} /> },
        { key: 'a', header: '', render: (x) => x.status === 'planned' ? <span className="row" style={{ gap: 4 }}><button className="btn btn-sm" onClick={() => act(requestSurveillance(x.id), 'Investigation requested')}>Request now</button><button className="btn btn-sm btn-ghost" onClick={() => setCancelId(x.id)}>Cancel</button></span> : null },
      ]} />
      <div className="row wrap">
        <button className="btn" onClick={() => setAdding(true)}>Add surveillance item</button>
        <Link className="btn" to={`/patients/${patientId}/assessment?form=F26`}>F26 assessment</Link>
        <button className="btn" onClick={() => setJoint(true)}>Record joint decision for oncology</button>
      </div>
      {letters.length > 0 && <div className="small">Joint decision letters: {letters.map((l) => <span key={l.id}><StatusChip status={l.status} /> <Link to={`/patients/${patientId}/discharge`}>{l.subject}</Link> </span>)}</div>}
      {err && <div className="field-error" role="alert">{err}</div>}
      {adding && (
        <Modal title="Add surveillance item" onClose={() => setAdding(false)} footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={() => {
          const t = INVESTIGATION_CATALOGUE.find((x) => x.code === test)!;
          const r = addSurveillance({ patientId, planId: plan?.id ?? '', test, testLabel: t.label, due: due ? new Date(due).toISOString() : '' });
          if (!r.ok) setErr(r.reason); else { setAdding(false); setErr(null); }
        }}>Add</button></>}>
          <div className="field"><label htmlFor="sv-t">Test</label><select id="sv-t" className="input" value={test} onChange={(e) => setTest(e.target.value)}>{INVESTIGATION_CATALOGUE.map((x) => <option key={x.code} value={x.code}>{x.code} {x.label}</option>)}</select></div>
          <div className="field"><label htmlFor="sv-d">Due date (clinician-set) <span className="req">*</span></label><input id="sv-d" type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
      {cancelId && <ReasonModal title="Cancel surveillance item" onClose={() => setCancelId(null)} onSubmit={(v) => { const r = cancelSurveillance(cancelId, v); if (!r.ok) return r.reason; setCancelId(null); return null; }} />}
      {joint && (
        <Modal title="Joint decision for oncology" onClose={() => setJoint(false)} footer={<><button className="btn" onClick={() => setJoint(false)}>Cancel</button><button className="btn btn-primary" onClick={() => {
          const r = draftLetter({ patientId, kind: 'specialist-letter', to: exp?.oncologist ?? 'Oncology (demo)', subject: 'Cardio-oncology joint decision', body: jointText, relatedId: plan?.id });
          if (!r.ok) setErr(r.reason); else { setJoint(false); setErr(null); setJointText(''); }
        }}>Create draft</button></>}>
          <div className="field"><label htmlFor="jd">Joint decision and responsibilities <span className="req">*</span></label><textarea id="jd" className="input" rows={4} value={jointText} onChange={(e) => setJointText(e.target.value)} /></div>
          <p className="xs muted">The oncology plan is not changed by Cardioveya. Oncology acknowledgement is recorded when the (mock) reply arrives.</p>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
    </section>
  );
}

/* ---------- Remote monitoring (S24, F24) ---------- */
const ACTION_LABEL: Record<FeedReview['action'], string> = { 'no-action': 'No action', 'contacted-patient': 'Contacted patient', escalated: 'Escalated to clinician' };

export function MonitoringPanel({ patientId }: { patientId: string }) {
  const feeds = useStore(useShallow((s) => s.feeds.filter((f) => f.patientId === patientId)));
  const reviews = useStore(useShallow((s) => s.feedReviews.filter((r) => r.patientId === patientId)));
  const obs = useStore(useShallow((s) => s.observations.filter((o) => o.patientId === patientId && (o.source.system === 'home-device' || o.source.system === 'patient-portal'))));
  const reviewFeed = useStore((s) => s.reviewFeed);
  const act = useAct();
  const [review, setReview] = useState<string | null>(null);
  const [action, setAction] = useState<FeedReview['action']>('no-action');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  if (!feeds.length) return <section className="panel"><EmptyState title="No monitoring feeds for this patient" /></section>;
  const codes = [...new Set(obs.map((o) => o.code))];
  return (
    <section className="panel" aria-label="Remote monitoring">
      <div className="panel-head"><h3 style={{ margin: 0 }}>Remote monitoring</h3><span className="chip chip-neutral xs">Product scope P2</span></div>
      <div className="callout-warn small" role="note">Readings are reviewed during service hours (demo: weekdays 08:00–16:30). They are not monitored continuously. Patients are told to call emergency services for urgent symptoms.</div>
      <DataTable caption="Feeds" rows={feeds} rowKey={(f) => f.id} columns={[
        { key: 'l', header: 'Feed', render: (f) => f.label },
        { key: 'r', header: 'Last received', render: (f) => <span>{fmtDateTime(f.lastReceived)} {feedState(f.lastReceived, f.staleAfterHours) === 'stale' && <StatusChip status="warning" label={`No data ${daysSince(f.lastReceived)} d`} />}</span> },
        { key: 'w', header: 'Stale after', render: (f) => <span className="small">{f.staleAfterHours} h (placeholder)</span> },
        { key: 'v', header: 'Last review', render: (f) => { const r = reviews.filter((x) => x.feedId === f.id).sort((a, b) => b.at.localeCompare(a.at))[0]; return r ? <span className="small">{fmtDate(r.at)} · {ACTION_LABEL[r.action]} · <UserName id={r.by} /></span> : <span className="muted small">Never</span>; } },
        { key: 'a', header: '', render: (f) => <Gate action="monitoring.review">{(allowed, why) => <button className="btn btn-sm" disabled={!allowed} title={why} onClick={() => { setReview(f.id); setAction('no-action'); setNote(''); setErr(null); }}>Review</button>}</Gate> },
      ]} />
      <div className="grid-2">{codes.map((c) => <TrendChart key={c} title={obs.find((o) => o.code === c)!.label} obs={obs.filter((o) => o.code === c)} height={120} />)}</div>
      <p className="xs muted">Patient-entered readings: <Link to={`/patients/${patientId}/assessment?form=F24`}>F24 home monitoring</Link>. Missing days appear as gaps; no values are interpolated.</p>
      {review && (
        <Modal title="Review home readings" onClose={() => setReview(null)} footer={<><button className="btn" onClick={() => setReview(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { if (act(reviewFeed(review, action, note), 'Review recorded', setErr)) setReview(null); }}>Record</button></>}>
          <div className="field"><label htmlFor="fv-a">Action</label><select id="fv-a" className="input" value={action} onChange={(e) => setAction(e.target.value as FeedReview['action'])}>{Object.entries(ACTION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div className="field"><label htmlFor="fv-n">Note {action !== 'no-action' && <span className="req">*</span>}</label><textarea id="fv-n" className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
    </section>
  );
}
