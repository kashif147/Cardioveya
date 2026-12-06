// Metadata-driven forms engine (docs/DATA_MODEL.md §3). Pure functions; UI in FormRenderer.
import type { NonValue } from '../domain/types';

export type FieldType = 'text' | 'longtext' | 'number' | 'quantity' | 'date' | 'boolean' | 'choice' | 'multichoice' | 'coded';

export type Expr =
  | { field: string; op: 'eq' | 'neq' | 'in' | 'present' | 'absent' | 'hasValue'; value?: unknown }
  | { all: Expr[] }
  | { any: Expr[] };

export interface FieldDef {
  id: string;
  label: string;
  type: FieldType;
  help?: string;
  unit?: string; // UCUM
  range?: { min?: number; max?: number }; // structural only, never a clinical threshold
  options?: { value: string; label: string; code?: string; demo?: boolean }[];
  requiredness: 'R' | 'C' | 'O';
  requiredWhen?: Expr;
  visibleWhen?: Expr;
  allowNonValues?: NonValue[];
  fhirPath?: string;
  licence?: { instrument: string; status: 'licensed' | 'pending' | 'not-required' };
}

export interface Section { id: string; title: string; fields: FieldDef[]; visibleWhen?: Expr }

export interface FormVersion {
  formId: string; // F03 etc.
  title: string;
  version: string;
  lifecycle: 'draft' | 'in-review' | 'approved' | 'published' | 'retired';
  tier: 'T1' | 'T2' | 'T3' | 'T4';
  sections: Section[];
  changeNote: string;
}

export type Answer = { value?: unknown; nonValue?: NonValue; reason?: string };
export type Answers = Record<string, Answer>;

const present = (a: Answer | undefined) =>
  !!a && (a.nonValue !== undefined || (a.value !== undefined && a.value !== '' && !(Array.isArray(a.value) && a.value.length === 0)));

export function evaluate(expr: Expr | undefined, answers: Answers): boolean {
  if (!expr) return true;
  if ('all' in expr) return expr.all.every((e) => evaluate(e, answers));
  if ('any' in expr) return expr.any.some((e) => evaluate(e, answers));
  const a = answers[expr.field];
  const v = a?.value;
  switch (expr.op) {
    case 'present': return present(a);
    case 'absent': return !present(a);
    case 'hasValue': return present(a) && a!.nonValue === undefined;
    case 'eq': return v === expr.value;
    case 'neq': return v !== expr.value;
    case 'in': return Array.isArray(expr.value) && expr.value.includes(v);
  }
}

export function isVisible(field: FieldDef, section: Section, answers: Answers) {
  return evaluate(section.visibleWhen, answers) && evaluate(field.visibleWhen, answers);
}

export function isRequired(field: FieldDef, answers: Answers) {
  if (field.requiredness === 'R') return true;
  if (field.requiredness === 'C') return evaluate(field.requiredWhen ?? { field: '__never__', op: 'present' }, answers);
  return false;
}

export interface ValidationError { fieldId: string; message: string }

/** Validation for signing. Drafts can be saved incomplete. Required fields accept a non-value with a reason, never an invented value. */
export function validate(form: FormVersion, answers: Answers): ValidationError[] {
  const errors: ValidationError[] = [];
  for (const s of form.sections) {
    for (const f of s.fields) {
      if (!isVisible(f, s, answers)) continue;
      const a = answers[f.id];
      if (isRequired(f, answers) && !present(a)) {
        errors.push({ fieldId: f.id, message: `${f.label} is required. If it cannot be recorded, choose a reason such as "not assessed".` });
        continue;
      }
      if (a?.nonValue && !a.reason?.trim() && isRequired(f, answers)) {
        errors.push({ fieldId: f.id, message: `Give a reason why ${f.label.toLowerCase()} is ${a.nonValue.replace('-', ' ')}.` });
      }
      if ((f.type === 'number' || f.type === 'quantity') && a?.value !== undefined && a.value !== '') {
        const n = Number(a.value);
        if (Number.isNaN(n)) errors.push({ fieldId: f.id, message: `${f.label} must be a number.` });
        else if ((f.range?.min !== undefined && n < f.range.min) || (f.range?.max !== undefined && n > f.range.max)) {
          errors.push({ fieldId: f.id, message: `${f.label} must be between ${f.range?.min ?? '−∞'} and ${f.range?.max ?? '∞'} ${f.unit ?? ''} (data-entry range, not a clinical threshold).` });
        }
      }
    }
  }
  return errors;
}

/** Clears answers to fields that became hidden, so hidden data never gets signed. */
export function pruneHidden(form: FormVersion, answers: Answers): Answers {
  const out: Answers = {};
  for (const s of form.sections) for (const f of s.fields) if (answers[f.id] && isVisible(f, s, answers)) out[f.id] = answers[f.id];
  return out;
}
