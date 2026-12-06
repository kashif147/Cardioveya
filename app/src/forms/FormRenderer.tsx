import type { NonValue } from '../domain/types';
import { isRequired, isVisible, type Answer, type Answers, type FieldDef, type FormVersion, type ValidationError } from './engine';

const NV_LABEL: Record<NonValue, string> = { missing: 'Missing', 'not-assessed': 'Not assessed', 'not-applicable': 'Not applicable', declined: 'Declined', unknown: 'Unknown' };

export function FormRenderer({ form, answers, onChange, errors, readOnly }: { form: FormVersion; answers: Answers; onChange: (id: string, a: Answer | undefined) => void; errors: ValidationError[]; readOnly?: boolean }) {
  return (
    <div className="stack" style={{ gap: 16 }}>
      {form.sections.map((s) => {
        const fields = s.fields.filter((f) => isVisible(f, s, answers));
        if (!fields.length) return null;
        return (
          <fieldset key={s.id} className="panel" style={{ margin: 0 }}>
            <legend style={{ fontWeight: 600, padding: '0 4px' }}>{s.title}</legend>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
              {fields.map((f) => (
                <FieldInput key={f.id} field={f} answer={answers[f.id]} required={isRequired(f, answers)} error={errors.find((e) => e.fieldId === f.id)?.message} onChange={(a) => onChange(f.id, a)} readOnly={readOnly} />
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

function FieldInput({ field: f, answer, required, error, onChange, readOnly }: { field: FieldDef; answer?: Answer; required: boolean; error?: string; onChange: (a: Answer | undefined) => void; readOnly?: boolean }) {
  const id = `f-${f.id}`;
  const describedBy = [f.help ? `${id}-help` : '', error ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined;
  const nv = answer?.nonValue;
  const setValue = (value: unknown) => onChange(value === '' || value === undefined ? undefined : { value });
  const common = { id, 'aria-invalid': !!error, 'aria-describedby': describedBy, 'aria-required': required, disabled: readOnly || !!nv };
  const wide = f.type === 'longtext';

  let control;
  switch (f.type) {
    case 'quantity':
    case 'number':
      control = (
        <div className="row">
          <input {...common} className="input" style={{ width: 110 }} inputMode="decimal" value={(answer?.value as string) ?? ''} onChange={(e) => setValue(e.target.value)} />
          {f.unit && <span className="muted" aria-label={`unit ${f.unit}`}>{f.unit}</span>}
        </div>
      );
      break;
    case 'choice':
    case 'coded':
      control = (
        <select {...common} className="input" value={(answer?.value as string) ?? ''} onChange={(e) => setValue(e.target.value)}>
          <option value="">Select…</option>
          {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}{o.code ? ` · ${o.code}${o.demo ? ' (DEMO)' : ''}` : ''}</option>)}
        </select>
      );
      break;
    case 'boolean':
      control = (
        <select {...common} className="input" value={answer?.value === undefined ? '' : String(answer.value)} onChange={(e) => setValue(e.target.value === '' ? undefined : e.target.value === 'true')}>
          <option value="">Select…</option><option value="true">Yes</option><option value="false">No</option>
        </select>
      );
      break;
    case 'longtext':
      control = <textarea {...common} className="input" rows={3} value={(answer?.value as string) ?? ''} onChange={(e) => setValue(e.target.value)} />;
      break;
    default:
      control = <input {...common} className="input" value={(answer?.value as string) ?? ''} onChange={(e) => setValue(e.target.value)} />;
  }

  return (
    <div className="field" style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <label htmlFor={id}>
        {f.label} {required ? <span className="req" aria-hidden>*</span> : <span className="xs muted">optional</span>}
      </label>
      {control}
      {f.allowNonValues?.length && !readOnly ? (
        <div className="row wrap xs">
          <label className="sr-only" htmlFor={`${id}-nv`}>Not recorded reason for {f.label}</label>
          <select id={`${id}-nv`} className="input" style={{ minHeight: 26, padding: '2px 6px', fontSize: 'var(--fs-xs)' }} value={nv ?? ''} onChange={(e) => onChange(e.target.value ? { nonValue: e.target.value as NonValue, reason: answer?.reason } : undefined)}>
            <option value="">Value recorded</option>
            {f.allowNonValues.map((n) => <option key={n} value={n}>{NV_LABEL[n]}</option>)}
          </select>
          {nv && <input aria-label={`Reason ${f.label} is ${NV_LABEL[nv]}`} className="input" style={{ minHeight: 26, padding: '2px 6px', fontSize: 'var(--fs-xs)', flex: 1 }} placeholder="Reason" value={answer?.reason ?? ''} onChange={(e) => onChange({ nonValue: nv, reason: e.target.value })} />}
        </div>
      ) : null}
      {f.help && <div id={`${id}-help`} className="xs muted">{f.help}</div>}
      {error && <div id={`${id}-err`} className="field-error" role="alert">{error}</div>}
    </div>
  );
}
