import type { Communication, DiagnosticOrder, DiagnosticReport, MedicationChange, PlanTemplateVersion, ReconciliationItem } from '../domain/types';
import { d, future } from './seed';

// Gate 5 synthetic fixtures. Templates are workflow structures, not prescribing protocols:
// no doses, thresholds or intervals are encoded; the clinician enters them.

export const planTemplates: PlanTemplateVersion[] = [
  { templateId: 'tpl-hf', title: 'Heart failure', version: '1.0', status: 'published', conditionHint: 'Heart failure', reviewIntervalDays: null,
    defaultTasks: [{ title: 'Confirm HF phenotype with EF method and date', ownerRole: 'consultant', dueInDays: 14 }, { title: 'Medication optimisation review', ownerRole: 'hf-nurse', dueInDays: 14 }, { title: 'Patient education and daily weights', ownerRole: 'hf-nurse', dueInDays: 7 }],
    goalPrompts: ['Medication goal (clinician-defined target or maximum tolerated)', 'Symptom and functional goal', 'Self-management goal agreed with patient'] },
  { templateId: 'tpl-af', title: 'Atrial fibrillation', version: '2.1', status: 'published', conditionHint: 'Atrial fibrillation', reviewIntervalDays: null,
    defaultTasks: [{ title: 'Record stroke and bleeding risk assessment (tool and version)', ownerRole: 'consultant', dueInDays: 7 }, { title: 'Anticoagulation review (F15)', ownerRole: 'pharmacist', dueInDays: 14 }, { title: 'Review potassium and renal labs', ownerRole: 'hf-nurse', dueInDays: 14 }],
    goalPrompts: ['Stroke prevention decision documented', 'Rate or rhythm strategy agreed with patient'] },
  { templateId: 'tpl-postpci', title: 'Post PCI', version: '1.0', status: 'published', conditionHint: 'Myocardial infarction', reviewIntervalDays: null,
    defaultTasks: [{ title: 'Medication reconciliation after PCI', ownerRole: 'pharmacist', dueInDays: 2 }, { title: 'Cardiac rehab referral', ownerRole: 'rehab', dueInDays: 7 }], goalPrompts: ['Antithrombotic plan with intended review or stop date'] },
  { templateId: 'tpl-co', title: 'Cardio-oncology surveillance', version: '1.0', status: 'published', conditionHint: 'Cardiotoxicity', reviewIntervalDays: null, defaultTasks: [{ title: 'Baseline cardiac assessment', ownerRole: 'consultant', dueInDays: 14 }], goalPrompts: ['Surveillance plan agreed with oncology'] },
  { templateId: 'tpl-device', title: 'Device follow-up', version: '1.2', status: 'published', conditionHint: 'pacemaker', reviewIntervalDays: null, defaultTasks: [{ title: 'Review device interrogation', ownerRole: 'physiologist', dueInDays: 7 }], goalPrompts: [] },
  { templateId: 'tpl-valve', title: 'Valve surveillance', version: '1.0', status: 'published', conditionHint: 'valve', reviewIntervalDays: null, defaultTasks: [{ title: 'Prepare Heart Team case', ownerRole: 'consultant', dueInDays: 14 }], goalPrompts: ['Surveillance or intervention decision with patient preference'] },
  { templateId: 'tpl-prev', title: 'Prevention', version: '1.0', status: 'published', conditionHint: 'Hypertension', reviewIntervalDays: null, defaultTasks: [{ title: 'Prevention review with home BP', ownerRole: 'consultant', dueInDays: 28 }], goalPrompts: ['BP goal agreed with patient', 'Lipid goal agreed with patient', 'Lifestyle goal'] },
  { templateId: 'tpl-hf', title: 'Heart failure', version: '1.1', status: 'draft', conditionHint: 'Heart failure', reviewIntervalDays: null, defaultTasks: [], goalPrompts: [] },
];

export const medicationChanges: MedicationChange[] = [
  {
    id: 'mc1', patientId: 'p1', medicationId: 'm2', medicine: 'Bisoprolol', fromDose: '2.5 mg', fromFrequency: 'once daily', toDose: '5 mg', toFrequency: 'once daily', kind: 'dose-change',
    rationale: 'Tolerating current dose; HR and BP as charted; no adverse effects reported on phone review; patient agrees.',
    observationsReviewed: ['obs.hr', 'obs.sbp', 'lab.potassium', 'obs.weight'], status: 'review', proposedBy: 'u-tane', proposedAt: d(2, 1),
    monitoring: { title: 'Repeat potassium and renal labs after bisoprolol change', due: future(10), ownerId: 'u-tane' }, notifyGp: true, acknowledgedFlags: [],
  },
];

export const reconciliation: ReconciliationItem[] = [
  { id: 'rc1', patientId: 'p1', medicine: 'Apixaban', hospital: '5 mg twice daily (started 45 d ago)', gp: '5 mg twice daily (GP list shows start 3 months earlier)', patientReported: 'Taking twice daily', discrepancy: 'start-date', status: 'open' },
  { id: 'rc2', patientId: 'p2', medicine: 'Apixaban', hospital: '2.5 mg twice daily', gp: '5 mg twice daily', patientReported: 'Not sure of strength', discrepancy: 'dose', status: 'open' },
  { id: 'rc3', patientId: 'p2', medicine: 'Aspirin', gp: '100 mg once daily', patientReported: 'Takes it most days', discrepancy: 'missing-from-list', status: 'open' },
  { id: 'rc4', patientId: 'p2', medicine: 'Metoprolol succinate', hospital: '47.5 mg once daily', gp: '47.5 mg once daily', patientReported: 'Taking', discrepancy: 'none', status: 'resolved', resolution: 'Lists agree', resolvedBy: 'u-raman', resolvedAt: d(30) },
];

export const orders: DiagnosticOrder[] = [
  { id: 'ord1', patientId: 'p1', test: 'D10', testLabel: 'Renal function and electrolytes', reason: 'Monitoring after medication change', priority: 'routine', requesterId: 'u-tane', requestedAt: d(8, 20), status: 'in-progress', accession: 'ORD-55120', planIds: ['pl1', 'pl2'] },
  { id: 'ord2', patientId: 'p1', test: 'D02', testLabel: 'Transthoracic echo', reason: 'Baseline LV function', priority: 'routine', requesterId: 'u-walker', requestedAt: d(500), status: 'completed', accession: 'ECH-10021', planIds: ['pl1'] },
  { id: 'ord3', patientId: 'p2', test: 'D01', testLabel: '12-lead ECG', reason: 'AF rate review', priority: 'routine', requesterId: 'u-okafor', requestedAt: d(7), status: 'completed', accession: 'ECG-30112', planIds: ['pl3'] },
];

export const reports: DiagnosticReport[] = [
  { id: 'rep1', orderId: 'ord2', patientId: 'p1', test: 'D02', status: 'final', version: 1, issuedAt: d(479), items: [{ code: 'echo.ef', label: 'LVEF (biplane)', value: 32, unit: '%' }], conclusion: 'Reduced LV systolic function (synthetic report).', source: { system: 'mock-pacs', sourceId: 'ECH-10021' }, viewerLink: 'mock-pacs://study/ECH-10021', acknowledgedBy: 'u-walker', acknowledgedAt: d(478) },
  { id: 'rep2', orderId: 'ord1', patientId: 'p1', test: 'D10', status: 'preliminary', version: 1, issuedAt: d(8, 22), items: [{ code: 'lab.potassium', label: 'Potassium', value: 4.6, unit: 'mmol/L', range: 'per lab' }, { code: 'lab.egfr', label: 'eGFR', value: null, unit: 'mL/min/1.73m2', range: 'per lab' }], conclusion: 'eGFR pending at the laboratory.', source: { system: 'mock-lis', sourceId: 'ORD-55120' } },
  { id: 'rep3', orderId: 'ord3', patientId: 'p2', test: 'D01', status: 'final', version: 1, issuedAt: d(7, 3), items: [{ code: 'ecg.rate', label: 'Ventricular rate', value: 94, unit: '/min' }], machineFindings: 'Machine statement: atrial fibrillation (unconfirmed).', conclusion: 'Clinician interpretation pending.', source: { system: 'mock-ecg', sourceId: 'ECG-30112' }, viewerLink: 'mock-ecg://ecg/ECG-30112' },
];

export const communications: Communication[] = [
  { id: 'com1', patientId: 'p1', kind: 'gp-letter', to: 'Dr K Lim (GP, demo)', subject: 'Bisoprolol change', body: 'Synthetic letter: bisoprolol changed; monitoring bloods requested.', status: 'delivered', createdBy: 'u-walker', createdAt: d(17), history: [{ at: d(17), status: 'signed' }, { at: d(17), status: 'sent' }, { at: d(17), status: 'delivered' }] },
];
