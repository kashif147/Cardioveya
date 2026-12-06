import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useStore, useCurrentUser } from '../store/store';
import type { Task, TaskStatus } from '../domain/types';
import { fmtDate } from '../domain/format';
import { DataTable, EmptyState, Modal, StatusChip, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { DueCell } from './PatientOverview';

// S11 worklists: shared queues; assign, acknowledge, defer with reason, complete, escalate (PLN-04).
export function Worklists() {
  const [params, setParams] = useSearchParams();
  const scope = params.get('scope') ?? 'mine';
  const status = params.get('status') ?? 'open';
  const user = useCurrentUser();
  const tasks = useStore((s) => s.tasks);
  const patients = useStore((s) => s.patients);
  const plans = useStore((s) => s.plans);
  const updateTask = useStore((s) => s.updateTask);
  const toast = useToast();
  const [reasonFor, setReasonFor] = useState<{ task: Task; next: TaskStatus } | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const rows = useMemo(() => tasks.filter((t) =>
    (scope === 'all' || t.ownerId === user.id) &&
    (status === 'all' || (status === 'open' ? t.status !== 'completed' : t.status === status))), [tasks, scope, status, user.id]);

  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }); };
  const act = (t: Task, next: TaskStatus, why?: string) => {
    const r = updateTask(t.id, next, why);
    if (!r.ok) { if (reasonFor) setErr(r.reason); else toast(r.reason, true); return false; }
    toast(`Task ${next}: ${t.title}`);
    return true;
  };
  const patient = (id: string) => patients.find((p) => p.id === id)!;

  return (
    <div className="page">
      <div className="page-title">
        <h1>Worklists</h1>
        <div className="row" role="group" aria-label="Scope">
          {[['mine', 'My tasks'], ['all', 'All team tasks']].map(([v, l]) => <button key={v} className="btn btn-sm" aria-pressed={scope === v} style={scope === v ? { borderColor: 'var(--accent)', background: 'var(--accent-weak)' } : undefined} onClick={() => set('scope', v)}>{l}</button>)}
        </div>
        <label className="sr-only" htmlFor="wl-status">Status</label>
        <select id="wl-status" className="select" value={status} onChange={(e) => set('status', e.target.value)}>
          <option value="open">Open (not completed)</option><option value="assigned">Assigned</option><option value="acknowledged">Acknowledged</option><option value="deferred">Deferred</option><option value="escalated">Escalated</option><option value="completed">Completed</option><option value="all">All</option>
        </select>
        <span className="small muted">{rows.length} tasks · overdue is computed from the due date</span>
      </div>
      <section className="panel">
        <DataTable
          caption="Tasks"
          rows={rows}
          rowKey={(t) => t.id}
          empty={<EmptyState title={scope === 'mine' ? 'No tasks assigned to you' : 'No tasks match'}>Try "All team tasks" or another status.</EmptyState>}
          columns={[
            { key: 'p', header: 'Patient', render: (t) => <Link to={`/patients/${t.patientId}/overview`}>{patient(t.patientId).familyName.toUpperCase()}, {patient(t.patientId).givenName}<div className="xs muted">{patient(t.patientId).demoId}</div></Link>, sortValue: (t) => patient(t.patientId).familyName },
            { key: 't', header: 'Task', render: (t) => <>{t.title}<div className="xs muted">{t.planIds.map((id) => plans.find((p) => p.id === id)?.title).join(' · ')}{t.planIds.length > 1 ? ' (shared)' : ''}</div></>, sortValue: (t) => t.title },
            { key: 'pr', header: 'Priority', render: (t) => <StatusChip status={t.priority} />, sortValue: (t) => ['urgent', 'soon', 'routine'].indexOf(t.priority) },
            { key: 'o', header: 'Owner', render: (t) => <UserName id={t.ownerId} />, sortValue: (t) => t.ownerId },
            { key: 'd', header: 'Due', render: (t) => (t.status === 'completed' ? fmtDate(t.due) : <DueCell due={t.due} />), sortValue: (t) => t.due },
            { key: 's', header: 'Status', render: (t) => <StatusChip status={t.status} />, sortValue: (t) => t.status },
            { key: 'a', header: 'Actions', render: (t) => t.status === 'completed' ? <span className="small muted">Done</span> : (
              <div className="row wrap">
                {t.status !== 'acknowledged' && <button className="btn btn-sm" onClick={() => act(t, 'acknowledged')}>Acknowledge</button>}
                <button className="btn btn-sm" onClick={() => act(t, 'completed')}>Complete</button>
                <button className="btn btn-sm" onClick={() => { setReasonFor({ task: t, next: 'deferred' }); setReason(''); setErr(null); }}>Defer</button>
                {t.status !== 'escalated' && <button className="btn btn-sm" onClick={() => { setReasonFor({ task: t, next: 'escalated' }); setReason(''); setErr(null); }}>Escalate</button>}
              </div>
            ) },
          ]}
        />
      </section>
      {reasonFor && (
        <Modal
          title={`${reasonFor.next === 'deferred' ? 'Defer' : 'Escalate'} task`}
          onClose={() => setReasonFor(null)}
          footer={<>
            <button className="btn" onClick={() => setReasonFor(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => { if (act(reasonFor.task, reasonFor.next, reason)) setReasonFor(null); }}>{reasonFor.next === 'deferred' ? 'Defer' : 'Escalate'}</button>
          </>}
        >
          <p style={{ margin: 0 }}>{reasonFor.task.title}</p>
          <div className="field">
            <label htmlFor="why">Reason <span className="req">*</span></label>
            <textarea id="why" className="input" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!err} aria-describedby={err ? 'why-err' : undefined} />
            {err && <div id="why-err" className="field-error" role="alert">{err}</div>}
          </div>
        </Modal>
      )}
    </div>
  );
}
