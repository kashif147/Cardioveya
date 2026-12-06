import { useState } from 'react';
import { useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import type { CarePlan, Coded } from '../domain/types';
import { can, denialReason } from '../domain/permissions';
import { fmtDate } from '../domain/format';
import { DataTable, EmptyState, Modal, StatusChip, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { DueCell } from './PatientOverview';

/* Demo value set for the problem list. Codes given in the PRD are unflagged; all others are DEMO concepts. */
export const CONDITION_VALUE_SET: (Coded & { label: string })[] = [
  { system: 'SNOMED', code: '84114007', display: 'Heart failure', label: 'Heart failure', demo: false },
  { system: 'SNOMED', code: '49436004', display: 'Atrial fibrillation', label: 'Atrial fibrillation', demo: false },
  { system: 'SNOMED', code: '22298006', display: 'Myocardial infarction', label: 'Myocardial infarction', demo: false },
  { system: 'SNOMED', code: 'DEMO-HTN', display: 'Hypertension', label: 'Hypertension', demo: true },
  { system: 'SNOMED', code: 'DEMO-CKD', display: 'Chronic kidney disease', label: 'Chronic kidney disease', demo: true },
  { system: 'SNOMED', code: 'DEMO-AS', display: 'Aortic valve stenosis', label: 'Aortic valve disease', demo: true },
  { system: 'SNOMED', code: 'DEMO-LIPID', display: 'Dyslipidaemia', label: 'Dyslipidaemia', demo: true },
];

/* ---------- S44 Problem list ---------- */
export function PatientProblems() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const conditions = useStore(useShallow((s) => s.conditions.filter((c) => c.patientId === id)));
  const addCondition = useStore((s) => s.addCondition);
  const resolveCondition = useStore((s) => s.resolveCondition);
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [certainty, setCertainty] = useState<'confirmed' | 'provisional'>('provisional');
  const [onset, setOnset] = useState('');
  const [resolving, setResolving] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const canEdit = can(user.role, 'assessment.sign');

  const add = () => {
    const vs = CONDITION_VALUE_SET.find((c) => c.code === code);
    const r = addCondition(id, { label: vs?.label ?? '', code: vs ? { system: vs.system, code: vs.code, display: vs.display, demo: vs.demo } : { system: 'SNOMED', code: '', display: '', demo: true }, certainty, onset: onset ? new Date(onset).toISOString() : new Date().toISOString() });
    if (!r.ok) { setErr(r.reason); return; }
    setAdding(false); setCode(''); setErr(null); toast('Problem added');
  };

  return (
    <div className="page">
      <div className="page-title"><h2>Problem list</h2><span className="spacer" />
        <button className="btn btn-primary" onClick={() => { setAdding(true); setErr(null); }} disabled={!canEdit} title={canEdit ? undefined : denialReason(user.role, 'assessment.sign')!}>Add problem</button>
      </div>
      <section className="panel">
        <DataTable caption="Problems" rows={[...conditions].sort((a, b) => a.status.localeCompare(b.status))} rowKey={(c) => c.id} empty={<EmptyState title="No problems recorded" />} columns={[
          { key: 'l', header: 'Condition', render: (c) => <b>{c.label}</b> },
          { key: 'c', header: 'Code', render: (c) => <span className="mono small">SCT {c.code.code} {c.code.demo && <span className="chip chip-neutral xs" title="Demonstration concept; verify against current edition">DEMO</span>}</span> },
          { key: 'o', header: 'Onset', render: (c) => fmtDate(c.onset), sortValue: (c) => c.onset },
          { key: 's', header: 'Status', render: (c) => <StatusChip status={c.status === 'resolved' ? 'completed' : 'active'} label={`${c.status} · ${c.certainty}`} /> },
          { key: 'src', header: 'Owner', render: (c) => <span className="small"><UserName id={c.owner.startsWith('u-') ? c.owner : undefined} />{!c.owner.startsWith('u-') && c.owner}</span> },
          { key: 'a', header: '', render: (c) => c.status === 'active' && canEdit ? <button className="btn btn-sm" onClick={() => { setResolving(c.id); setReason(''); setErr(null); }}>Resolve</button> : null },
        ]} />
        <p className="xs muted">Resolved problems stay in the history. Severity is recorded separately from diagnosis.</p>
      </section>
      {adding && (
        <Modal title="Add problem" onClose={() => setAdding(false)} footer={<><button className="btn" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-primary" onClick={add}>Add</button></>}>
          <div className="field"><label htmlFor="pc">Condition (coded)</label>
            <select id="pc" className="input" value={code} onChange={(e) => setCode(e.target.value)}>
              <option value="">Select…</option>
              {CONDITION_VALUE_SET.map((c) => <option key={c.code} value={c.code}>{c.label} · SCT {c.code}{c.demo ? ' (DEMO)' : ''}</option>)}
            </select>
            <span className="xs muted">Demo value set. Codes marked DEMO must be verified against the current national edition.</span></div>
          <div className="row wrap">
            <div className="field"><label htmlFor="pcert">Certainty</label><select id="pcert" className="input" value={certainty} onChange={(e) => setCertainty(e.target.value as 'confirmed' | 'provisional')}><option value="provisional">Provisional</option><option value="confirmed">Confirmed</option></select></div>
            <div className="field"><label htmlFor="pon">Onset (if known)</label><input id="pon" type="date" className="input" value={onset} onChange={(e) => setOnset(e.target.value)} /></div>
          </div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
      {resolving && (
        <Modal title="Resolve problem" onClose={() => setResolving(null)} footer={<><button className="btn" onClick={() => setResolving(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { const r = resolveCondition(resolving, reason); if (!r.ok) setErr(r.reason); else { setResolving(null); toast('Problem resolved'); } }}>Resolve</button></>}>
          <div className="field"><label htmlFor="rr">Reason <span className="req">*</span></label><input id="rr" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
    </div>
  );
}

/* ---------- S06 Concurrent care plans ---------- */
export function PatientPlans() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const plans = useStore(useShallow((s) => s.plans.filter((p) => p.patientId === id)));
  const tasks = useStore(useShallow((s) => s.tasks.filter((t) => t.patientId === id)));
  const conditions = useStore(useShallow((s) => s.conditions.filter((c) => c.patientId === id && c.status === 'active')));
  const [activating, setActivating] = useState(false);
  const canActivate = can(user.role, 'plan.activate');
  return (
    <div className="page">
      <div className="page-title"><h2>Care plans · {plans.filter((p) => p.status === 'active').length} active</h2><span className="spacer" />
        <button className="btn btn-primary" onClick={() => setActivating(true)} disabled={!canActivate} title={canActivate ? undefined : denialReason(user.role, 'plan.activate')!}>Activate plan</button>
      </div>
      {!canActivate && <p className="small muted" style={{ margin: 0 }}>{denialReason(user.role, 'plan.activate')}</p>}
      {plans.length === 0 && <EmptyState title="No care plans">Activate a plan from a published template.</EmptyState>}
      <div className="grid-2">
        {plans.map((p) => <PlanCard key={p.id} plan={p} tasks={tasks.filter((t) => t.planIds.includes(p.id))} conditions={conditions} />)}
      </div>
      {activating && <ActivatePlanModal patientId={id} onClose={() => setActivating(false)} />}
    </div>
  );
}

function PlanCard({ plan, tasks, conditions }: { plan: CarePlan; tasks: ReturnType<typeof useStore.getState>['tasks']; conditions: ReturnType<typeof useStore.getState>['conditions'] }) {
  const addGoal = useStore((s) => s.addGoal);
  const setGoalStatus = useStore((s) => s.setGoalStatus);
  const changePlanStatus = useStore((s) => s.changePlanStatus);
  const toast = useToast();
  const [goal, setGoal] = useState('');
  const [statusChange, setStatusChange] = useState<CarePlan['status'] | null>(null);
  const [goalChange, setGoalChange] = useState<{ id: string; status: 'achieved' | 'changed' } | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const color = `var(--lane-${plan.lane % 6})`;
  const open = tasks.filter((t) => t.status !== 'completed');
  return (
    <section className="panel" style={{ borderTop: `3px solid ${color}` }} aria-label={`${plan.title} plan`}>
      <div className="panel-head">
        <h2 style={{ color }}>{plan.title} <span className="small muted">template v{plan.templateVersion} (pinned)</span></h2>
        <StatusChip status={plan.status} />
      </div>
      <div className="small muted">Started {fmtDate(plan.start)} · owner <UserName id={plan.owner} /> · next review {plan.nextReview ? fmtDate(plan.nextReview) : 'not set'}</div>
      <div className="small">Conditions: {plan.conditionIds.map((c) => conditions.find((x) => x.id === c)?.label ?? 'resolved condition').join(', ')}</div>
      <h3 style={{ marginTop: 10 }}>Goals (clinician-agreed)</h3>
      <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
        {plan.goals.map((g) => (
          <li key={g.id} style={{ marginBottom: 4 }}>
            <span style={g.status !== 'active' ? { textDecoration: g.status === 'changed' ? 'line-through' : undefined } : undefined}>{g.text}</span>{' '}
            {g.status !== 'active' ? <StatusChip status={g.status === 'achieved' ? 'completed' : 'superseded'} label={g.status} /> : plan.status === 'active' && <>
              <button className="btn btn-sm btn-ghost" onClick={() => { setGoalChange({ id: g.id, status: 'achieved' }); setReason(''); setErr(null); }}>Achieved</button>
              <button className="btn btn-sm btn-ghost" onClick={() => { setGoalChange({ id: g.id, status: 'changed' }); setReason(''); setErr(null); }}>Changed</button>
            </>}
            <div className="xs muted">Set by <UserName id={g.setBy} /> · {fmtDate(g.at)}</div>
          </li>
        ))}
        {!plan.goals.length && <li className="muted small">No goals recorded</li>}
      </ul>
      {plan.status === 'active' && (
        <div className="row">
          <label className="sr-only" htmlFor={`goal-${plan.id}`}>New goal</label>
          <input id={`goal-${plan.id}`} className="input" style={{ flex: 1 }} placeholder="Add goal as agreed with the patient" value={goal} onChange={(e) => setGoal(e.target.value)} />
          <button className="btn btn-sm" onClick={() => { const r = addGoal(plan.id, goal); if (!r.ok) toast(r.reason, true); else { setGoal(''); toast('Goal added'); } }}>Add</button>
        </div>
      )}
      <h3 style={{ marginTop: 10 }}>Open tasks · {open.length}</h3>
      <DataTable caption={`${plan.title} tasks`} rows={open} rowKey={(t) => t.id} empty={<p className="small muted">No open tasks.</p>} columns={[
        { key: 't', header: 'Task', render: (t) => <>{t.title}{t.planIds.length > 1 && <div className="xs muted">Shared with {t.planIds.length - 1} other plan(s)</div>}</> },
        { key: 'o', header: 'Owner', render: (t) => <UserName id={t.ownerId} /> },
        { key: 'd', header: 'Due', render: (t) => <DueCell due={t.due} /> },
      ]} />
      {plan.status === 'active' || plan.status === 'paused' ? (
        <div className="row" style={{ marginTop: 8 }}>
          {plan.status === 'active' ? <button className="btn btn-sm" onClick={() => { setStatusChange('paused'); setReason(''); setErr(null); }}>Pause</button> : <button className="btn btn-sm" onClick={() => { setStatusChange('active'); setReason(''); setErr(null); }}>Resume</button>}
          <button className="btn btn-sm" onClick={() => { setStatusChange('completed'); setReason(''); setErr(null); }}>Complete</button>
          <button className="btn btn-sm" onClick={() => { setStatusChange('closed'); setReason(''); setErr(null); }}>Close</button>
        </div>
      ) : null}
      {(statusChange || goalChange) && (
        <Modal title={statusChange ? `Plan: ${statusChange}` : `Goal ${goalChange!.status}`} onClose={() => { setStatusChange(null); setGoalChange(null); }}
          footer={<><button className="btn" onClick={() => { setStatusChange(null); setGoalChange(null); }}>Cancel</button><button className="btn btn-primary" onClick={() => {
            const r = statusChange ? changePlanStatus(plan.id, statusChange, reason) : setGoalStatus(plan.id, goalChange!.id, goalChange!.status, reason);
            if (!r.ok) { setErr(r.reason); return; }
            setStatusChange(null); setGoalChange(null); toast('Recorded');
          }}>Confirm</button></>}>
          <div className="field"><label htmlFor="psr">Reason <span className="req">*</span></label><input id="psr" className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          {err && <div className="field-error" role="alert">{err}</div>}
        </Modal>
      )}
    </section>
  );
}

function ActivatePlanModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const templates = useStore((s) => s.planTemplates);
  const conditions = useStore(useShallow((s) => s.conditions.filter((c) => c.patientId === patientId && c.status === 'active')));
  const activatePlan = useStore((s) => s.activatePlan);
  const toast = useToast();
  const published = templates.filter((t) => t.status === 'published');
  const [tplKey, setTplKey] = useState('');
  const tpl = published.find((t) => `${t.templateId}@${t.version}` === tplKey);
  const [conds, setConds] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [review, setReview] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const draftNewer = tpl && templates.find((t) => t.templateId === tpl.templateId && t.status === 'draft');
  return (
    <Modal title="Activate care plan" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => {
      if (!tpl) { setErr('Choose a template'); return; }
      const r = activatePlan({ patientId, templateId: tpl.templateId, version: tpl.version, conditionIds: conds, goals, nextReview: review ? new Date(review).toISOString() : undefined });
      if (!r.ok) { setErr(r.reason); return; }
      toast(`${tpl.title} plan activated`); onClose();
    }}>Activate</button></>}>
      <div className="field"><label htmlFor="tpl">Template (published versions only)</label>
        <select id="tpl" className="input" value={tplKey} onChange={(e) => { setTplKey(e.target.value); const t = published.find((x) => `${x.templateId}@${x.version}` === e.target.value); setGoals(t ? t.goalPrompts.map(() => '') : []); setConds(conditions.filter((c) => t && c.code.display.toLowerCase().includes(t.conditionHint.toLowerCase())).map((c) => c.id)); }}>
          <option value="">Select…</option>
          {published.map((t) => <option key={t.templateId + t.version} value={`${t.templateId}@${t.version}`}>{t.title} · v{t.version}</option>)}
        </select>
        {draftNewer && <span className="xs muted">A draft v{draftNewer.version} exists but is not approved; v{tpl!.version} will be pinned to this plan.</span>}
      </div>
      {tpl && <>
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}><legend className="label" style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}>Linked conditions (clinician choice)</legend>
          {conditions.map((c) => <label key={c.id} className="row small"><input type="checkbox" checked={conds.includes(c.id)} onChange={(e) => setConds((x) => (e.target.checked ? [...x, c.id] : x.filter((y) => y !== c.id)))} /> {c.label}</label>)}
          {!conditions.length && <span className="small muted">No active problems. Add one in Problems first.</span>}
        </fieldset>
        {tpl.goalPrompts.map((g, i) => (
          <div key={g} className="field"><label htmlFor={`gp${i}`}>{g}</label><input id={`gp${i}`} className="input" placeholder="Clinician enters the goal; nothing is pre-filled" value={goals[i] ?? ''} onChange={(e) => setGoals((x) => x.map((y, j) => (j === i ? e.target.value : y)))} /></div>
        ))}
        <div className="field"><label htmlFor="nrv">Next review (clinician-set)</label><input id="nrv" type="date" className="input" value={review} onChange={(e) => setReview(e.target.value)} /></div>
        <div className="small"><b>Tasks created:</b> {tpl.defaultTasks.map((t) => t.title).join('; ') || 'none'}. Tasks already open with the same title are linked, not duplicated.</div>
      </>}
      {err && <div className="field-error" role="alert">{err}</div>}
    </Modal>
  );
}
