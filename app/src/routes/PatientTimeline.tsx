import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store/store';
import type { TimelineCategory } from '../domain/types';
import { fmtDateTime } from '../domain/format';
import { DataTable, EmptyState, StatusChip, sourceLabel } from '../components/ui';
import { UserName } from '../components/PathwayLanes';

const CATS: TimelineCategory[] = ['referral', 'encounter', 'assessment', 'result', 'medication', 'plan', 'task', 'letter', 'procedure', 'device', 'monitoring', 'decision'];

export function PatientTimeline() {
  const { id = '' } = useParams();
  // Filters live in the URL so they survive back navigation (PRD §6).
  const [params, setParams] = useSearchParams();
  const active = params.getAll('cat') as TimelineCategory[];
  const plan = params.get('plan') ?? '';
  const [expanded, setExpanded] = useState<string | null>(null);
  const events = useStore(useShallow((s) => s.timeline.filter((e) => e.patientId === id)));
  const plans = useStore(useShallow((s) => s.plans.filter((p) => p.patientId === id)));

  const rows = useMemo(
    () => events
      .filter((e) => (!active.length || active.includes(e.category)) && (!plan || e.planIds.includes(plan)))
      .sort((a, b) => b.at.localeCompare(a.at)),
    [events, active, plan],
  );

  const toggle = (c: TimelineCategory) => {
    const next = active.includes(c) ? active.filter((x) => x !== c) : [...active, c];
    const p = new URLSearchParams(params);
    p.delete('cat');
    next.forEach((x) => p.append('cat', x));
    setParams(p, { replace: true });
  };

  return (
    <div className="page">
      <div className="page-title"><h2>Timeline</h2><span className="small muted">{rows.length} of {events.length} events</span></div>
      <div className="row wrap" role="group" aria-label="Filter by category">
        {CATS.map((c) => (
          <button key={c} className="btn btn-sm" aria-pressed={active.includes(c)} style={active.includes(c) ? { borderColor: 'var(--accent)', background: 'var(--accent-weak)' } : undefined} onClick={() => toggle(c)}>{c}</button>
        ))}
        <label className="sr-only" htmlFor="tl-plan">Plan</label>
        <select id="tl-plan" className="select" value={plan} onChange={(e) => { const p = new URLSearchParams(params); if (e.target.value) p.set('plan', e.target.value); else p.delete('plan'); setParams(p, { replace: true }); }}>
          <option value="">All plans</option>
          {plans.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        {(active.length > 0 || plan) && <button className="btn btn-sm btn-ghost" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</button>}
      </div>
      <section className="panel">
        <DataTable
          caption="Patient timeline"
          rows={rows}
          rowKey={(e) => e.id}
          empty={<EmptyState title="No events match these filters" />}
          columns={[
            { key: 'at', header: 'Date and time', render: (e) => fmtDateTime(e.at), sortValue: (e) => e.at },
            { key: 'c', header: 'Category', render: (e) => e.category, sortValue: (e) => e.category },
            { key: 't', header: 'Event', render: (e) => (
              <div>
                <button className="btn btn-ghost btn-sm" style={{ padding: 0, minHeight: 0, textAlign: 'left' }} aria-expanded={expanded === e.id} onClick={() => setExpanded(expanded === e.id ? null : e.id)}>{e.title}</button>
                {expanded === e.id && <div className="small muted" style={{ marginTop: 4 }}>{e.detail ?? 'No further detail in this demo record.'} · Linked plans: {e.planIds.map((p) => plans.find((x) => x.id === p)?.title ?? p).join(', ') || 'none'}</div>}
              </div>
            ) },
            { key: 'a', header: 'By · source', render: (e) => <span className="small"><UserName id={e.actor} /> · {sourceLabel(e.source.system)}</span> },
            { key: 's', header: 'Status', render: (e) => (e.status ? <StatusChip status={e.status.toLowerCase()} label={e.status} /> : null) },
          ]}
        />
      </section>
    </div>
  );
}
