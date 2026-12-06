import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Sparkles } from 'lucide-react';
import { useStore, useCurrentUser } from '../store/store';
import type { Referral } from '../domain/types';
import type { ReferralAction } from '../store/clinical';
import { REFERRAL_EXTRACTIONS } from '../data/aiFixtures';
import { can } from '../domain/permissions';
import { fmtDate, fmtDateTime } from '../domain/format';
import { DataTable, Drawer, EmptyState, StatusChip, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';

// S02 referral inbox + triage drawer (REF-01, F01) with simulated AI extraction (evidence spans).
export function Referrals() {
  const [params, setParams] = useSearchParams();
  const state = params.get('state') ?? 'open';
  const referrals = useStore((s) => s.referrals);
  const patients = useStore((s) => s.patients);
  const [openId, setOpenId] = useState<string | null>(params.get('id'));
  const rows = useMemo(() => referrals.filter((r) => state === 'all' || (state === 'open' ? ['received', 'triage', 'info-requested', 'accepted'].includes(r.state) : r.state === state)), [referrals, state]);
  const patient = (id: string) => patients.find((p) => p.id === id)!;
  return (
    <div className="page">
      <div className="page-title">
        <h1>Referrals</h1>
        <label className="sr-only" htmlFor="rf-state">State</label>
        <select id="rf-state" className="select" value={state} onChange={(e) => { const p = new URLSearchParams(params); p.set('state', e.target.value); setParams(p, { replace: true }); }}>
          <option value="open">Open (received, triage, info requested, accepted)</option><option value="received">Received</option><option value="triage">Triage</option><option value="accepted">Accepted</option><option value="booked">Booked</option><option value="declined">Declined</option><option value="redirected">Redirected</option><option value="all">All</option>
        </select>
        <span className="small muted">{rows.length} referrals · waiting time counts from received date</span>
      </div>
      <section className="panel">
        <DataTable caption="Referrals" rows={rows} rowKey={(r) => r.id} empty={<EmptyState title="No referrals in this state" />} columns={[
          { key: 'id', header: 'Ref', render: (r) => <span className="mono small">{r.id.toUpperCase()}</span> },
          { key: 'p', header: 'Patient', render: (r) => <>{patient(r.patientId).familyName.toUpperCase()}, {patient(r.patientId).givenName}<div className="xs muted">{patient(r.patientId).demoId}</div></>, sortValue: (r) => patient(r.patientId).familyName },
          { key: 'reason', header: 'Indication', render: (r) => r.reason },
          { key: 'src', header: 'Source', render: (r) => <span className="small">{r.source}</span> },
          { key: 'u', header: 'Priority', render: (r) => <>{r.urgencyAssigned ? <StatusChip status={r.urgencyAssigned} label={`Assigned: ${r.urgencyAssigned}`} /> : <StatusChip status="routine" label={`Requested: ${r.urgencyRequested}`} />}</>, sortValue: (r) => ['urgent', 'soon', 'routine'].indexOf(r.urgencyAssigned ?? r.urgencyRequested) },
          { key: 'rcv', header: 'Received', render: (r) => <>{fmtDate(r.received)}<div className="xs muted">{Math.floor((Date.now() - new Date(r.received).getTime()) / 864e5)} d waiting</div></>, sortValue: (r) => r.received },
          { key: 'o', header: 'Owner', render: (r) => (r.ownerId ? <UserName id={r.ownerId} /> : <span className="muted small">Unassigned</span>) },
          { key: 's', header: 'State', render: (r) => <StatusChip status={r.state} />, sortValue: (r) => r.state },
          { key: 'a', header: '', render: (r) => <button className="btn btn-sm" onClick={() => setOpenId(r.id)}>Open</button> },
        ]} />
      </section>
      {openId && <ReferralDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function ReferralDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const r = useStore((s) => s.referrals.find((x) => x.id === id))!;
  const p = useStore((s) => s.patients.find((x) => x.id === r.patientId))!;
  const users = useStore((s) => s.users);
  const act = useStore((s) => s.actOnReferral);
  const decideAI = useStore((s) => s.decideAI);
  const aiDecision = useStore((s) => s.aiDecisions);
  const user = useCurrentUser();
  const toast = useToast();
  const [urgency, setUrgency] = useState<Referral['urgencyAssigned']>(r.urgencyAssigned);
  const [owner, setOwner] = useState(r.ownerId ?? 'u-walker');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const ex = REFERRAL_EXTRACTIONS.find((e) => e.referralId === id);
  const [fieldDecisions, setFieldDecisions] = useState<Record<string, 'accepted' | 'rejected'>>({});
  const clinical = can(user.role, 'referral.triage');

  const run = (a: ReferralAction) => {
    const res = act(id, a, { urgency, ownerId: owner, reason });
    if (!res.ok) { setErr(res.reason); return; }
    setErr(null); setReason('');
    toast(`Referral ${a === 'info-requested' ? 'information requested' : a}`);
  };

  const highlight = (letter: string) => {
    if (!ex) return letter;
    const quotes = ex.fields.map((f) => f.quote).filter(Boolean);
    const parts: (string | { q: string })[] = [];
    let rest = letter;
    while (rest) {
      const hits = quotes.map((q) => ({ q, i: rest.indexOf(q) })).filter((h) => h.i >= 0).sort((a, b) => a.i - b.i);
      if (!hits.length) { parts.push(rest); break; }
      const h = hits[0];
      parts.push(rest.slice(0, h.i), { q: h.q });
      rest = rest.slice(h.i + h.q.length);
    }
    return parts.map((x, i) => (typeof x === 'string' ? x : <mark key={i} style={{ background: 'var(--ai-bg)', outline: '1px solid var(--ai-border)' }}>{x.q}</mark>));
  };

  const allDecided = ex && ex.fields.every((f) => fieldDecisions[f.field]);
  const finishReview = () => {
    if (!ex) return;
    const accepted = ex.fields.filter((f) => fieldDecisions[f.field] === 'accepted').map((f) => f.label);
    const rejected = ex.fields.filter((f) => fieldDecisions[f.field] === 'rejected').map((f) => f.label);
    const res = decideAI(ex.fixtureId, r.patientId, rejected.length === ex.fields.length ? { status: 'rejected', reason: 'All extracted fields rejected' } : { status: rejected.length ? 'edited-accepted' : 'accepted', editedText: `Accepted: ${accepted.join(', ')}${rejected.length ? `; rejected: ${rejected.join(', ')}` : ''}` });
    if (!res.ok) { setErr(res.reason); return; }
    toast('Extraction review recorded');
  };

  return (
    <Drawer title={`Referral ${r.id.toUpperCase()} · ${p.familyName.toUpperCase()}, ${p.givenName}`} onClose={onClose}>
      <div className="row wrap"><StatusChip status={r.state} /><span className="small muted">Received {fmtDateTime(r.received)} from {r.source}</span><Link to={`/patients/${p.id}/overview`} className="small">Open record</Link></div>
      <p style={{ margin: 0 }}><b>Reason:</b> {r.reason}</p>

      {ex && (
        <section className="ai-panel" aria-label="Referral extraction">
          <div className="row" style={{ justifyContent: 'space-between' }}><h2 className="row"><Sparkles size={15} aria-hidden /> Extracted fields</h2><span className="chip chip-ai">Simulated AI · {aiDecision[ex.fixtureId]?.status.replace('-', ' ') ?? 'draft'}</span></div>
          <div className="small" style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 6, padding: 8, lineHeight: 1.6 }} aria-label="Source referral letter">{highlight(ex.letter)}</div>
          <table className="dt"><caption className="sr-only">Extracted fields</caption><tbody>
            {ex.fields.map((f) => (
              <tr key={f.field}>
                <td><b className="small">{f.label}</b><div>{f.value}</div>{f.quote ? <div className="xs muted">Evidence: “{f.quote}”</div> : <div className="xs muted">No evidence in letter</div>}</td>
                <td>{f.confidence === 'uncertain' && <StatusChip status="review" label="Uncertain" />}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {aiDecision[ex.fixtureId] ? <span className="small muted">{fieldDecisions[f.field] ?? 'recorded'}</span> : <>
                    <button className="btn btn-sm" aria-pressed={fieldDecisions[f.field] === 'accepted'} onClick={() => setFieldDecisions((d) => ({ ...d, [f.field]: 'accepted' }))}>Accept</button>{' '}
                    <button className="btn btn-sm" aria-pressed={fieldDecisions[f.field] === 'rejected'} onClick={() => setFieldDecisions((d) => ({ ...d, [f.field]: 'rejected' }))}>Reject</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody></table>
          {!aiDecision[ex.fixtureId] && <button className="btn btn-sm btn-primary" disabled={!allDecided} onClick={finishReview} title={allDecided ? undefined : 'Accept or reject every field first'}>Record extraction review</button>}
          <p className="xs muted" style={{ margin: 0 }}>Triage staff verify each field. Accepted fields are recorded with AI provenance; nothing changes the triage decision automatically.</p>
        </section>
      )}

      <section className="stack">
        <h3>Triage</h3>
        <div className="row wrap">
          <div className="field"><label htmlFor="urg">Assigned urgency</label>
            <select id="urg" className="input" value={urgency ?? ''} onChange={(e) => setUrgency((e.target.value || undefined) as Referral['urgencyAssigned'])} disabled={!clinical}>
              <option value="">Not assigned</option><option value="routine">Routine</option><option value="soon">Soon</option><option value="urgent">Urgent</option>
            </select></div>
          <div className="field"><label htmlFor="own">Owner</label>
            <select id="own" className="input" value={owner} onChange={(e) => setOwner(e.target.value)}>
              {users.filter((u) => ['consultant', 'registrar', 'hf-nurse', 'nurse-practitioner'].includes(u.role)).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select></div>
        </div>
        <div className="field"><label htmlFor="rsn">Reason or message (required to decline, redirect or request information)</label><textarea id="rsn" className="input" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        {err && <div className="field-error" role="alert">{err}</div>}
        <div className="row wrap">
          <button className="btn btn-primary" onClick={() => run('accept')} disabled={!clinical} title={clinical ? undefined : 'Clinical triage roles only'}>Accept</button>
          <button className="btn" onClick={() => run('info-requested')}>Request information</button>
          <button className="btn" onClick={() => run('triage')}>Route to triage</button>
          <button className="btn" onClick={() => run('redirect')} disabled={!clinical}>Redirect</button>
          <button className="btn" onClick={() => run('decline')} disabled={!clinical}>Decline</button>
          <button className="btn" onClick={() => run('book')}>Mark booked</button>
        </div>
        {!clinical && <p className="small muted" style={{ margin: 0 }}>As {user.title.toLowerCase()} you can route, request information and book. Clinical decisions need a triage clinician.</p>}
      </section>
      <section className="stack"><h3>History</h3>
        <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>{r.history.map((h, i) => <li key={i}>{fmtDateTime(h.at)} · {h.action} · <UserName id={h.by === 'system' ? undefined : h.by} />{h.reason ? ` · ${h.reason}` : ''}</li>)}</ol>
      </section>
    </Drawer>
  );
}
