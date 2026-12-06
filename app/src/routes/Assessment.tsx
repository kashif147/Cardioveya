import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import { FORMS } from '../forms/definitions';
import { FormRenderer } from '../forms/FormRenderer';
import type { Answer, Answers, ValidationError } from '../forms/engine';
import { can, denialReason } from '../domain/permissions';
import { fmtDateTime } from '../domain/format';
import { DataTable, Modal, StatusChip, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { useUnsaved } from './PatientLayout';

const fmtAnswer = (a: Answer | undefined) => (!a ? '—' : a.nonValue ? `${a.nonValue}${a.reason ? ` (${a.reason})` : ''}` : a.value === true ? 'Yes' : a.value === false ? 'No' : String(a.value));

// S05: forms library with draft / sign, validation, non-values, pinned version, amendment with history comparison.
export function Assessment() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const user = useCurrentUser();
  const form = FORMS.find((f) => f.formId === (params.get('form') ?? 'F03')) ?? FORMS[0];
  const responses = useStore(useShallow((s) => s.formResponses.filter((r) => r.patientId === id)));
  const saveForm = useStore((s) => s.saveForm);
  const failNextSave = useStore((s) => s.failNextSave);
  const setFailNextSave = useStore((s) => s.setFailNextSave);
  const setDirty = useUnsaved();
  const toast = useToast();
  const [responseId, setResponseId] = useState<string | undefined>();
  const [amendsId, setAmendsId] = useState<string | undefined>();
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'danger' } | null>(null);
  const [dirtyLocal, setDirtyLocal] = useState(false);
  const [askReason, setAskReason] = useState(false);
  const [amendReason, setAmendReason] = useState('');
  const [compare, setCompare] = useState<string | null>(null);

  useEffect(() => setDirty(dirtyLocal), [dirtyLocal, setDirty]);
  useEffect(() => () => setDirty(false), [setDirty]);

  const current = responses.find((r) => r.id === responseId);
  const signed = current?.status === 'signed' || current?.status === 'amended';
  const canSign = can(user.role, 'assessment.sign');
  const published = form.lifecycle === 'published';

  const reset = () => { setResponseId(undefined); setAmendsId(undefined); setAnswers({}); setErrors([]); setMessage(null); setDirtyLocal(false); setAmendReason(''); };
  const pickForm = (fid: string) => {
    if (dirtyLocal && !window.confirm('Discard unsaved changes?')) return;
    reset(); setParams({ form: fid });
  };

  const submit = (sign: boolean, reason?: string) => {
    const r = saveForm({ responseId, patientId: id, formId: form.formId, answers, sign, amendsId, amendReason: reason });
    if (!r.ok) { setErrors(r.errors ?? []); setMessage({ text: r.reason, tone: 'danger' }); return; }
    setResponseId(r.id); setErrors([]); setDirtyLocal(false); setAskReason(false);
    setMessage({ text: sign ? (amendsId ? 'Amendment signed (simulated). The original is kept and marked amended.' : 'Signed (simulated). Observations added to the record and timeline.') : 'Draft saved.', tone: 'ok' });
    toast(sign ? `${form.formId} ${amendsId ? 'amended' : 'signed'}` : 'Draft saved');
  };

  const formResponses = responses.filter((r) => r.formId === form.formId);
  const cmp = compare ? responses.find((r) => r.id === compare) : undefined;
  const cmpPrev = cmp?.amends ? responses.find((r) => r.id === cmp.amends) : undefined;

  return (
    <div className="page">
      <div className="page-title">
        <label className="sr-only" htmlFor="form-pick">Form</label>
        <select id="form-pick" className="select" value={form.formId} onChange={(e) => pickForm(e.target.value)}>
          {FORMS.map((f) => <option key={f.formId} value={f.formId}>{f.formId} {f.title} ({f.tier}{f.lifecycle !== 'published' ? `, ${f.lifecycle}` : ''})</option>)}
        </select>
        <span className="chip chip-neutral">Template v{form.version} · {form.lifecycle} · tier {form.tier}</span>
        <StatusChip status={signed ? 'signed' : dirtyLocal ? 'draft' : current ? current.status : 'draft'} label={signed ? (current?.status === 'amended' ? 'Amended (superseded)' : 'Signed') : dirtyLocal ? 'Unsaved changes' : current ? 'Draft saved' : amendsId ? 'Amendment' : 'New'} />
        <span className="spacer" />
        <label className="row small" title="Demo control for the failed-save safety test">
          <input type="checkbox" checked={failNextSave} onChange={(e) => setFailNextSave(e.target.checked)} /> Simulate failure on next save
        </label>
      </div>
      {form.formId === 'F05' && <div className="callout-warn small" role="note">Retrospective event documentation only. This form is not an emergency triage tool.</div>}
      {!published && <div className="callout-warn small" role="note">{form.formId} is a {form.lifecycle} template ({form.tier}). You can try it and save drafts; signing is disabled until the template is approved.</div>}
      <p className="small muted" style={{ margin: 0 }}>
        Fields marked * are required when signing; if a value cannot be recorded, choose a reason instead. Scores, risk results and severities are entered by the clinician as reported by the tool or source; Cardioveya does not calculate them.
      </p>
      {amendsId && <div className="callout small">Amending the record signed {fmtDateTime(responses.find((r) => r.id === amendsId)?.updatedAt ?? '')}. The original stays in the history.</div>}
      {message && <div className={message.tone === 'ok' ? 'callout-ok' : 'callout-danger'} role={message.tone === 'ok' ? 'status' : 'alert'}>{message.text}</div>}
      <FormRenderer
        form={form}
        answers={answers}
        errors={errors}
        readOnly={signed}
        onChange={(fid, a) => {
          setAnswers((prev) => { const next = { ...prev }; if (a) next[fid] = a; else delete next[fid]; return next; });
          setDirtyLocal(true);
          setMessage(null);
        }}
      />
      {!signed && (
        <div className="row">
          <button className="btn" onClick={() => submit(false)}>Save draft</button>
          <button className="btn btn-primary" onClick={() => (amendsId ? setAskReason(true) : submit(true))} disabled={!canSign || !published} aria-describedby={!canSign ? 'sign-why' : undefined}>{amendsId ? 'Sign amendment (simulated)' : 'Sign (simulated)'}</button>
          {!canSign && <span id="sign-why" className="small muted">{denialReason(user.role, 'assessment.sign')}</span>}
        </div>
      )}
      {signed && (
        <div className="row">
          <button className="btn" onClick={reset}>Start a new {form.title.toLowerCase()}</button>
          {current?.status === 'signed' && canSign && <button className="btn" onClick={() => { const src = current; reset(); setAmendsId(src.id); setAnswers(src.answers); }}>Amend</button>}
        </div>
      )}
      <section className="panel">
        <div className="panel-head"><h2>Recorded {form.formId} {form.title.toLowerCase()}</h2></div>
        <DataTable caption={`Recorded ${form.title}`} rows={formResponses} rowKey={(r) => r.id} columns={[
          { key: 'u', header: 'Updated', render: (r) => fmtDateTime(r.updatedAt), sortValue: (r) => r.updatedAt },
          { key: 'v', header: 'Version', render: (r) => `${r.formId} v${r.formVersion}` },
          { key: 'a', header: 'Author', render: (r) => <UserName id={r.authorId} /> },
          { key: 's', header: 'Status', render: (r) => <span className="small"><StatusChip status={r.status} />{r.amends && <> amends earlier record{r.amendReason && `: ${r.amendReason}`}</>}</span> },
          { key: 'o', header: '', render: (r) => (
            <span className="row" style={{ gap: 4 }}>
              <button className="btn btn-sm" onClick={() => { setResponseId(r.id); setAmendsId(r.status === 'draft' ? r.amends : undefined); setAnswers(r.answers); setErrors([]); setDirtyLocal(false); setMessage(null); }}>Open</button>
              {r.amends && r.status !== 'draft' && <button className="btn btn-sm" onClick={() => setCompare(r.id)}>Compare</button>}
            </span>
          ) },
        ]} />
      </section>
      {askReason && (
        <Modal title="Reason for amendment" onClose={() => setAskReason(false)} footer={<><button className="btn" onClick={() => setAskReason(false)}>Cancel</button><button className="btn btn-primary" onClick={() => submit(true, amendReason)}>Sign amendment</button></>}>
          <div className="field"><label htmlFor="amr">Reason <span className="req">*</span></label><input id="amr" className="input" value={amendReason} onChange={(e) => setAmendReason(e.target.value)} /></div>
          {message?.tone === 'danger' && <div className="field-error" role="alert">{message.text}</div>}
        </Modal>
      )}
      {cmp && cmpPrev && (
        <Modal title="Compare with the amended record" onClose={() => setCompare(null)}>
          <table className="dt"><caption className="sr-only">Changes</caption>
            <thead><tr><th>Field</th><th>Original</th><th>Amendment</th></tr></thead>
            <tbody>{form.sections.flatMap((s) => s.fields).filter((f) => fmtAnswer(cmpPrev.answers[f.id]) !== fmtAnswer(cmp.answers[f.id])).map((f) => (
              <tr key={f.id}><td>{f.label}</td><td className="muted">{fmtAnswer(cmpPrev.answers[f.id])}</td><td><b>{fmtAnswer(cmp.answers[f.id])}</b></td></tr>
            ))}</tbody>
          </table>
          <p className="small">Reason: {cmp.amendReason}</p>
        </Modal>
      )}
    </div>
  );
}
