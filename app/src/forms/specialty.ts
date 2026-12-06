import type { FieldDef, FormVersion, Section } from './engine';

// Gate 5c specialty templates. Original structures informed by PRD §B field lists; not reproductions of
// official forms or licensed instruments. No clinical thresholds, scores or doses are encoded.
// Ranges are data-entry plausibility limits only. Clinical sign-off required before production.

const txt = (id: string, label: string, requiredness: FieldDef['requiredness'] = 'O', extra: Partial<FieldDef> = {}): FieldDef => ({ id, label, type: 'text', requiredness, ...extra });
const long = (id: string, label: string, requiredness: FieldDef['requiredness'] = 'O', extra: Partial<FieldDef> = {}): FieldDef => ({ id, label, type: 'longtext', requiredness, ...extra });
const yn = (id: string, label: string, requiredness: FieldDef['requiredness'] = 'O', extra: Partial<FieldDef> = {}): FieldDef => ({ id, label, type: 'boolean', requiredness, ...extra });
const date = (id: string, label: string, requiredness: FieldDef['requiredness'] = 'O', extra: Partial<FieldDef> = {}): FieldDef => ({ id, label, type: 'date', requiredness, ...extra });
const qty = (id: string, label: string, unit: string, min: number, max: number, requiredness: FieldDef['requiredness'] = 'O', extra: Partial<FieldDef> = {}): FieldDef => ({ id, label, type: 'quantity', unit, range: { min, max }, requiredness, ...extra });
const choice = (id: string, label: string, opts: string[], requiredness: FieldDef['requiredness'] = 'O', extra: Partial<FieldDef> = {}): FieldDef => ({
  id, label, type: 'choice', requiredness, options: opts.map((o) => ({ value: o.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label: o })), ...extra,
});
const form = (formId: string, title: string, tier: FormVersion['tier'], sections: Section[], lifecycle: FormVersion['lifecycle'] = 'published'): FormVersion => ({
  formId, title, version: '1.0', lifecycle, tier, sections, changeNote: 'Initial version (demo, Gate 5c).',
});
const NV_NA: FieldDef['allowNonValues'] = ['not-assessed', 'unknown'];

export const F04_PREVENTION = form('F04', 'Prevention assessment', 'T1', [
  { id: 'risk-factors', title: 'Risk factors', fields: [
    choice('prev.smoking', 'Smoking status', ['Never', 'Former', 'Current'], 'R', { allowNonValues: ['declined', 'unknown'] }),
    yn('prev.diabetes', 'Diabetes', 'R', { allowNonValues: ['unknown'] }),
    yn('prev.ckd', 'Chronic kidney disease', 'R', { allowNonValues: ['unknown'] }),
    yn('prev.prior-cvd', 'Prior cardiovascular disease', 'R', { allowNonValues: ['unknown'], help: 'If yes, primary prevention risk tools may not apply. Clinician judgement.' }),
    txt('prev.family-history', 'Family history (describe)', 'O', { allowNonValues: ['unknown', 'declined'] }),
    qty('obs.sbp', 'Systolic BP (this assessment)', 'mmHg', 40, 300, 'R', { allowNonValues: ['not-assessed'] }),
    qty('lab.total-chol', 'Total cholesterol (latest)', 'mmol/L', 0.5, 20, 'O', { allowNonValues: NV_NA }),
    qty('lab.hdl', 'HDL cholesterol (latest)', 'mmol/L', 0.1, 10, 'O', { allowNonValues: NV_NA }),
  ] },
  { id: 'risk', title: 'Risk assessment (clinician-entered)', fields: [
    { id: 'prev.risk-model', label: 'Risk model and version', type: 'choice', requiredness: 'R', allowNonValues: ['not-applicable'],
      options: [{ value: 'country-pack', label: 'Model from country pack list (record name and version below)' }, { value: 'other', label: 'Other local model' }],
      help: 'Cardioveya does not calculate risk. Choose the tool used outside the system; licensing and validity to be confirmed per country.' },
    txt('prev.risk-model-name', 'Model name and version as used', 'C', { requiredWhen: { field: 'prev.risk-model', op: 'hasValue' }, visibleWhen: { field: 'prev.risk-model', op: 'hasValue' } }),
    qty('prev.risk-result', 'Risk result as reported by the tool', '%', 0, 100, 'C', { requiredWhen: { field: 'prev.risk-model', op: 'hasValue' }, visibleWhen: { field: 'prev.risk-model', op: 'hasValue' }, allowNonValues: ['unknown'] }),
    long('prev.goals', 'Goals agreed with the patient', 'R'),
  ] },
]);

export const F05_CHEST_PAIN = form('F05', 'Chest pain / ACS event record', 'T1', [
  { id: 'event', title: 'Event documentation (retrospective, not emergency triage)', fields: [
    date('acs.onset', 'Symptom onset (date)', 'R', { allowNonValues: ['unknown'] }),
    txt('acs.onset-time', 'Symptom onset time as reported', 'O', { allowNonValues: ['unknown'] }),
    txt('acs.character', 'Character, location and radiation (as described)', 'O'),
    yn('acs.exertional', 'Related to exertion', 'O', { allowNonValues: ['unknown'] }),
    txt('acs.first-ecg-time', 'First ECG time (from source)', 'R', { allowNonValues: ['unknown'] }),
    txt('acs.troponin-times', 'Troponin sample times and assay (from source)', 'R', { allowNonValues: ['unknown'], help: 'Assay-specific; values stay in the laboratory report. No thresholds are applied here.' }),
    choice('acs.event-type', 'Event type (clinician-confirmed)', ['STEMI', 'NSTEMI', 'Unstable angina', 'Other / not ACS'], 'R'),
    txt('acs.decision-times', 'Transfer and decision times (from source)', 'O', { allowNonValues: ['unknown'] }),
  ] },
]);

export const F09_VALVE = form('F09', 'Valve assessment', 'T2', [
  { id: 'valve', title: 'Lesion', fields: [
    choice('valve.valve', 'Valve', ['Aortic', 'Mitral', 'Tricuspid', 'Pulmonary'], 'R'),
    choice('valve.lesion', 'Lesion', ['Stenosis', 'Regurgitation', 'Mixed'], 'R'),
    txt('valve.mechanism', 'Mechanism (as reported)', 'O'),
    txt('valve.severity', 'Severity as stated in the signed echo report', 'R', { allowNonValues: ['unknown'], help: 'Copied from the source report with its method; Cardioveya does not grade severity.' }),
    txt('valve.echo-ref', 'Echo report reference', 'R'),
  ] },
  { id: 'patient', title: 'Patient factors', fields: [
    txt('valve.symptoms', 'Symptoms (patient description)', 'O'),
    txt('valve.frailty', 'Frailty assessment (tool and result as recorded)', 'O', { allowNonValues: ['not-assessed'] }),
    txt('valve.surgical-risk', 'Surgical risk (tool and version as used)', 'O', { allowNonValues: ['not-assessed'] }),
    long('valve.preference', 'Patient preferences and priorities', 'R', { allowNonValues: ['not-assessed', 'declined'] }),
  ] },
], 'published');

export const F16_READINESS = form('F16', 'Procedure readiness', 'T2', [
  { id: 'ready', title: 'Readiness', fields: [
    yn('proc.identity', 'Identity confirmed with two identifiers', 'R'),
    yn('proc.consent', 'Consent documented', 'R'),
    txt('proc.indication', 'Indication', 'R'),
    choice('proc.access', 'Planned access', ['Radial', 'Femoral', 'Other', 'Not applicable'], 'O'),
    yn('proc.allergies-reviewed', 'Allergies reviewed (incl. contrast)', 'R'),
    yn('proc.renal-reviewed', 'Latest renal function reviewed', 'R', { allowNonValues: ['not-applicable'] }),
    yn('proc.meds-reviewed', 'Antithrombotic and other medicines reviewed per local policy', 'R'),
    yn('proc.fasting', 'Fasting per local policy', 'O', { allowNonValues: ['not-applicable'] }),
    long('proc.outstanding', 'Outstanding actions', 'O'),
  ] },
]);

export const F17_CATH = form('F17', 'Cath / PCI report', 'T2', [
  { id: 'cath', title: 'Procedure', fields: [
    choice('cath.access', 'Access', ['Radial', 'Femoral', 'Other'], 'R'),
    long('cath.findings', 'Vessels, segments and lesions (as reported)', 'R'),
    txt('cath.physiology', 'Pressure or physiology measurements (as recorded)', 'O', { allowNonValues: ['not-assessed'] }),
    txt('cath.devices', 'Devices used (from inventory, demo)', 'O', { allowNonValues: ['not-applicable'] }),
    qty('cath.contrast', 'Contrast volume', 'mL', 0, 2000, 'O', { allowNonValues: ['unknown'] }),
    txt('cath.radiation', 'Radiation dose (as recorded by system)', 'O', { allowNonValues: ['unknown'] }),
    choice('cath.complications', 'Complications', ['None', 'Yes'], 'R'),
    long('cath.complication-detail', 'Complication details', 'C', { requiredWhen: { field: 'cath.complications', op: 'eq', value: 'yes' }, visibleWhen: { field: 'cath.complications', op: 'eq', value: 'yes' } }),
    long('cath.result', 'Result and plan', 'R'),
  ] },
]);

export const F19_IMPLANT = form('F19', 'Implant record', 'T2', [
  { id: 'imp', title: 'Device', fields: [
    choice('dev.type', 'Device type', ['Pacemaker', 'ICD', 'CRT-P', 'CRT-D', 'Loop recorder'], 'R'),
    txt('dev.manufacturer', 'Manufacturer (demo)', 'R'), txt('dev.model', 'Model', 'R'), txt('dev.serial', 'Serial / UDI', 'R'),
    txt('dev.leads', 'Lead identifiers', 'O', { allowNonValues: ['not-applicable'] }),
    date('dev.implant-date', 'Implant date', 'R'), txt('dev.indication', 'Indication', 'R'),
  ] },
]);

export const F20_INTERROGATION = form('F20', 'Device interrogation', 'T2', [
  { id: 'int', title: 'Interrogation', fields: [
    txt('dev.transmission', 'Transmission or session time', 'R'),
    qty('device.battery', 'Battery longevity (as reported)', 'a', 0, 20, 'R', { allowNonValues: ['unknown'] }),
    txt('dev.lead-data', 'Lead impedance, sensing and thresholds (as reported)', 'O', { allowNonValues: ['not-assessed'] }),
    txt('dev.pacing-burden', 'Pacing percentage (as reported)', 'O', { allowNonValues: ['not-applicable'] }),
    long('dev.episodes', 'Arrhythmia episodes and therapies (as reported)', 'O'),
    choice('dev.action', 'Action', ['No action', 'Contact patient', 'Book clinic', 'Escalate to EP'], 'R'),
  ] },
]);

export const F21_RECOVERY = form('F21', 'Recovery', 'T2', [
  { id: 'rec', title: 'Recovery', fields: [
    qty('obs.sbp', 'Systolic BP', 'mmHg', 40, 300, 'R', { allowNonValues: ['not-assessed'] }),
    qty('obs.hr', 'Heart rate', '/min', 10, 300, 'R', { allowNonValues: ['not-assessed'] }),
    choice('rec.access-site', 'Access site', ['No concern', 'Concern recorded'], 'R'),
    long('rec.access-detail', 'Access site details and escalation', 'C', { requiredWhen: { field: 'rec.access-site', op: 'eq', value: 'concern-recorded' }, visibleWhen: { field: 'rec.access-site', op: 'eq', value: 'concern-recorded' } }),
    yn('rec.mobilised', 'Mobilised', 'O'),
    yn('rec.discharge-ready', 'Discharge readiness confirmed by clinician', 'R'),
  ] },
]);

export const F22_REHAB_INTAKE = form('F22', 'Rehabilitation intake', 'T2', [
  { id: 'intake', title: 'Intake', fields: [
    txt('rehab.index-event', 'Index event', 'R'),
    txt('rehab.functional', 'Functional capacity (test and result as recorded)', 'O', { allowNonValues: ['not-assessed'] }),
    txt('rehab.psychosocial', 'Psychosocial screen (licensed instrument pending; free text)', 'O', { allowNonValues: ['not-assessed', 'declined'], licence: { instrument: 'Psychosocial questionnaire', status: 'pending' } }),
    long('rehab.goals', 'Goals agreed with the patient', 'R'),
    txt('rehab.barriers', 'Barriers (transport, work, language)', 'O'),
  ] },
]);

export const F23_REHAB_SESSION = form('F23', 'Rehab session', 'T2', [
  { id: 'sess', title: 'Session', fields: [
    choice('rehab.session-type', 'Session type', ['Exercise', 'Education', 'Combined'], 'R'),
    yn('rehab.attended', 'Attended', 'R'),
    txt('rehab.not-attended-reason', 'Reason not attended', 'C', { requiredWhen: { field: 'rehab.attended', op: 'eq', value: false }, visibleWhen: { field: 'rehab.attended', op: 'eq', value: false } }),
    txt('rehab.exercise', 'Exercise as prescribed (clinician-set)', 'O'),
    txt('rehab.symptoms', 'Symptoms during session', 'O'),
  ] },
]);

export const F24_HOME = form('F24', 'Home monitoring review', 'T1', [
  { id: 'home', title: 'Readings', fields: [
    choice('home.source', 'Source', ['Patient-entered', 'Home device (mock)', 'Clinic'], 'R'),
    qty('obs.sbp', 'Systolic BP', 'mmHg', 40, 300, 'O', { allowNonValues: ['missing'] }),
    qty('obs.dbp', 'Diastolic BP', 'mmHg', 20, 200, 'C', { requiredWhen: { field: 'obs.sbp', op: 'hasValue' } }),
    qty('obs.hr', 'Heart rate', '/min', 10, 300, 'O', { allowNonValues: ['missing'] }),
    qty('obs.weight', 'Weight', 'kg', 1, 400, 'O', { allowNonValues: ['missing'] }),
    txt('home.symptoms', 'Symptoms reported', 'O'),
    choice('home.quality', 'Reading quality', ['As expected', 'Questionable (describe)'], 'O'),
    choice('home.action', 'Action', ['No action', 'Contacted patient', 'Escalated to clinician'], 'R'),
  ] },
]);

export const F25_DISCHARGE = form('F25', 'Discharge / shared care summary', 'T1', [
  { id: 'dis', title: 'Summary', fields: [
    long('dis.diagnoses', 'Diagnoses', 'R'), long('dis.procedures', 'Procedures', 'O'), long('dis.complications', 'Complications', 'O', { allowNonValues: ['not-applicable'] }),
    long('dis.med-changes', 'Medicine changes with reasons', 'R'), long('dis.pending', 'Pending tests and owner', 'R', { allowNonValues: ['not-applicable'] }),
    long('dis.follow-up', 'Follow-up and responsible clinician', 'R'), long('dis.education', 'Education given', 'O'),
  ] },
]);

export const F26_CARDIO_ONC = form('F26', 'Cardio-oncology assessment', 'T1', [
  { id: 'co', title: 'Exposure and baseline', fields: [
    txt('co.treatment', 'Cancer treatment and exposure (source: oncology record)', 'R'),
    txt('co.prior-disease', 'Prior cardiovascular disease', 'O', { allowNonValues: ['unknown'] }),
    txt('co.baseline-ef', 'Baseline LVEF with method and date', 'R', { allowNonValues: ['not-assessed'] }),
    txt('co.gls', 'GLS with vendor and method (if measured)', 'O', { allowNonValues: ['not-assessed'] }),
    txt('co.biomarkers', 'Biomarkers (assay as reported)', 'O', { allowNonValues: ['not-assessed'] }),
  ] },
  { id: 'plan', title: 'Surveillance and joint decision', fields: [
    long('co.surveillance', 'Surveillance plan (intervals set by clinicians)', 'R'),
    long('co.joint-decision', 'Joint decision with oncology', 'R', { allowNonValues: ['not-assessed'] }),
  ] },
]);

export const F27_HEART_TEAM = form('F27', 'Heart Team decision', 'T1', [
  { id: 'mdt', title: 'Decision', fields: [
    long('mdt.question', 'Question for the team', 'R'), long('mdt.options', 'Options discussed', 'R'),
    long('mdt.preference', 'Patient preferences', 'R', { allowNonValues: ['not-assessed'] }),
    long('mdt.decision', 'Decision', 'R'), long('mdt.dissent', 'Dissent recorded', 'O', { allowNonValues: ['not-applicable'] }),
    date('mdt.review', 'Review date', 'R'),
  ] },
]);

/** Remaining catalogue items exposed as draft forms with scope labels (T3). */
export const F18_EP = form('F18', 'EP / ablation report', 'T3', [
  { id: 'ep', title: 'Draft template (scope: Gate 6 or later)', fields: [txt('ep.indication', 'Indication', 'R'), long('ep.summary', 'Procedure summary', 'R'), long('ep.plan', 'Plan', 'O')] },
], 'draft');

export const SPECIALTY_FORMS: FormVersion[] = [
  F04_PREVENTION, F05_CHEST_PAIN, F09_VALVE, F16_READINESS, F17_CATH, F18_EP, F19_IMPLANT, F20_INTERROGATION, F21_RECOVERY,
  F22_REHAB_INTAKE, F23_REHAB_SESSION, F24_HOME, F25_DISCHARGE, F26_CARDIO_ONC, F27_HEART_TEAM,
];
