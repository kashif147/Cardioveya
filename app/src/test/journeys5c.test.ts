import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../store/store';
import { FORMS } from '../forms/definitions';
import { validate } from '../forms/engine';

const st = () => useStore.getState();
const as = (u: string) => st().switchUser(u);

describe('J3 ACS, procedure, discharge and rehab', () => {
  beforeEach(() => st().resetDemo());

  it('readiness: open items block scheduling; N/A needs a reason; cath nurse can update, GP cannot', () => {
    as('u-taufa');
    const r = st().advanceProcedure('pc1', 'scheduled');
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/Consent documented.*renal/);
    expect(st().setChecklistItem('pc1', 'ck2', 'na').ok).toBe(false);
    expect(st().setChecklistItem('pc1', 'ck2', 'done').ok).toBe(true);
    expect(st().setChecklistItem('pc1', 'ck4', 'done').ok).toBe(true);
    expect(st().advanceProcedure('pc1', 'scheduled').ok).toBe(true);
    expect(st().setChecklistItem('pc1', 'ck1', 'open').ok).toBe(false); // locked once scheduled
    as('u-lim');
    expect(st().advanceProcedure('pc1', 'in-lab').ok).toBe(false);
    expect(st().audit[0]).toMatchObject({ outcome: 'denied', action: 'procedure.update' });
  });

  it('discharge needs a signed shared-care summary built from the record; GP acknowledges', () => {
    as('u-okafor');
    expect(st().advanceProcedure('pc0', 'discharged').ok).toBe(false);
    const d = st().draftDischargeSummary('pc0');
    expect(d.ok).toBe(true);
    const com = st().communications.find((c) => c.id === d.id)!;
    expect(com.kind).toBe('discharge-summary');
    expect(com.body).toMatch(/Ticagrelor/);
    expect(com.body).toMatch(/Cardiac rehab referral/);
    expect(st().advanceProcedure('pc0', 'discharged').ok).toBe(false); // still draft
    expect(st().advanceCommunication(com.id, 'signed').ok).toBe(true);
    expect(st().advanceProcedure('pc0', 'discharged').ok).toBe(true);
    expect(st().advanceCommunication(com.id, 'sent').ok).toBe(true);
    expect(st().advanceCommunication(com.id, 'delivered').ok).toBe(true);
    as('u-lim');
    expect(st().advanceCommunication(com.id, 'acknowledged').ok).toBe(true);
  });

  it('rehab: intake → active needs planned sessions; missed session needs reason and creates follow-up; completion needs attendance', () => {
    as('u-carter');
    expect(st().advanceRehab('re1', 'intake').ok).toBe(true);
    expect(st().tasks.find((t) => t.title === 'Cardiac rehab referral')!.status).toBe('completed');
    expect(st().advanceRehab('re1', 'active').ok).toBe(false);
    expect(st().advanceRehab('re1', 'active', { sessionsPlanned: 12 }).ok).toBe(true);
    expect(st().advanceRehab('re1', 'completed').ok).toBe(false);
    expect(st().recordRehabSession('re1', false).ok).toBe(false);
    expect(st().recordRehabSession('re1', false, 'Transport unavailable').ok).toBe(true);
    expect(st().tasks.find((t) => t.title === 'Follow up missed rehab session')).toBeTruthy();
    expect(st().recordRehabSession('re1', true).ok).toBe(true);
    expect(st().advanceRehab('re1', 'completed').ok).toBe(true);
  });

  it('F05 is a published retrospective form; F18 is a draft that cannot be signed', () => {
    expect(FORMS.find((f) => f.formId === 'F05')!.lifecycle).toBe('published');
    const r = st().saveForm({ patientId: 'p3', formId: 'F18', answers: { 'ep.indication': { value: 'x' }, 'ep.summary': { value: 'y' } }, sign: true });
    expect(r.ok).toBe(false);
    expect(st().saveForm({ patientId: 'p3', formId: 'F18', answers: {}, sign: false }).ok).toBe(true);
  });
});

describe('J4 device follow-up', () => {
  beforeEach(() => st().resetDemo());

  it('alerts need a full review note; routine transmission clears in one action; duplicates ignored; actions create tasks', () => {
    as('u-hughes');
    expect(st().reviewTransmission('tx1', 'no-action').ok).toBe(false);
    expect(st().reviewTransmission('tx2', 'no-action').ok).toBe(true);
    expect(st().reviewTransmission('tx1', 'escalate', 'Episodes reviewed; known AF? EP to advise.').ok).toBe(true);
    expect(st().tasks.find((t) => t.relatedId === 'tx1')).toMatchObject({ title: 'EP review of device alert', priority: 'urgent' });
    expect(st().tasks.find((t) => t.title === 'Review device interrogation')!.status).toBe('completed');
    const n = st().transmissions.length;
    expect(st().simulateTransmission('dv1', 'scheduled', 'tx2').ok).toBe(true);
    expect(st().transmissions.length).toBe(n);
    expect(st().audit[0].action).toBe('integration.duplicate-ignored');
    expect(st().simulateTransmission('dv1', 'alert').ok).toBe(true);
    expect(st().transmissions.length).toBe(n + 1);
  });

  it('roles without device.review are refused and audited', () => {
    as('u-carter');
    expect(st().reviewTransmission('tx2', 'no-action').ok).toBe(false);
    expect(st().audit[0].outcome).toBe('denied');
  });
});

describe('J5 valve and Heart Team', () => {
  beforeEach(() => st().resetDemo());

  it('list → record discussion with required elements → sign creates action task and GP letter', () => {
    expect(st().recordMdtDiscussion('mdt1', { participants: ['u-walker', 'u-reid'] }).ok).toBe(false); // not listed
    expect(st().listMdtCase('mdt1').ok).toBe(true);
    const missing = st().recordMdtDiscussion('mdt1', { participants: ['u-ward'], decision: 'x' });
    expect(!missing.ok && missing.reason).toMatch(/two participants.*consultant.*options.*preference.*owner.*review/);
    expect(st().recordMdtDiscussion('mdt1', { participants: ['u-walker', 'u-reid', 'u-ward'], options: 'Surveillance; intervention', preference: 'Prefers to defer', decision: 'Surveillance with early review', dissent: '', ownerId: 'u-walker', reviewDate: new Date().toISOString() }).ok).toBe(true);
    as('u-okafor');
    expect(st().signMdt('mdt1').ok).toBe(false); // registrar cannot sign MDT
    as('u-walker');
    expect(st().signMdt('mdt1').ok).toBe(true);
    expect(st().tasks.find((t) => t.relatedId === 'mdt1')!.title).toBe('Act on Heart Team decision');
    expect(st().communications.find((c) => c.relatedId === 'mdt1')!.status).toBe('draft');
    expect(st().tasks.find((t) => t.title === 'Prepare Heart Team case')!.status).toBe('completed');
  });

  it('F09 requires severity as stated in the source report and patient preference', () => {
    const errs = validate(FORMS.find((f) => f.formId === 'F09')!, { 'valve.valve': { value: 'aortic' }, 'valve.lesion': { value: 'stenosis' } });
    expect(errs.map((e) => e.fieldId)).toEqual(expect.arrayContaining(['valve.severity', 'valve.echo-ref', 'valve.preference']));
  });
});

describe('J6 cardio-oncology', () => {
  beforeEach(() => st().resetDemo());

  it('surveillance needs a clinician due date; request creates an order; joint decision letter acknowledged as external reply', () => {
    expect(st().addSurveillance({ patientId: 'p4', planId: 'pl5', test: 'D10', testLabel: 'Laboratory', due: '' }).ok).toBe(false);
    const orders = st().orders.length;
    expect(st().requestSurveillance('sv1').ok).toBe(true);
    expect(st().orders.length).toBe(orders + 1);
    expect(st().surveillance.find((x) => x.id === 'sv1')!.status).toBe('requested');
    const l = st().draftLetter({ patientId: 'p4', kind: 'specialist-letter', to: 'Oncology', subject: 'Joint decision', body: 'Continue therapy; repeat echo as planned.' });
    expect(l.ok).toBe(true);
    for (const s of ['signed', 'sent', 'delivered', 'acknowledged'] as const) expect(st().advanceCommunication(l.id!, s).ok).toBe(true);
    // Oncology data are not part of the editable store (read-only fixture).
    expect(Object.keys(st())).not.toContain('oncology');
  });
});

describe('J7 prevention and monitoring', () => {
  beforeEach(() => st().resetDemo());

  it('F04 needs model name, risk result and goals once a model is chosen; nothing is calculated', () => {
    const f04 = FORMS.find((f) => f.formId === 'F04')!;
    const base = { 'prev.smoking': { value: 'former' }, 'prev.diabetes': { value: false }, 'prev.ckd': { value: false }, 'prev.prior-cvd': { value: false }, 'obs.sbp': { value: '141' }, 'prev.goals': { value: 'BP and lipids goals agreed' } };
    expect(validate(f04, { ...base }).map((e) => e.fieldId)).toContain('prev.risk-model');
    expect(validate(f04, { ...base, 'prev.risk-model': { value: 'country-pack' } }).map((e) => e.fieldId)).toEqual(expect.arrayContaining(['prev.risk-model-name', 'prev.risk-result']));
    as('u-walker');
    const r = st().saveForm({ patientId: 'p7', formId: 'F04', answers: { ...base, 'prev.risk-model': { value: 'country-pack' }, 'prev.risk-model-name': { value: 'Demo model v1' }, 'prev.risk-result': { value: '12' } }, sign: true });
    expect(r.ok).toBe(true);
  });

  it('amendment keeps the original, needs a reason, and is audited', () => {
    const answers = { 'obs.sbp': { value: '112' }, 'obs.dbp': { value: '70' }, 'bp.position': { value: 'seated' }, 'obs.hr': { value: '72' } };
    const a = st().saveForm({ patientId: 'p1', formId: 'F03', answers, sign: true });
    expect(st().saveForm({ patientId: 'p1', formId: 'F03', answers, sign: true, amendsId: a.id }).ok).toBe(false);
    const b = st().saveForm({ patientId: 'p1', formId: 'F03', answers: { ...answers, 'obs.hr': { value: '74' } }, sign: true, amendsId: a.id, amendReason: 'Transcription error' });
    expect(b.ok).toBe(true);
    expect(st().formResponses.find((r) => r.id === a.id)!.status).toBe('amended');
    expect(st().formResponses.find((r) => r.id === b.id)).toMatchObject({ status: 'signed', amends: a.id });
    expect(st().audit[0]).toMatchObject({ action: 'form.amend', reason: 'Transcription error' });
  });

  it('feed review: escalation needs a note and creates an urgent task; GP cannot review', () => {
    as('u-tane');
    expect(st().reviewFeed('f3', 'escalated').ok).toBe(false);
    expect(st().reviewFeed('f3', 'escalated', 'Readings higher this week; clinician to review').ok).toBe(true);
    expect(st().tasks[0]).toMatchObject({ priority: 'urgent', patientId: 'p7' });
    as('u-lim');
    expect(st().reviewFeed('f3', 'no-action').ok).toBe(false);
  });
});
