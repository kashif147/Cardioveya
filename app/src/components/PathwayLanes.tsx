import { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store/store';
import type { CarePlan, TimelineEvent } from '../domain/types';
import { daysSince, fmtDate } from '../domain/format';
import { DataTable, Drawer, StatusChip, sourceLabel } from './ui';

type Range = 180 | 540 | 'all';
interface Marker { key: string; at: string; label: string; kind: 'event' | 'due' | 'filled'; event?: TimelineEvent; note?: string }

const laneVar = (n: number) => `var(--lane-${n % 6})`;
const laneWeak = (n: number) => `var(--lane-${n % 6}-weak)`;

/** Short marker label; full title is in aria-label, tooltip and drawer. */
function shortLabel(m: Marker): string {
  if (m.kind === 'due') return m.label;
  const t = m.label.split(/[:;(]/)[0].trim();
  const map: Record<string, string> = { medication: 'Med change', letter: 'Letter', encounter: 'Clinic', plan: 'Plan start', task: 'Task', referral: 'Referral' };
  const base = m.event && map[m.event.category] ? map[m.event.category] : t;
  return base.length > 18 ? base.slice(0, 17) + '…' : base;
}

/** Interval row packing so markers never overlap (assumes ~520 px track; markers right-anchor past 75%). */
function pack(markers: (Marker & { pct: number })[]) {
  const rows: [number, number][][] = [];
  return markers
    .sort((a, b) => a.pct - b.pct)
    .map((m) => {
      const w = ((shortLabel(m).length * 6.6 + 16) / 520) * 100;
      const iv: [number, number] = m.pct > 75 ? [m.pct - w, m.pct] : [m.pct, m.pct + w];
      let row = rows.findIndex((r) => r.every(([a, b]) => iv[1] + 0.8 < a || iv[0] > b + 0.8));
      if (row === -1) { rows.push([]); row = rows.length - 1; }
      rows[row].push(iv);
      return { ...m, row };
    });
}

export function PathwayLanes({ patientId }: { patientId: string }) {
  const plans = useStore(useShallow((s) => s.plans.filter((p) => p.patientId === patientId && p.status === 'active')));
  const events = useStore(useShallow((s) => s.timeline.filter((e) => e.patientId === patientId)));
  const tasks = useStore(useShallow((s) => s.tasks.filter((t) => t.patientId === patientId && t.status !== 'completed')));
  const feeds = useStore(useShallow((s) => s.feeds.filter((f) => f.patientId === patientId)));
  const [range, setRange] = useState<Range>(540);
  const [asTable, setAsTable] = useState(false);
  const [open, setOpen] = useState<Marker | null>(null);

  const now = Date.now();
  const earliest = Math.min(...events.map((e) => new Date(e.at).getTime()), now - 30 * 864e5);
  const start = range === 'all' ? earliest - 14 * 864e5 : now - range * 864e5;
  const end = now + 21 * 864e5; // show near-future due items
  const pct = (iso: string) => ((new Date(iso).getTime() - start) / (end - start)) * 100;

  const lanes = useMemo(() => {
    const planLanes = plans.map((p: CarePlan) => {
      const ms: Marker[] = events
        .filter((e) => e.planIds.includes(p.id) && new Date(e.at).getTime() >= start)
        .map((e) => ({ key: e.id, at: e.at, label: e.title, kind: e.category === 'result' ? 'filled' : 'event', event: e }));
      if (p.nextReview) ms.push({ key: `${p.id}-due`, at: p.nextReview, label: `Review ${fmtDate(p.nextReview)}`, kind: 'due', note: `Plan review due ${fmtDate(p.nextReview)}` });
      return { id: p.id, title: `${p.title} · v${p.templateVersion}`, color: p.lane, markers: pack(ms.map((m) => ({ ...m, pct: pct(m.at) }))) };
    });
    const shared = tasks.filter((t) => t.planIds.length > 1);
    const sharedLane = {
      id: 'shared', title: 'Shared tasks', color: -1,
      markers: pack(shared.map((t) => ({ key: t.id, at: t.due, label: t.title, kind: 'due' as const, note: `Linked to ${t.planIds.length} plans; due ${fmtDate(t.due)}`, pct: pct(t.due) }))),
    };
    return [...planLanes, ...(shared.length ? [sharedLane] : [])];
  }, [plans, events, tasks, start, end]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plans.length) return <div className="panel"><h2>Care pathways</h2><p className="muted">No active care plans. Activating a plan is available from Plans (Gate 5).</p></div>;

  const tableRows = lanes.flatMap((l) => l.markers.map((m) => ({ ...m, lane: l.title })));
  const ticks = [0, 1, 2, 3].map((i) => new Date(start + ((end - start) * i) / 3).toISOString());

  return (
    <section className="panel" aria-label="Care pathways">
      <div className="panel-head">
        <h2>Care pathways · {plans.length} active</h2>
        <div className="row" role="group" aria-label="Range">
          {([[180, '6 m'], [540, '18 m'], ['all', 'All']] as const).map(([v, l]) => (
            <button key={l} className="btn btn-sm" aria-pressed={range === v} style={range === v ? { borderColor: 'var(--accent)', background: 'var(--accent-weak)' } : undefined} onClick={() => setRange(v)}>{l}</button>
          ))}
          <button className="btn btn-sm" aria-pressed={asTable} onClick={() => setAsTable((x) => !x)}>{asTable ? 'Show lanes' : 'Show as table'}</button>
        </div>
      </div>

      {asTable ? (
        <DataTable
          caption="Pathway events"
          rows={tableRows}
          rowKey={(r) => r.lane + r.key}
          columns={[
            { key: 'lane', header: 'Pathway', render: (r) => r.lane, sortValue: (r) => r.lane },
            { key: 'at', header: 'Date', render: (r) => fmtDate(r.at), sortValue: (r) => r.at },
            { key: 'label', header: 'Event', render: (r) => r.label },
            { key: 'kind', header: 'Type', render: (r) => (r.kind === 'due' ? <StatusChip status="pending" label="Due" /> : 'Recorded') },
          ]}
        />
      ) : (
        <div className="lanes">
          {lanes.map((l) => {
            const rows = Math.max(1, ...l.markers.map((m) => m.row + 1));
            const color = l.color < 0 ? '#4f5a56' : laneVar(l.color);
            return (
              <FragmentLane key={l.id} title={l.title} color={color} weak={l.color < 0 ? 'transparent' : laneWeak(l.color)} height={8 + rows * 26} dashed={l.color < 0}>
                {l.markers.map((m) => (
                  <button
                    key={m.key}
                    className={`lane-marker${m.kind === 'filled' ? ' filled' : ''}${m.kind === 'due' ? ' due' : ''}`}
                    style={{ ...(m.pct > 75 ? { right: `${Math.max(100 - m.pct, 0)}%` } : { left: `${Math.max(m.pct, 0)}%` }), top: 5 + m.row * 26, color, background: m.kind === 'filled' ? color : undefined }}
                    onClick={() => setOpen(m)}
                    title={`${m.label} · ${fmtDate(m.at)}`}
                    aria-label={`${l.title}: ${m.label}, ${fmtDate(m.at)}`}
                  >
                    {shortLabel(m)}
                  </button>
                ))}
              </FragmentLane>
            );
          })}
          <div className="muted small">Monitoring</div>
          <div className="small" style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 4 }}>
            {feeds.length ? feeds.map((f) => {
              const hours = (now - new Date(f.lastReceived).getTime()) / 36e5;
              const stale = hours > f.staleAfterHours;
              return <span key={f.id} style={{ marginRight: 16 }}>{f.label}: last {fmtDate(f.lastReceived)} {stale ? <StatusChip status="stale" label={`No data ${Math.round(hours / 24)} d`} /> : <StatusChip status="active" label="Receiving" />}</span>;
            }) : <span className="muted">No monitoring feeds</span>}
          </div>
          <div />
          <div className="lane-axis" aria-hidden>{ticks.map((t) => <span key={t}>{fmtDate(t)}</span>)}</div>
        </div>
      )}

      {open && (
        <Drawer title={open.label} onClose={() => setOpen(null)}>
          <dl style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: '6px 12px', margin: 0 }}>
            <dt className="muted">Date</dt><dd style={{ margin: 0 }}>{fmtDate(open.at)} ({open.kind === 'due' ? 'due' : `${daysSince(open.at)} days ago`})</dd>
            {open.event && <>
              <dt className="muted">Category</dt><dd style={{ margin: 0 }}>{open.event.category}</dd>
              <dt className="muted">Status</dt><dd style={{ margin: 0 }}>{open.event.status ? <StatusChip status={open.event.status.toLowerCase()} label={open.event.status} /> : '—'}</dd>
              <dt className="muted">Source</dt><dd style={{ margin: 0 }}>{sourceLabel(open.event.source.system)}</dd>
              <dt className="muted">Recorded by</dt><dd style={{ margin: 0 }}><UserName id={open.event.actor} /></dd>
            </>}
            {open.note && <><dt className="muted">Note</dt><dd style={{ margin: 0 }}>{open.note}</dd></>}
          </dl>
          <p className="small muted">Opening the full source record (report, assessment or order) is added with each module in Gate 5.</p>
        </Drawer>
      )}
    </section>
  );
}

function FragmentLane({ title, color, weak, height, dashed, children }: { title: string; color: string; weak: string; height: number; dashed?: boolean; children: React.ReactNode }) {
  return (
    <>
      <div style={{ fontWeight: 600, color }}>{title}</div>
      <div className="lane-track" style={{ background: weak, height, borderTop: dashed ? '1px dashed var(--border-strong)' : undefined }}>{children}</div>
    </>
  );
}

export function UserName({ id }: { id?: string }) {
  const u = useStore((s) => s.users.find((x) => x.id === id));
  if (!id) return <>System</>;
  return <>{u ? `${u.name}` : id}</>;
}
