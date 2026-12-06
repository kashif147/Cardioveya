import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useShallow } from 'zustand/react/shallow';
import { useStore, useCurrentUser } from '../store/store';
import { FORMS } from '../forms/definitions';
import { FormRenderer } from '../forms/FormRenderer';
import type { Answers, ValidationError } from '../forms/engine';
import { can, denialReason } from '../domain/permissions';
import { fmtDateTime } from '../domain/format';
import { DataTable, StatusChip, useToast } from '../components/ui';
import { UserName } from '../components/PathwayLanes';
import { useUnsaved } from './PatientLayout';

// S05 (Gate 4 slice): forms engine with draft / sign, validation, non-values, pinned version.
export function Assessment() {
  const { id = '' } = useParams();
  const user = useCurrentUser();
  const form = FORMS[0];
  const responses = useStore(useShallow((s) => s.formResponses.filter((r) => r.patientId === id)));
  const saveForm = useStore((s) => s.saveForm);
  const failNextSave = useStore((s) => s.failNextSave);
  const setFailNextSave = useStore((s) => s.setFailNextSave);
  const setDirty = useUnsaved();
  const toast = useToast();
  const [responseId, setResponseId] = useState<string | undefined>();
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'danger' } | null>(null);
  const [dirtyLocal, setDirtyLocal] = useState(false);

  useEffect(() => setDirty(dirtyLocal), [dirtyLocal, setDirty]);
  useEffect(() => () => setDirty(false), [setDirty]);

  const current = responses.find((r) => r.id === responseId);
  const signed = current?.status === 'signed';
  const canSign = can(user.role, 'assessment.sign');

  const submit = (sign: boolean) => {
    const r = saveForm({ responseId, patientId: id, formId: form.formId, answers, sign });
    if (!r.ok) {
      setErrors(r.errors ?? []);
      setMessage({ text: r.reason, tone: 'danger' });
      return;
    }
    setResponseId(r.id);
    setErrors([]);
    setDirtyLocal(false);
    setMessage({ text: sign ? 'Signed (simulated). Observations added to the record and timeline.' : 'Draft saved.', tone: 'ok' });
    toast(sign ? `${form.formId} signed` : 'Draft saved');
  };

  return (
    <div className="page">
      <div className="page-title">
        <h2>{form.formId} {form.title}</h2>
        <span className="chip chip-neutral">Template v{form.version} · {form.lifecycle}</span>
        <StatusChip status={signed ? 'signed' : dirtyLocal ? 'draft' : current ? current.status : 'draft'} label={signed ? 'Signed' : dirtyLocal ? 'Unsaved changes' : current ? 'Draft saved' : 'New'} />
        <span className="spacer" />
        <label className="row small" title="Demo control for the failed-save safety test">
          <input type="checkbox" checked={failNextSave} onChange={(e) => setFailNextSave(e.target.checked)} /> Simulate failure on next save
        </label>
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        Gate 4 shows the forms engine with one template. The full assessment library (F01–F30), amendments and history comparison are added in Gate 5. Fields marked * are required when signing; if a value cannot be recorded, choose a reason instead of entering one.
      </p>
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
          <button className="btn btn-primary" onClick={() => submit(true)} disabled={!canSign} aria-describedby={!canSign ? 'sign-why' : undefined}>Sign (simulated)</button>
          {!canSign && <span id="sign-why" className="small muted">{denialReason(user.role, 'assessment.sign')}</span>}
        </div>
      )}
      {signed && <button className="btn" onClick={() => { setResponseId(undefined); setAnswers({}); setMessage(null); }}>Start a new examination</button>}
      <section className="panel">
        <div className="panel-head"><h2>Recorded examinations</h2></div>
        <DataTable caption="Recorded examinations" rows={responses} rowKey={(r) => r.id} columns={[
          { key: 'u', header: 'Updated', render: (r) => fmtDateTime(r.updatedAt), sortValue: (r) => r.updatedAt },
          { key: 'v', header: 'Version', render: (r) => `${r.formId} v${r.formVersion}` },
          { key: 'a', header: 'Author', render: (r) => <UserName id={r.authorId} /> },
          { key: 's', header: 'Status', render: (r) => <StatusChip status={r.status} /> },
          { key: 'o', header: '', render: (r) => <button className="btn btn-sm" onClick={() => { setResponseId(r.id); setAnswers(r.answers); setErrors([]); setDirtyLocal(false); }}>Open</button> },
        ]} />
      </section>
    </div>
  );
}
