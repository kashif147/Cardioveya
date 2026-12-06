import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Observation } from '../domain/types';
import { fmtDate } from '../domain/format';
import { DataTable, StatusChip, sourceLabel, unitLabel } from './ui';

// Trend with units, dates, explicit unknowns and a table alternative (DX-03, G25). No waveforms.
export function TrendChart({ title, obs, color = 'var(--accent)', height = 140 }: { title: string; obs: Observation[]; color?: string; height?: number }) {
  const [table, setTable] = useState(false);
  const sorted = [...obs].sort((a, b) => a.clinicalTime.localeCompare(b.clinicalTime));
  const unit = sorted[0] ? unitLabel(sorted[0].unit) : '';
  const data = sorted.map((o) => ({ t: new Date(o.clinicalTime).getTime(), v: o.value, o }));
  const known = sorted.filter((o) => o.value !== null);
  const unknown = sorted.filter((o) => o.value === null);
  const summary = known.length
    ? `${title}: ${known.length} values from ${fmtDate(known[0].clinicalTime)} (${known[0].value} ${unit}) to ${fmtDate(known.at(-1)!.clinicalTime)} (${known.at(-1)!.value} ${unit})${unknown.length ? `; ${unknown.length} unknown` : ''}.`
    : `${title}: no recorded values.`;
  return (
    <div className="stack" style={{ gap: 4 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b className="small">{title} · {unit}</b>
        <span className="row">
          {unknown.length > 0 && <StatusChip status="unknown" label={`${unknown.length} unknown`} />}
          <button className="btn btn-sm btn-ghost" onClick={() => setTable((x) => !x)} aria-pressed={table}>{table ? 'Chart' : 'Table'}</button>
        </span>
      </div>
      {table || known.length < 2 ? (
        <DataTable caption={title} rows={[...sorted].reverse()} rowKey={(o) => o.id} empty={<p className="small muted">No values recorded.</p>} columns={[
          { key: 'd', header: 'Date', render: (o) => fmtDate(o.clinicalTime) },
          { key: 'v', header: `Value (${unit})`, render: (o) => (o.value === null ? <StatusChip status="unknown" /> : o.value) },
          { key: 's', header: 'Source · status', render: (o) => <span className="small">{sourceLabel(o.source.system)} · {o.status}{o.amends ? ' · amends earlier value' : ''}</span> },
        ]} />
      ) : (
        <div role="img" aria-label={summary} style={{ width: '100%', height }}>
          <ResponsiveContainer>
            <LineChart data={data} margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
              <CartesianGrid stroke="#eef0ef" vertical={false} />
              <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t) => fmtDate(new Date(t).toISOString()).slice(0, 6)} tick={{ fontSize: 11, fill: '#4f5a56' }} />
              <YAxis tick={{ fontSize: 11, fill: '#4f5a56' }} domain={['auto', 'auto']} width={48} tickFormatter={(v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1))} allowDecimals />
              <Tooltip formatter={(v) => [`${v} ${unit}`, title]} labelFormatter={(t) => fmtDate(new Date(Number(t)).toISOString())} />
              <Line dataKey="v" stroke={color} strokeWidth={2} dot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <span className="sr-only">{summary}</span>
    </div>
  );
}
