import { Link, useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store/store';
import type { Observation } from '../domain/types';
import { fmtDate } from '../domain/format';
import { PathwayLanes, UserName } from '../components/PathwayLanes';
import { AISuggestionPanel } from '../components/AIPanel';
import { DataTable, StatusChip, ValueCell, sourceLabel } from '../components/ui';

const KEY_MEASURES: { code: string; label: string; staleDays?: number }[] = [
  { code: 'obs.sbp', label: 'Blood pressure' },
  { code: 'obs.hr', label: 'Heart rate' },
  { code: 'obs.weight', label: 'Weight' },
  { code: 'lab.potassium', label: 'Potassium', staleDays: 30 },
  { code: 'lab.egfr', label: 'eGFR', staleDays: 30 },
  { code: 'echo.ef', label: 'LVEF' },
  { code: 'echo.avpg', label: 'AV mean gradient' },
  { code: 'device.battery', label: 'Device battery' },
  { code: 'lab.ldl', label: 'LDL cholesterol' },
];

function latest(obs: Observation[], code: string) {
  return obs.filter((o) => o.code === code).sort((a, b) => b.clinicalTime.localeCompare(a.clinicalTime))[0];
}

export function PatientOverview() {
  const { id = '' } = useParams();
  const obs = useStore(useShallow((s) => s.observations.filter((o) => o.patientId === id)));
  const tasks = useStore(useShallow((s) => s.tasks.filter((t) => t.patientId === id && t.status !== 'completed')));
  const meds = useStore(useShallow((s) => s.medications.filter((m) => m.patientId === id && m.status !== 'superseded' && m.status !== 'stopped')));
  const plans = useStore((s) => s.plans);
  const conditions = useStore(useShallow((s) => s.conditions.filter((c) => c.patientId === id)));

  const rows = KEY_MEASURES.map((m) => ({ ...m, obs: latest(obs, m.code), dbp: m.code === 'obs.sbp' ? latest(obs, 'obs.dbp') : undefined })).filter((r) => r.obs);
  const planName = (pid: string) => plans.find((p) => p.id === pid)?.title ?? pid;

  return (
    <div className="page">
      <div className="with-aside">
        <div className="content">
          <PathwayLanes patientId={id} />
          <div className="grid-2">
            <section className="panel" aria-label="Latest observations and results">
              <div className="panel-head"><h2>Latest observations and results</h2><span className="small muted">Missing results show as Unknown</span></div>
              <DataTable
                caption="Latest observations"
                rows={rows}
                rowKey={(r) => r.code}
                columns={[
                  { key: 'm', header: 'Measure', render: (r) => <>{r.label}{r.obs?.context && <div className="xs muted">{r.obs.context}</div>}</> },
                  { key: 'v', header: 'Value', render: (r) => r.dbp && r.obs?.value != null ? <span><b>{r.obs.value}/{r.dbp.value}</b> mmHg</span> : <ValueCell obs={r.obs} staleDays={r.staleDays} /> },
                  { key: 'd', header: 'Date · source', render: (r) => <span className="small">{fmtDate(r.obs!.clinicalTime)} · {sourceLabel(r.obs!.source.system)}</span>, sortValue: (r) => r.obs!.clinicalTime },
                ]}
              />
            </section>
            <section className="panel" aria-label="Open tasks">
              <div className="panel-head"><h2>Open tasks · {tasks.length}</h2><Link to="/worklists" className="small">Worklists</Link></div>
              <DataTable
                caption="Open tasks"
                rows={tasks}
                rowKey={(t) => t.id}
                columns={[
                  { key: 't', header: 'Task', render: (t) => <>{t.title}<div className="xs muted">{t.planIds.map(planName).join(' · ')}{t.planIds.length > 1 ? ' (shared)' : ''}</div></> },
                  { key: 'o', header: 'Owner', render: (t) => <UserName id={t.ownerId} /> },
                  { key: 'd', header: 'Due', render: (t) => <DueCell due={t.due} />, sortValue: (t) => t.due },
                ]}
              />
            </section>
          </div>
          <div className="grid-2">
            <section className="panel" aria-label="Problems">
              <div className="panel-head"><h2>Problems</h2></div>
              <DataTable caption="Problems" rows={conditions} rowKey={(c) => c.id} columns={[
                { key: 'c', header: 'Condition', render: (c) => c.label },
                { key: 'code', header: 'Code', render: (c) => <span className="mono small">SCT {c.code.code}{c.code.demo && <span className="chip chip-neutral xs" style={{ marginLeft: 4 }} title="Demonstration concept; verify against current edition">DEMO</span>}</span> },
                { key: 'on', header: 'Onset', render: (c) => fmtDate(c.onset) },
                { key: 's', header: 'Status', render: (c) => <StatusChip status={c.status} label={`${c.status} · ${c.certainty}`} /> },
              ]} />
            </section>
            <section className="panel" aria-label="Medications">
              <div className="panel-head"><h2>Medications · {meds.length} current</h2><span className="xs muted">Doses synthetic, not a dosing reference</span></div>
              <DataTable caption="Current medications" rows={meds} rowKey={(m) => m.id} columns={[
                { key: 'n', header: 'Medicine', render: (m) => <><b>{m.medicine}</b><div className="xs muted">{m.dose} {m.frequency} · {m.route}</div></> },
                { key: 'i', header: 'Indication', render: (m) => <span className="small">{m.indications.map(planName).join(' · ')}</span> },
                { key: 'f', header: 'Flags', render: (m) => (m.flags?.length ? <StatusChip status="review" label={`${m.flags.length} discrepancy`} /> : <span className="small muted">None (mock)</span>) },
              ]} />
            </section>
          </div>
        </div>
        <AISuggestionPanel patientId={id} capability="summary" />
      </div>
    </div>
  );
}

export function DueCell({ due }: { due: string }) {
  const days = Math.floor((new Date(due).getTime() - Date.now()) / 864e5);
  if (days < 0) return <StatusChip status="overdue" label={`Overdue · ${fmtDate(due)}`} />;
  if (days === 0) return <StatusChip status="soon" label="Today" />;
  return <span>{fmtDate(due)}</span>;
}
