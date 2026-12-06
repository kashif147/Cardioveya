import type {
  CarePlan,
  Condition,
  MedicationRequest,
  MonitoringFeed,
  Observation,
  Patient,
  Referral,
  Site,
  Task,
  TimelineEvent,
  User,
} from '../domain/types';

// Synthetic, fictional demo data (PRD §10 + DEMO-007, see G08).
// Values illustrate UI only and imply no clinical thresholds.
// Medication doses are synthetic display values, not a dosing reference (G14).
// Dates are generated relative to "now" so the demo stays current after reset.

export const SEED_VERSION = 3;

export function d(daysAgo: number, hour = 9, minute = 0): string {
  const t = new Date();
  t.setUTCDate(t.getUTCDate() - daysAgo);
  t.setUTCHours(hour, minute, 0, 0);
  return t.toISOString();
}
export function future(daysAhead: number): string {
  return d(-daysAhead);
}
function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600_000).toISOString();
}

export const sites: Site[] = [
  { id: 'nz-teawa', name: 'Te Awa Hospital (demo)', orgName: 'Northern Health (demo)', country: 'NZ', timeZone: 'Pacific/Auckland', department: 'Cardiology OPD' },
  { id: 'nz-kowhai', name: 'Kōwhai Heart Clinic (demo)', orgName: 'Northern Health (demo)', country: 'NZ', timeZone: 'Pacific/Auckland', department: 'HF nurse clinic' },
  { id: 'au-harbour', name: 'Harbourside Hospital (demo)', orgName: 'Eastern Health (demo)', country: 'AU', timeZone: 'Australia/Sydney', department: 'Cardiology' },
  { id: 'au-westgate', name: 'Westgate Hospital (demo)', orgName: 'Western Health (demo)', country: 'AU', timeZone: 'Australia/Perth', department: 'Cardiology' },
  { id: 'ie-liffey', name: 'Liffey University Hospital (demo)', orgName: 'Midland Hospital Group (demo)', country: 'IE', timeZone: 'Europe/Dublin', department: 'Cardiology' },
  { id: 'uk-riverside', name: 'Riverside General (demo)', orgName: 'Riverside NHS Trust (demo)', country: 'UK', timeZone: 'Europe/London', department: 'Cardiology' },
];

const NZ = ['nz-teawa', 'nz-kowhai'];
const ALL = sites.map((s) => s.id);

export const users: User[] = [
  { id: 'u-walker', name: 'Dr Mere Walker', role: 'consultant', title: 'Consultant cardiologist', siteIds: ALL },
  { id: 'u-okafor', name: 'Dr Sam Okafor', role: 'registrar', title: 'Cardiology registrar', siteIds: ALL },
  { id: 'u-tane', name: 'Aroha Tane', role: 'hf-nurse', title: 'HF clinical nurse specialist', siteIds: ALL },
  { id: 'u-fischer', name: 'Lena Fischer', role: 'nurse-practitioner', title: 'Nurse practitioner (HF)', siteIds: ALL, scope: ['beta-blocker', 'diuretic', 'ACEi/ARB/ARNI', 'MRA'] },
  { id: 'u-raman', name: 'Priya Raman', role: 'pharmacist', title: 'Clinical pharmacist', siteIds: ALL },
  { id: 'u-hughes', name: 'Tom Hughes', role: 'physiologist', title: 'Cardiac physiologist', siteIds: ALL },
  { id: 'u-ward', name: 'Jess Ward', role: 'sonographer', title: 'Sonographer', siteIds: ALL },
  { id: 'u-reid', name: 'Dr Hamish Reid', role: 'interventional', title: 'Interventional cardiologist', siteIds: ALL },
  { id: 'u-taufa', name: 'Mia Taufa', role: 'cath-nurse', title: 'Cath lab nurse', siteIds: ALL },
  { id: 'u-carter', name: 'Ben Carter', role: 'rehab', title: 'Rehab physiotherapist', siteIds: ALL },
  { id: 'u-brown', name: 'Nikki Brown', role: 'admin', title: 'Booking administrator', siteIds: ALL },
  { id: 'u-lim', name: 'Dr Kate Lim', role: 'gp', title: 'GP (external, shared care)', siteIds: NZ },
  { id: 'u-patient', name: 'Alex Morgan', role: 'patient', title: 'Patient (DEMO-001)', siteIds: [] },
  { id: 'u-liu', name: 'Grace Liu', role: 'service-manager', title: 'Service manager', siteIds: ALL },
  { id: 'u-park', name: 'Owen Park', role: 'informatics', title: 'Clinical informatics lead', siteIds: ALL },
  { id: 'u-byrne', name: 'Dr Anna Byrne', role: 'safety-officer', title: 'Clinical safety officer', siteIds: ALL },
  { id: 'u-singh', name: 'Raj Singh', role: 'data-steward', title: 'Registry data steward', siteIds: ALL },
  { id: 'u-martin', name: 'Chloe Martin', role: 'integration', title: 'Integration analyst', siteIds: ALL },
];

function ids(n: number, nz: string) {
  return [
    { namespace: 'DEMO', value: `DEMO-00${n}` },
    { namespace: 'NHI', value: `DEMO-NHI-00${n}` },
    { namespace: 'IHI', value: `DEMO-IHI-00${n}` },
    { namespace: 'NHS', value: `DEMO-NHS-00${n}` },
    { namespace: 'MRN', value: nz },
  ];
}

export const patients: Patient[] = [
  { id: 'p1', demoId: 'DEMO-001', givenName: 'Alex', familyName: 'Morgan', dob: '1958-03-14', sex: 'Male', identifiers: ids(1, 'TA-100231'), allergies: [{ kind: 'allergy', substance: 'Penicillin', reaction: 'Rash', verified: d(269) }], language: 'English', interpreter: false, siteId: 'nz-teawa', summary: 'Heart failure (reduced EF) and atrial fibrillation', synthetic: true },
  { id: 'p2', demoId: 'DEMO-002', givenName: 'Jamie', familyName: 'Patel', dob: '1952-07-02', sex: 'Female', identifiers: ids(2, 'TA-100877'), allergies: [{ kind: 'nka', verified: d(40) }], language: 'Gujarati', interpreter: true, siteId: 'nz-teawa', summary: 'Atrial fibrillation and chronic kidney disease', synthetic: true },
  { id: 'p3', demoId: 'DEMO-003', givenName: 'Taylor', familyName: 'Ngata', dob: '1967-11-20', sex: 'Male', identifiers: ids(3, 'TA-101450'), allergies: [{ kind: 'not-recorded' }], language: 'English, te reo Māori', interpreter: false, siteId: 'nz-teawa', summary: 'Acute coronary syndrome, post PCI', synthetic: true },
  { id: 'p4', demoId: 'DEMO-004', givenName: 'Casey', familyName: 'Wilson', dob: '1973-05-09', sex: 'Female', identifiers: ids(4, 'TA-102118'), allergies: [{ kind: 'nka', verified: d(120) }], language: 'English', interpreter: false, siteId: 'nz-teawa', summary: 'Cardio-oncology surveillance (breast cancer)', synthetic: true },
  { id: 'p5', demoId: 'DEMO-005', givenName: 'Jordan', familyName: 'Lee', dob: '1947-01-30', sex: 'Male', identifiers: ids(5, 'TA-099602'), allergies: [{ kind: 'allergy', substance: 'Iodinated contrast', reaction: 'Urticaria', verified: d(800) }], language: 'Cantonese', interpreter: true, siteId: 'nz-kowhai', summary: 'Pacemaker follow-up and remote monitoring', synthetic: true },
  { id: 'p6', demoId: 'DEMO-006', givenName: 'Riley', familyName: 'Chen', dob: '1956-09-12', sex: 'Female', identifiers: ids(6, 'TA-100004'), allergies: [{ kind: 'nka', verified: d(15) }], language: 'English', interpreter: false, siteId: 'nz-teawa', summary: 'Aortic valve disease, Heart Team review', synthetic: true },
  { id: 'p7', demoId: 'DEMO-007', givenName: 'Morgan', familyName: 'Hale', dob: '1974-02-25', sex: 'Male', identifiers: ids(7, 'KW-200311'), allergies: [{ kind: 'nka', verified: d(60) }], language: 'English', interpreter: false, siteId: 'nz-kowhai', summary: 'Primary prevention: hypertension, dyslipidaemia', synthetic: true },
];

const SCT = (code: string, display: string, demo: boolean) => ({ system: 'SNOMED' as const, code, display, demo });

export const conditions: Condition[] = [
  { id: 'c1', patientId: 'p1', code: SCT('84114007', 'Heart failure', false), label: 'Heart failure, reduced EF', onset: d(540), status: 'active', certainty: 'confirmed', owner: 'u-walker', source: { system: 'manual' } },
  { id: 'c2', patientId: 'p1', code: SCT('49436004', 'Atrial fibrillation', false), label: 'Atrial fibrillation', onset: d(64), status: 'active', certainty: 'confirmed', owner: 'u-walker', source: { system: 'manual' } },
  { id: 'c3', patientId: 'p2', code: SCT('49436004', 'Atrial fibrillation', false), label: 'Atrial fibrillation', onset: d(700), status: 'active', certainty: 'confirmed', owner: 'u-walker', source: { system: 'manual' } },
  { id: 'c4', patientId: 'p2', code: SCT('DEMO-CKD', 'Chronic kidney disease', true), label: 'Chronic kidney disease', onset: d(1500), status: 'active', certainty: 'confirmed', owner: 'u-lim', source: { system: 'mock-pas' } },
  { id: 'c5', patientId: 'p3', code: SCT('22298006', 'Myocardial infarction', false), label: 'Acute coronary syndrome (MI)', onset: d(12), status: 'active', certainty: 'confirmed', owner: 'u-reid', source: { system: 'mock-pas' } },
  { id: 'c6', patientId: 'p4', code: SCT('DEMO-CO', 'Cardiotoxicity surveillance', true), label: 'Cardio-oncology surveillance', onset: d(300), status: 'active', certainty: 'confirmed', owner: 'u-walker', source: { system: 'manual' } },
  { id: 'c7', patientId: 'p4', code: SCT('DEMO-BRCA', 'Malignant neoplasm of breast', true), label: 'Breast cancer (oncology-managed)', onset: d(330), status: 'active', certainty: 'confirmed', owner: 'external oncology', source: { system: 'mock-oncology' } },
  { id: 'c8', patientId: 'p5', code: SCT('DEMO-PPM', 'Cardiac pacemaker in situ', true), label: 'Pacemaker in situ', onset: d(1100), status: 'active', certainty: 'confirmed', owner: 'u-hughes', source: { system: 'manual' } },
  { id: 'c9', patientId: 'p6', code: SCT('DEMO-AS', 'Aortic valve stenosis', true), label: 'Aortic valve disease', onset: d(900), status: 'active', certainty: 'confirmed', owner: 'u-walker', source: { system: 'manual' } },
  { id: 'c10', patientId: 'p7', code: SCT('DEMO-HTN', 'Hypertension', true), label: 'Hypertension', onset: d(400), status: 'active', certainty: 'confirmed', owner: 'u-lim', source: { system: 'mock-pas' } },
  { id: 'c11', patientId: 'p7', code: SCT('DEMO-LIPID', 'Dyslipidaemia', true), label: 'Dyslipidaemia', onset: d(400), status: 'active', certainty: 'confirmed', owner: 'u-lim', source: { system: 'mock-pas' } },
];

export const plans: CarePlan[] = [
  { id: 'pl1', patientId: 'p1', templateId: 'tpl-hf', templateVersion: '1.0', title: 'Heart failure', conditionIds: ['c1'], status: 'active', owner: 'u-walker', start: d(460), nextReview: future(3), lane: 0, goals: [{ id: 'g1', text: 'Beta-blocker: towards target or maximum tolerated dose (target set by clinician: not set)', setBy: 'u-walker', at: d(460), status: 'active' }, { id: 'g2', text: 'Stable weight; patient reports daily weights', setBy: 'u-tane', at: d(460), status: 'active' }] },
  { id: 'pl2', patientId: 'p1', templateId: 'tpl-af', templateVersion: '2.1', title: 'Atrial fibrillation', conditionIds: ['c2'], status: 'active', owner: 'u-walker', start: d(45), nextReview: future(4), lane: 1, goals: [{ id: 'g3', text: 'Stroke prevention decision documented and reviewed', setBy: 'u-walker', at: d(45), status: 'active' }] },
  { id: 'pl3', patientId: 'p2', templateId: 'tpl-af', templateVersion: '2.1', title: 'Atrial fibrillation', conditionIds: ['c3', 'c4'], status: 'active', owner: 'u-walker', start: d(600), nextReview: future(10), lane: 1, goals: [{ id: 'g4', text: 'Anticoagulation reviewed with renal function', setBy: 'u-walker', at: d(600), status: 'active' }] },
  { id: 'pl4', patientId: 'p3', templateId: 'tpl-postpci', templateVersion: '1.0', title: 'Post PCI', conditionIds: ['c5'], status: 'active', owner: 'u-reid', start: d(10), nextReview: future(14), lane: 2, goals: [{ id: 'g5', text: 'Antithrombotic plan with intended review date (clinician-entered)', setBy: 'u-reid', at: d(10), status: 'active' }] },
  { id: 'pl5', patientId: 'p4', templateId: 'tpl-co', templateVersion: '1.0', title: 'Cardio-oncology surveillance', conditionIds: ['c6'], status: 'active', owner: 'u-walker', start: d(300), nextReview: future(2), lane: 3, goals: [{ id: 'g6', text: 'Surveillance per joint plan (intervals clinician-entered)', setBy: 'u-walker', at: d(300), status: 'active' }] },
  { id: 'pl6', patientId: 'p5', templateId: 'tpl-device', templateVersion: '1.2', title: 'Device follow-up', conditionIds: ['c8'], status: 'active', owner: 'u-hughes', start: d(1000), nextReview: future(1), lane: 4, goals: [] },
  { id: 'pl7', patientId: 'p6', templateId: 'tpl-valve', templateVersion: '1.0', title: 'Valve surveillance', conditionIds: ['c9'], status: 'active', owner: 'u-walker', start: d(800), nextReview: future(7), lane: 5, goals: [] },
  { id: 'pl8', patientId: 'p7', templateId: 'tpl-prev', templateVersion: '1.0', title: 'Prevention', conditionIds: ['c10', 'c11'], status: 'active', owner: 'u-lim', start: d(380), nextReview: future(20), lane: 2, goals: [{ id: 'g7', text: 'BP goal agreed with patient (clinician-entered)', setBy: 'u-lim', at: d(380), status: 'active' }] },
];

let obsN = 0;
function ob(patientId: string, code: string, label: string, unit: string, series: [number, number | null][], system: Observation['source']['system'], context?: string): Observation[] {
  return series.map(([ago, value]) => ({
    id: `o${++obsN}`,
    patientId,
    code,
    label,
    value,
    nonValue: value === null ? ('unknown' as const) : undefined,
    unit,
    clinicalTime: d(ago, 22),
    recordedTime: d(ago, 22, 30),
    source: { system },
    status: 'final' as const,
    context,
  }));
}

export const observations: Observation[] = [
  ...ob('p1', 'obs.sbp', 'Systolic BP', 'mm[Hg]', [[53, 118], [32, 114], [18, 110], [4, 108]], 'manual', 'seated, left arm'),
  ...ob('p1', 'obs.dbp', 'Diastolic BP', 'mm[Hg]', [[53, 72], [32, 70], [18, 69], [4, 68]], 'manual', 'seated, left arm'),
  ...ob('p1', 'obs.hr', 'Heart rate', '/min', [[53, 88], [32, 82], [18, 80], [4, 76]], 'manual'),
  ...ob('p1', 'obs.weight', 'Weight', 'kg', [[53, 83], [32, 82], [18, 82], [7, 81.6], [6, 81.8], [5, 82], [4, 82]], 'home-device'),
  ...ob('p1', 'lab.potassium', 'Potassium', 'mmol/L', [[53, 4.3], [32, 4.4], [8, 4.6]], 'mock-lis'),
  ...ob('p1', 'lab.egfr', 'eGFR', 'mL/min/1.73m2', [[53, 58]], 'mock-lis'),
  ...ob('p1', 'echo.ef', 'LVEF (TTE, biplane)', '%', [[479, 32]], 'mock-pacs'),
  ...ob('p2', 'obs.hr', 'Heart rate', '/min', [[30, 98], [6, 94]], 'manual'),
  ...ob('p2', 'lab.egfr', 'eGFR', 'mL/min/1.73m2', [[90, 45], [20, 42]], 'mock-lis'),
  ...ob('p3', 'lab.troponin', 'Troponin (assay per source)', 'ng/L', [[12, 640]], 'mock-lis'),
  ...ob('p4', 'echo.ef', 'LVEF (TTE, biplane)', '%', [[290, 61], [10, 49]], 'mock-pacs'),
  ...ob('p5', 'device.battery', 'Battery longevity (as reported)', 'a', [[30, 6.5], [1, 6.4]], 'mock-device'),
  ...ob('p6', 'echo.avpg', 'Aortic valve mean gradient', 'mm[Hg]', [[400, 28], [20, 36]], 'mock-pacs'),
  ...ob('p7', 'obs.sbp', 'Systolic BP', 'mm[Hg]', [[60, 152], [30, 146], [3, 141]], 'home-device', 'home, seated'),
  ...ob('p7', 'lab.ldl', 'LDL cholesterol', 'mmol/L', [[60, 4.1]], 'mock-lis'),
];
// The pending eGFR for DEMO-001: ordered, no result (shown as Unknown, never normal).
observations.push({ id: 'o-pending-egfr', patientId: 'p1', code: 'lab.egfr', label: 'eGFR', value: null, nonValue: 'unknown', unit: 'mL/min/1.73m2', clinicalTime: d(8, 21), recordedTime: d(8, 21), source: { system: 'mock-lis', sourceId: 'ORD-55120' }, status: 'preliminary' });

const MED = (code: string, display: string) => ({ system: 'MED-DICT' as const, code, display, demo: true });
export const medications: MedicationRequest[] = [
  { id: 'm1', patientId: 'p1', medicine: 'Sacubitril/valsartan', code: MED('DEMO-M01', 'Sacubitril/valsartan'), dose: '49/51 mg', frequency: 'twice daily', route: 'oral', indications: ['pl1'], status: 'active', start: d(460), prescriberId: 'u-walker' },
  { id: 'm2', patientId: 'p1', medicine: 'Bisoprolol', code: MED('DEMO-M02', 'Bisoprolol'), dose: '2.5 mg', frequency: 'once daily', route: 'oral', indications: ['pl1', 'pl2'], status: 'active', start: d(18), prescriberId: 'u-walker', supersedes: 'm2-old' },
  { id: 'm2-old', patientId: 'p1', medicine: 'Bisoprolol', code: MED('DEMO-M02', 'Bisoprolol'), dose: '1.25 mg', frequency: 'once daily', route: 'oral', indications: ['pl1'], status: 'superseded', start: d(460), prescriberId: 'u-walker' },
  { id: 'm3', patientId: 'p1', medicine: 'Spironolactone', code: MED('DEMO-M03', 'Spironolactone'), dose: '25 mg', frequency: 'once daily', route: 'oral', indications: ['pl1'], status: 'active', start: d(460), prescriberId: 'u-walker' },
  { id: 'm4', patientId: 'p1', medicine: 'Dapagliflozin', code: MED('DEMO-M04', 'Dapagliflozin'), dose: '10 mg', frequency: 'once daily', route: 'oral', indications: ['pl1'], status: 'active', start: d(330), prescriberId: 'u-walker' },
  { id: 'm5', patientId: 'p1', medicine: 'Furosemide', code: MED('DEMO-M05', 'Furosemide'), dose: '40 mg', frequency: 'morning', route: 'oral', indications: ['pl1'], status: 'active', start: d(460), prescriberId: 'u-walker' },
  { id: 'm6', patientId: 'p1', medicine: 'Apixaban', code: MED('DEMO-M06', 'Apixaban'), dose: '5 mg', frequency: 'twice daily', route: 'oral', indications: ['pl2'], status: 'active', start: d(45), prescriberId: 'u-walker', flags: ['Reconciliation discrepancy: GP list shows a different start date'] },
  { id: 'm7', patientId: 'p2', medicine: 'Apixaban', code: MED('DEMO-M06', 'Apixaban'), dose: '2.5 mg', frequency: 'twice daily', route: 'oral', indications: ['pl3'], status: 'active', start: d(600), prescriberId: 'u-walker' },
  { id: 'm8', patientId: 'p2', medicine: 'Metoprolol succinate', code: MED('DEMO-M07', 'Metoprolol succinate'), dose: '47.5 mg', frequency: 'once daily', route: 'oral', indications: ['pl3'], status: 'active', start: d(600), prescriberId: 'u-walker' },
  { id: 'm9', patientId: 'p3', medicine: 'Aspirin', code: MED('DEMO-M08', 'Aspirin'), dose: '100 mg', frequency: 'once daily', route: 'oral', indications: ['pl4'], status: 'active', start: d(12), prescriberId: 'u-reid' },
  { id: 'm10', patientId: 'p3', medicine: 'Ticagrelor', code: MED('DEMO-M09', 'Ticagrelor'), dose: '90 mg', frequency: 'twice daily', route: 'oral', indications: ['pl4'], status: 'active', start: d(12), prescriberId: 'u-reid' },
  { id: 'm11', patientId: 'p3', medicine: 'Atorvastatin', code: MED('DEMO-M10', 'Atorvastatin'), dose: '80 mg', frequency: 'night', route: 'oral', indications: ['pl4'], status: 'active', start: d(12), prescriberId: 'u-reid' },
  { id: 'm12', patientId: 'p7', medicine: 'Amlodipine', code: MED('DEMO-M11', 'Amlodipine'), dose: '5 mg', frequency: 'once daily', route: 'oral', indications: ['pl8'], status: 'active', start: d(300), prescriberId: 'u-lim' },
];

function task(id: string, patientId: string, title: string, planIds: string[], ownerId: string, dueIn: number, priority: Task['priority'] = 'routine', status: Task['status'] = 'assigned'): Task {
  return { id, patientId, title, planIds, ownerId, due: future(dueIn), status, priority, createdAt: d(5), history: [{ at: d(5), by: 'system', action: 'created' }] };
}

export const tasks: Task[] = [
  task('t1', 'p1', 'Sign medication change (bisoprolol)', ['pl1'], 'u-walker', 0, 'soon'),
  task('t2', 'p1', 'Review potassium and renal labs', ['pl1', 'pl2'], 'u-tane', 3),
  task('t3', 'p1', 'Anticoagulation review (F15)', ['pl2'], 'u-raman', 4),
  task('t4', 'p1', 'Confirm GP received shared-care letter', ['pl1'], 'u-lim', 6),
  task('t5', 'p2', 'Resolve medication reconciliation discrepancy', ['pl3'], 'u-raman', 1, 'soon'),
  task('t6', 'p3', 'Complete discharge summary', ['pl4'], 'u-okafor', 0, 'urgent'),
  task('t7', 'p3', 'Cardiac rehab referral', ['pl4'], 'u-carter', 5),
  task('t8', 'p4', 'Joint cardio-oncology review', ['pl5'], 'u-walker', 2, 'soon'),
  task('t9', 'p5', 'Review device interrogation', ['pl6'], 'u-hughes', -1, 'soon'),
  task('t10', 'p6', 'Prepare Heart Team case', ['pl7'], 'u-walker', 7),
  task('t11', 'p7', 'Prevention review with home BP', ['pl8'], 'u-lim', 20),
];

function ev(id: string, patientId: string, ago: number, category: TimelineEvent['category'], title: string, planIds: string[], actor: string | undefined, system: TimelineEvent['source']['system'], status?: string, detail?: string): TimelineEvent {
  return { id, patientId, at: d(ago, 21), category, title, planIds, actor, source: { system }, status, detail };
}

export const timeline: TimelineEvent[] = [
  ev('e1', 'p1', 540, 'referral', 'Referral from GP: breathlessness', ['pl1'], 'u-brown', 'manual', 'Accepted'),
  ev('e2', 'p1', 479, 'result', 'TTE: LVEF 32% (biplane)', ['pl1'], 'u-ward', 'mock-pacs', 'Final'),
  ev('e3', 'p1', 460, 'plan', 'Heart failure plan v1.0 activated', ['pl1'], 'u-walker', 'manual', 'Active'),
  ev('e4', 'p1', 64, 'result', 'ECG: atrial fibrillation (clinician-confirmed)', ['pl2'], 'u-walker', 'mock-ecg', 'Final'),
  ev('e5', 'p1', 50, 'assessment', 'AF assessment (F07) signed', ['pl2'], 'u-walker', 'manual', 'Signed'),
  ev('e6', 'p1', 45, 'plan', 'Atrial fibrillation plan v2.1 activated', ['pl2'], 'u-walker', 'manual', 'Active'),
  ev('e7', 'p1', 18, 'medication', 'Bisoprolol 1.25 → 2.5 mg signed; previous order superseded', ['pl1', 'pl2'], 'u-walker', 'manual', 'Signed'),
  ev('e8', 'p1', 17, 'letter', 'Shared-care letter to GP', ['pl1'], 'u-walker', 'manual', 'Delivered'),
  ev('e9', 'p1', 8, 'result', 'Potassium 4.6 mmol/L; eGFR pending', ['pl1', 'pl2'], undefined, 'mock-lis', 'Final / pending'),
  ev('e10', 'p1', 4, 'encounter', 'HF clinic review; observations recorded', ['pl1'], 'u-okafor', 'manual', 'Signed'),
  ev('e11', 'p1', 2, 'medication', 'Bisoprolol change proposed (F14)', ['pl1'], 'u-tane', 'manual', 'In review'),
  ev('e12', 'p3', 12, 'encounter', 'ED presentation imported (times as reported by source)', ['pl4'], undefined, 'mock-pas', 'Imported'),
  ev('e13', 'p3', 11, 'procedure', 'PCI to LAD (mock report imported)', ['pl4'], 'u-reid', 'import', 'Final'),
  ev('e14', 'p4', 290, 'result', 'TTE baseline: LVEF 61%', ['pl5'], 'u-ward', 'mock-pacs', 'Final'),
  ev('e15', 'p4', 10, 'result', 'TTE follow-up: LVEF 49%', ['pl5'], 'u-ward', 'mock-pacs', 'Final'),
  ev('e16', 'p5', 1, 'device', 'Remote transmission received (DEMO-SERIAL-05)', ['pl6'], undefined, 'mock-device', 'New'),
  ev('e17', 'p6', 20, 'result', 'TTE: aortic valve findings (mock report)', ['pl7'], 'u-ward', 'mock-pacs', 'Final'),
  ev('e18', 'p7', 60, 'assessment', 'Prevention assessment (F04); risk tool and version recorded by clinician', ['pl8'], 'u-lim', 'manual', 'Signed'),
];

export const referrals: Referral[] = [
  { id: 'r1', patientId: 'p2', source: 'GP: Dr K Lim (demo)', reason: 'AF with CKD, anticoagulation review requested', received: d(3), urgencyRequested: 'soon', state: 'received', history: [{ at: d(3), by: 'system', action: 'received' }] },
  { id: 'r2', patientId: 'p6', source: 'Echo department', reason: 'Progressive aortic valve findings; Heart Team opinion', received: d(9), urgencyRequested: 'routine', state: 'triage', ownerId: 'u-walker', history: [{ at: d(9), by: 'system', action: 'received' }, { at: d(8), by: 'u-brown', action: 'routed to triage' }] },
  { id: 'r3', patientId: 'p7', source: 'GP: Dr K Lim (demo)', reason: 'Raised home BP readings and lipids, prevention advice', received: d(1), urgencyRequested: 'routine', state: 'received', history: [{ at: d(1), by: 'system', action: 'received' }] },
];

export const feeds: MonitoringFeed[] = [
  { id: 'f1', patientId: 'p1', label: 'Home scale and BP', source: 'home-device', lastReceived: d(3, 7), staleAfterHours: 48 },
  { id: 'f2', patientId: 'p5', label: 'Pacemaker remote monitoring', source: 'mock-device', lastReceived: hoursAgo(20), staleAfterHours: 24 * 14 },
  { id: 'f3', patientId: 'p7', label: 'Home BP', source: 'home-device', lastReceived: hoursAgo(30), staleAfterHours: 72 },
];
