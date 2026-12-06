import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useStore } from '../store/store';
import { AI_FIXTURES } from '../data/aiFixtures';
import { fmtDateTime } from '../domain/format';
import { useToast } from './ui';
import { UserName } from './PathwayLanes';

// Contextual AI suggestion: simulated, cited, uncertainty visible, human accept / edit / reject with audit.
export function AISuggestionPanel({ patientId, capability }: { patientId: string; capability: string }) {
  const fx = AI_FIXTURES.find((f) => f.patientId === patientId && f.capability === capability);
  const decision = useStore((s) => (fx ? s.aiDecisions[fx.id] : undefined));
  const decideAI = useStore((s) => s.decideAI);
  const toast = useToast();
  const [mode, setMode] = useState<'view' | 'edit' | 'reject'>('view');
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!fx) {
    return (
      <aside className="ai-panel" aria-label="AI assistant">
        <h2 className="row"><Sparkles size={15} aria-hidden /> AI assistant</h2>
        <p className="small muted" style={{ margin: 0 }}>No prepared summary for this patient in the demo fixtures. The assistant never generates content without signed source records.</p>
      </aside>
    );
  }
  const fullText = fx.paragraphs.map((p) => p.text).join(' ');
  const act = (status: 'accepted' | 'edited-accepted' | 'rejected') => {
    const r = decideAI(fx.id, patientId, { status, editedText: status === 'edited-accepted' ? text : undefined, reason: status === 'rejected' ? reason : undefined });
    if (!r.ok) { setError(r.reason); return; }
    setError(null); setMode('view');
    toast(status === 'rejected' ? 'AI summary rejected and audited' : 'AI summary accepted into the record and audited');
  };

  return (
    <aside className="ai-panel" aria-label="AI assistant">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 className="row"><Sparkles size={15} aria-hidden /> {fx.title}</h2>
        <span className="chip chip-ai">Simulated AI · {decision ? decision.status.replace('-', ' ') : 'draft'}</span>
      </div>
      {mode === 'edit' ? (
        <div className="field">
          <label htmlFor="ai-edit">Edit before accepting</label>
          <textarea id="ai-edit" className="input" rows={7} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      ) : decision?.status === 'edited-accepted' ? (
        <p style={{ margin: 0 }}>{decision.editedText}</p>
      ) : (
        fx.paragraphs.map((p, i) => (
          <p key={i} style={{ margin: 0 }}>
            {p.text} {p.refs.map((r) => <sup key={r}><a href={`#src-${fx.id}-${r}`} aria-label={`Source ${r}`}>[{r}]</a></sup>)}
          </p>
        ))
      )}
      <div className="callout-warn small"><b>Uncertain or missing</b><ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{fx.uncertainty.map((u) => <li key={u}>{u}</li>)}</ul></div>
      <ol className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
        {fx.sources.map((s) => <li key={s.ref} id={`src-${fx.id}-${s.ref}`} value={Number(s.ref)}>{s.label}</li>)}
      </ol>
      {mode === 'reject' && (
        <div className="field">
          <label htmlFor="ai-reason">Reason for rejecting <span className="req">*</span></label>
          <input id="ai-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!error} />
        </div>
      )}
      {error && <div className="field-error" role="alert">{error}</div>}
      {decision && mode === 'view' ? (
        <div className="small muted">
          {decision.status === 'rejected' ? 'Rejected' : 'Accepted'} by <UserName id={decision.by} /> · {fmtDateTime(decision.at)}{decision.reason ? ` · ${decision.reason}` : ''}
        </div>
      ) : (
        <div className="row">
          {mode === 'view' && <>
            <button className="btn btn-primary btn-sm" onClick={() => act('accepted')}>Accept</button>
            <button className="btn btn-sm" onClick={() => { setText(fullText); setMode('edit'); }}>Edit</button>
            <button className="btn btn-sm" onClick={() => setMode('reject')}>Reject</button>
          </>}
          {mode === 'edit' && <><button className="btn btn-primary btn-sm" onClick={() => act('edited-accepted')}>Accept edited</button><button className="btn btn-sm" onClick={() => setMode('view')}>Cancel</button></>}
          {mode === 'reject' && <><button className="btn btn-primary btn-sm" onClick={() => act('rejected')}>Confirm reject</button><button className="btn btn-sm" onClick={() => { setMode('view'); setError(null); }}>Cancel</button></>}
        </div>
      )}
      <p className="xs muted" style={{ margin: 0 }}>Assistive only. Nothing is written to the record until a clinician accepts it.</p>
    </aside>
  );
}
