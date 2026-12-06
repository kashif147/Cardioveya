import { describe, expect, it } from 'vitest';
import { F03_EXAMINATION_V1 as F } from '../forms/definitions';
import { isRequired, isVisible, pruneHidden, validate } from '../forms/engine';

const field = (id: string) => {
  for (const s of F.sections) for (const f of s.fields) if (f.id === id) return { f, s };
  throw new Error(id);
};

describe('forms engine', () => {
  it('requires required fields when signing and names them', () => {
    const errs = validate(F, {});
    expect(errs.map((e) => e.fieldId)).toEqual(expect.arrayContaining(['obs.sbp', 'obs.hr']));
  });

  it('makes conditional fields required only when their condition holds', () => {
    const { f } = field('obs.dbp');
    expect(isRequired(f, {})).toBe(false);
    expect(isRequired(f, { 'obs.sbp': { value: '120' } })).toBe(true);
  });

  it('shows conditional fields only when relevant', () => {
    const { f, s } = field('hr.ecg-advised');
    expect(isVisible(f, s, { 'hr.rhythm': { value: 'regular' } })).toBe(false);
    expect(isVisible(f, s, { 'hr.rhythm': { value: 'irregular' } })).toBe(true);
  });

  it('accepts a non-value for a required field only with a reason (never forces invented data)', () => {
    const base = { 'obs.hr': { value: '70' } };
    expect(validate(F, { ...base, 'obs.sbp': { nonValue: 'declined' } }).some((e) => e.fieldId === 'obs.sbp')).toBe(true);
    expect(validate(F, { ...base, 'obs.sbp': { nonValue: 'declined', reason: 'Patient declined cuff' } })).toEqual([]);
  });

  it('applies data-entry ranges and rejects non-numbers', () => {
    expect(validate(F, { 'obs.sbp': { value: '1000' }, 'obs.dbp': { value: '70' }, 'bp.position': { value: 'seated' }, 'obs.hr': { value: '70' } })[0].fieldId).toBe('obs.sbp');
    expect(validate(F, { 'obs.sbp': { value: 'abc' }, 'obs.dbp': { value: '70' }, 'bp.position': { value: 'seated' }, 'obs.hr': { value: '70' } })[0].message).toMatch(/number/);
  });

  it('drops answers to fields that became hidden so they are never signed', () => {
    const pruned = pruneHidden(F, { 'exam.oedema': { value: 'none' }, 'exam.oedema-extent': { value: 'ankles' } });
    expect(pruned['exam.oedema-extent']).toBeUndefined();
  });
});
