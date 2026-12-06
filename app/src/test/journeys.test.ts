import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from '../store/store';
import { computeChecks } from '../routes/PatientMedications';

const st = () => useStore.getState();
const as = (u: string) => st().switchUser(u);

describe('J1 heart failure: referral → plan → results → titration → GP letter', () => {
  beforeEach(() => st().resetDemo());

  it('referral: admin routes to triage, cannot accept; consultant accepts only with urgency; booking task created', () => {
    as('u-brown');
    expect(st().actOnReferral('r3', 'triage').ok).toBe(true);
    expect(st().actOnReferral('r3', 'accept', { urgency: 'routine' }).ok).toBe(false);
    expect(st().audit.find((a) => a.outcome === 'denied' && a.objectRef === 'r3')).toBeTruthy();
    as('u-walker');
    expect(st().actOnReferral('r3', 'accept').ok).toBe(false);
    expect(st().actOnReferral('r3', 'accept', { urgency: 'routine' }).ok).toBe(true);
    expect(st().referrals.find((r) => r.id === 'r3')!.state).toBe('accepted');
    expect(st().tasks.find((t) => t.relatedId === 'r3' && t.title === 'Book first appointment')).toBeTruthy();
    expect(st().actOnReferral('r3', 'decline', { reason: 'x' }).ok).toBe(false); // accepted → declined not allowed
  });

  it('only published template versions activate; duplicate active template refused', () => {
    expect(st().activatePlan({ patientId: 'p1', templateId: 'tpl-hf', version: '1.1', conditionIds: ['c1'], goals: [] }).ok).toBe(false);
    expect(st().activatePlan({ patientId: 'p1', templateId: 'tpl-hf', version: '1.0', conditionIds: ['c1'], goals: [] }).ok).toBe(false);
  });

  it('results: pending eGFR stays unknown; preliminary cannot be acknowledged; final then amended reopens review', () => {
    const prelim = st().reports.find((r) => r.id === 'rep2')!;
    expect(prelim.items.find((i) => i.code === 'lab.egfr')!.value).toBeNull();
    expect(st().acknowledgeReport('rep2').ok).toBe(false);

    expect(st().simulateResult('ord1', 'final').ok).toBe(true);
    const fin = st().reports.filter((r) => r.orderId === 'ord1').sort((a, b) => b.version - a.version)[0];
    expect(fin).toMatchObject({ status: 'final', version: 2, previousVersionId: 'rep2' });
    expect(st().observations.some((o) => o.id === 'o-pending-egfr')).toBe(false); // placeholder replaced by real value
    expect(st().acknowledgeReport(fin.id).ok).toBe(true);
    expect(st().tasks.find((t) => t.relatedId === fin.id)!.status).toBe('completed');

    const auditBefore = st().audit.length;
    const repsBefore = st().reports.length;
    expect(st().simulateResult('ord1', 'final', true).ok).toBe(true); // duplicate message
    expect(st().reports.length).toBe(repsBefore);
    expect(st().audit.length).toBe(auditBefore + 1);
    expect(st().audit[0].action).toBe('integration.duplicate-ignored');

    expect(st().simulateResult('ord1', 'amended').ok).toBe(true);
    const am = st().reports.filter((r) => r.orderId === 'ord1').sort((a, b) => b.version - a.version)[0];
    expect(am.status).toBe('amended');
    expect(st().tasks.find((t) => t.relatedId === am.id)!.title).toMatch(/AMENDED/);
    const k = st().observations.find((o) => o.source.sourceId === am.id && o.code === 'lab.potassium')!;
    expect(k.amends).toBeTruthy();
  });

  it('titration checks flag pending eGFR and are acknowledged before signing; sign supersedes and creates follow-ups', () => {
    const s0 = st();
    const checks = computeChecks({ obs: s0.observations.filter((o) => o.patientId === 'p1'), med: s0.medications.find((m) => m.id === 'm2'), feeds: s0.feeds.filter((f) => f.patientId === 'p1'), openRec: s0.reconciliation.filter((r) => r.patientId === 'p1' && r.status === 'open').length });
    expect(checks.some((c) => c.id === 'lab.egfr-unknown')).toBe(true);
    const ids = checks.map((c) => c.id);

    as('u-tane'); // HF nurse can propose but not sign
    expect(st().signChange('mc1', ids, ids).ok).toBe(false);
    as('u-walker');
    expect(st().signChange('mc1', ids, ids.slice(1)).ok).toBe(false); // one check unacknowledged
    const r = st().signChange('mc1', ids, ids);
    expect(r.ok).toBe(true);
    const meds = st().medications.filter((m) => m.patientId === 'p1' && m.medicine === 'Bisoprolol');
    expect(meds.find((m) => m.id === 'm2')!.status).toBe('superseded');
    const nu = meds.find((m) => m.supersedes === 'm2')!;
    expect(nu).toMatchObject({ status: 'active', dose: '5 mg' });
    expect(st().tasks.find((t) => t.relatedId === 'mc1' && /Repeat potassium/.test(t.title))).toBeTruthy();
    expect(st().communications.find((c) => c.relatedId === 'mc1')!.status).toBe('draft');
    expect(st().medicationChanges.find((c) => c.id === 'mc1')!.acknowledgedFlags).toEqual(ids);
  });

  it('nurse practitioner signing is limited to scope; out-of-scope attempt is refused and audited', () => {
    as('u-tane');
    const p = st().proposeChange({ patientId: 'p1', medicationId: 'm4', medicine: 'Dapagliflozin', fromDose: '10 mg', fromFrequency: 'once daily', toDose: 'hold', toFrequency: '', kind: 'dose-change', rationale: 'Test', observationsReviewed: [], monitoring: { title: 'Check', due: new Date().toISOString(), ownerId: 'u-tane' }, notifyGp: false });
    expect(p.ok).toBe(true);
    as('u-fischer');
    const r = st().signChange(p.id!, [], []);
    expect(r.ok).toBe(false);
    expect(st().audit[0]).toMatchObject({ outcome: 'denied', action: 'medication.sign' });
  });

  it('GP letter: clinician signs and sends; only the GP role can acknowledge', () => {
    expect(st().communications.find((c) => c.id === 'com1')!.status).toBe('delivered');
    expect(st().advanceCommunication('com1', 'acknowledged').ok).toBe(false);
    expect(st().audit[0]).toMatchObject({ outcome: 'denied', action: 'communication.acknowledge' });
    as('u-lim');
    expect(st().advanceCommunication('com1', 'acknowledged').ok).toBe(true);
    expect(st().advanceCommunication('com1', 'sent').ok).toBe(false); // no going backwards
  });
});

describe('J2 atrial fibrillation: concurrent plans, reconciliation, ECG', () => {
  beforeEach(() => st().resetDemo());

  it('activating an AF plan beside HF links the shared renal task instead of duplicating it', () => {
    expect(st().changePlanStatus('pl2', 'closed', '').ok).toBe(false);
    expect(st().changePlanStatus('pl2', 'closed', 'Re-baselining for demo').ok).toBe(true);
    const before = st().tasks.filter((t) => t.patientId === 'p1' && t.title === 'Review potassium and renal labs').length;
    const r = st().activatePlan({ patientId: 'p1', templateId: 'tpl-af', version: '2.1', conditionIds: ['c2'], goals: ['Stroke prevention decision documented'] });
    expect(r.ok).toBe(true);
    const renal = st().tasks.filter((t) => t.patientId === 'p1' && t.title === 'Review potassium and renal labs');
    expect(renal.length).toBe(before);
    expect(renal[0].planIds).toEqual(expect.arrayContaining(['pl1', r.id]));
    expect(st().plans.filter((p) => p.patientId === 'p1' && p.status === 'active').length).toBe(2);
  });

  it('pharmacist resolves a reconciliation discrepancy only with a reason', () => {
    as('u-raman');
    expect(st().resolveReconciliation('rc2', 'This service list is correct', '').ok).toBe(false);
    expect(st().resolveReconciliation('rc2', 'This service list is correct', 'Dose reduced for renal function by consultant').ok).toBe(true);
    expect(st().reconciliation.find((r) => r.id === 'rc2')).toMatchObject({ status: 'resolved', resolvedBy: 'u-raman' });
    // No prescription was created or changed by reconciliation.
    expect(st().medications.filter((m) => m.patientId === 'p2' && m.medicine === 'Apixaban')).toHaveLength(1);
  });

  it('ECG keeps machine statement separate; acknowledgement is role-limited', () => {
    expect(st().reports.find((r) => r.id === 'rep3')!.machineFindings).toMatch(/unconfirmed/);
    as('u-brown');
    expect(st().acknowledgeReport('rep3').ok).toBe(false);
    as('u-okafor');
    expect(st().acknowledgeReport('rep3').ok).toBe(true);
  });
});
