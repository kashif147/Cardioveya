import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../store/store';

const st = () => useStore.getState();
const valid = { 'obs.sbp': { value: '112' }, 'obs.dbp': { value: '70' }, 'bp.position': { value: 'seated' }, 'obs.hr': { value: '72' } };

describe('store: permissions, audit, state transitions', () => {
  beforeEach(() => st().resetDemo());

  it('denies signing for a role without permission, enforced in the store and audited', () => {
    st().switchUser('u-brown'); // booking administrator
    const r = st().saveForm({ patientId: 'p1', formId: 'F03', answers: valid, sign: true });
    expect(r.ok).toBe(false);
    expect(st().formResponses).toHaveLength(0);
    expect(st().audit.find((a) => a.outcome === 'denied' && a.action === 'assessment.sign')).toBeTruthy();
  });

  it('signing writes observations with units and a timeline event; draft does not', () => {
    const before = st().observations.length;
    const draft = st().saveForm({ patientId: 'p1', formId: 'F03', answers: { 'obs.sbp': { value: '112' } }, sign: false });
    expect(draft.ok).toBe(true);
    expect(st().observations.length).toBe(before);
    const signed = st().saveForm({ responseId: draft.ok ? draft.id : undefined, patientId: 'p1', formId: 'F03', answers: valid, sign: true });
    expect(signed.ok).toBe(true);
    const sbp = st().observations.filter((o) => o.code === 'obs.sbp' && o.source.sourceId === (signed.ok ? signed.id : ''));
    expect(sbp[0]).toMatchObject({ value: 112, unit: 'mm[Hg]', context: 'seated' });
    expect(st().timeline[0].title).toMatch(/F03 Examination v1.0 signed/);
    expect(st().formResponses[0].formVersion).toBe('1.0');
  });

  it('signed records cannot be edited in place', () => {
    const r = st().saveForm({ patientId: 'p1', formId: 'F03', answers: valid, sign: true });
    const again = st().saveForm({ responseId: r.ok ? r.id : undefined, patientId: 'p1', formId: 'F03', answers: valid, sign: false });
    expect(again.ok).toBe(false);
  });

  it('a failed save keeps nothing half-written and reports the failure', () => {
    st().setFailNextSave(true);
    const r = st().saveForm({ patientId: 'p1', formId: 'F03', answers: valid, sign: false });
    expect(r.ok).toBe(false);
    expect(st().formResponses).toHaveLength(0);
    expect(st().failNextSave).toBe(false);
  });

  it('deferring a task requires a reason; transitions are recorded', () => {
    expect(st().updateTask('t2', 'deferred').ok).toBe(false);
    expect(st().updateTask('t2', 'deferred', 'Awaiting lab result').ok).toBe(true);
    const t = st().tasks.find((x) => x.id === 't2')!;
    expect(t.status).toBe('deferred');
    expect(t.history.at(-1)).toMatchObject({ action: 'deferred', reason: 'Awaiting lab result' });
    expect(st().updateTask('t2', 'completed').ok).toBe(true);
    expect(st().updateTask('t2', 'acknowledged').ok).toBe(false); // completed is terminal
  });

  it('AI rejection needs a reason; decisions are audited and nothing else is written', () => {
    const obs = st().observations.length;
    expect(st().decideAI('ai-p1-preconsult', 'p1', { status: 'rejected' }).ok).toBe(false);
    expect(st().decideAI('ai-p1-preconsult', 'p1', { status: 'rejected', reason: 'Omits recent admission' }).ok).toBe(true);
    expect(st().aiDecisions['ai-p1-preconsult'].status).toBe('rejected');
    expect(st().audit[0].action).toBe('ai.rejected');
    expect(st().observations.length).toBe(obs);
  });

  it('the pending eGFR is unknown, never a value', () => {
    const egfr = st().observations.filter((o) => o.patientId === 'p1' && o.code === 'lab.egfr').sort((a, b) => b.clinicalTime.localeCompare(a.clinicalTime))[0];
    expect(egfr.value).toBeNull();
    expect(egfr.nonValue).toBe('unknown');
  });

  it('country switch changes pack and site, not clinical data', () => {
    const obs = JSON.stringify(st().observations);
    st().setCountry('UK');
    expect(st().country).toBe('UK');
    expect(st().sites.find((s) => s.id === st().siteId)!.country).toBe('UK');
    expect(JSON.stringify(st().observations)).toBe(obs);
  });

  it('reset restores the seed', () => {
    st().updateTask('t1', 'completed');
    st().resetDemo();
    expect(st().tasks.find((t) => t.id === 't1')!.status).toBe('assigned');
    expect(st().audit).toHaveLength(0);
  });
});
