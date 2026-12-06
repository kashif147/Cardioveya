import type {
  DeviceRecord, DiagnosticOrder, DiagnosticReport, FeedReview, MdtCase, ProcedureCase, RehabEpisode, SurveillanceItem, Transmission,
} from '../domain/types';
import { d, future } from './seed';

// Gate 5c synthetic fixtures. Vendor names, models and serials are fictional (DEMO).
// No thresholds, intervals or doses: everything clinical is clinician-entered or "as reported" by a mock source.

export const devices: DeviceRecord[] = [
  { id: 'dv1', patientId: 'p5', type: 'Pacemaker (dual chamber)', manufacturer: 'DEMO Vendor A', model: 'DEMO-PM200', serial: 'DEMO-SERIAL-05', leads: ['DEMO-LEAD-RA-11', 'DEMO-LEAD-RV-12'], implantDate: d(1100), indication: 'As recorded at implant (demo)', feedId: 'f2' },
];

export const transmissions: Transmission[] = [
  { id: 'tx0', patientId: 'p5', deviceId: 'dv1', receivedAt: d(92, 6), kind: 'scheduled', vendorPriority: 'low', summary: 'Scheduled transmission (as reported)', items: [{ label: 'Battery longevity', value: '6.6 years (as reported)' }], status: 'reviewed', disposition: 'no-action', reviewedBy: 'u-hughes', reviewedAt: d(91) },
  { id: 'tx1', patientId: 'p5', deviceId: 'dv1', receivedAt: d(1, 4), kind: 'alert', vendorPriority: 'medium', summary: 'Atrial high-rate episodes reported by device (unconfirmed)', items: [{ label: 'Episodes', value: '3 stored episodes, longest 2 h 10 min (as reported)' }, { label: 'Battery longevity', value: '6.4 years (as reported)' }, { label: 'Lead data', value: 'Within vendor-reported limits (vendor statement)' }], status: 'new' },
  { id: 'tx2', patientId: 'p5', deviceId: 'dv1', receivedAt: d(3, 5), kind: 'scheduled', vendorPriority: 'low', summary: 'Scheduled transmission (as reported)', items: [{ label: 'Battery longevity', value: '6.4 years (as reported)' }], status: 'new' },
];

const READY = (labels: [string, ChecklistStatus, string?][]) => labels.map(([label, status, reason], i) => ({ id: `ck${i + 1}`, label, status, reason, by: status !== 'open' ? 'u-taufa' : undefined, at: status !== 'open' ? d(1) : undefined }));
type ChecklistStatus = 'open' | 'done' | 'na';

export const procedures: ProcedureCase[] = [
  { id: 'pc0', patientId: 'p3', procedure: 'Coronary angiography and PCI (index admission, imported)', planIds: ['pl4'], operatorId: 'u-reid', stage: 'recovery', scheduledFor: d(11, 14),
    checklist: READY([['Identity confirmed', 'done'], ['Consent documented', 'done'], ['Allergies reviewed', 'done'], ['Renal function reviewed', 'done'], ['Antithrombotic plan reviewed', 'done']]),
    history: [{ at: d(11, 13), by: 'u-reid', stage: 'in-lab' }, { at: d(11, 16), by: 'u-taufa', stage: 'recovery' }] },
  { id: 'pc1', patientId: 'p3', procedure: 'Staged PCI (demo)', planIds: ['pl4'], operatorId: 'u-reid', stage: 'readiness',
    checklist: READY([['Identity confirmed', 'done'], ['Consent documented', 'open'], ['Allergies reviewed (incl. contrast)', 'done'], ['Latest renal function reviewed', 'open'], ['Antithrombotic plan reviewed per local policy', 'done'], ['Fasting instructions given', 'na', 'Day-case list does not require fasting (local policy, demo)']]),
    history: [{ at: d(5), by: 'u-reid', stage: 'requested' }, { at: d(4), by: 'u-taufa', stage: 'readiness' }] },
];

export const rehab: RehabEpisode[] = [
  { id: 're1', patientId: 'p3', planIds: ['pl4'], stage: 'referred', sessionsPlanned: null, sessions: [], history: [{ at: d(2), by: 'u-okafor', stage: 'referred' }] },
];

export const mdtCases: MdtCase[] = [
  { id: 'mdt1', patientId: 'p6', meeting: future(5), question: 'Surveillance or intervention for progressive aortic valve disease? (demo)', evidence: ['rep5', 'rep4'], status: 'draft', participants: [] },
];

export const surveillance: SurveillanceItem[] = [
  { id: 'sv1', patientId: 'p4', planId: 'pl5', test: 'D02', testLabel: 'Transthoracic echo', due: future(80), setBy: 'u-walker', status: 'planned' },
];

export const feedReviews: FeedReview[] = [
  { id: 'fr1', feedId: 'f3', patientId: 'p7', at: d(20), by: 'u-lim', action: 'no-action', readingsSeen: 1 },
];

export const orders5c: DiagnosticOrder[] = [
  { id: 'ord4', patientId: 'p6', test: 'D02', testLabel: 'Transthoracic echo', reason: 'Valve surveillance', priority: 'routine', requesterId: 'u-walker', requestedAt: d(402), status: 'completed', accession: 'ECH-09811', planIds: ['pl7'] },
  { id: 'ord5', patientId: 'p6', test: 'D02', testLabel: 'Transthoracic echo', reason: 'Valve surveillance', priority: 'routine', requesterId: 'u-walker', requestedAt: d(22), status: 'completed', accession: 'ECH-10377', planIds: ['pl7'] },
  { id: 'ord6', patientId: 'p4', test: 'D02', testLabel: 'Transthoracic echo', reason: 'Baseline before cancer therapy', priority: 'routine', requesterId: 'u-walker', requestedAt: d(292), status: 'completed', accession: 'ECH-09950', planIds: ['pl5'] },
  { id: 'ord7', patientId: 'p4', test: 'D02', testLabel: 'Transthoracic echo', reason: 'Surveillance during cancer therapy', priority: 'routine', requesterId: 'u-walker', requestedAt: d(12), status: 'completed', accession: 'ECH-10390', planIds: ['pl5'] },
];

export const reports5c: DiagnosticReport[] = [
  { id: 'rep4', orderId: 'ord4', patientId: 'p6', test: 'D02', status: 'final', version: 1, issuedAt: d(400), items: [{ code: 'echo.avpg', label: 'Aortic valve mean gradient', value: 28, unit: 'mm[Hg]' }], conclusion: 'Aortic valve disease, severity as stated by reporting cardiologist (synthetic). Method: continuous-wave Doppler.', source: { system: 'mock-pacs', sourceId: 'ECH-09811' }, viewerLink: 'mock-pacs://study/ECH-09811', acknowledgedBy: 'u-walker', acknowledgedAt: d(399) },
  { id: 'rep5', orderId: 'ord5', patientId: 'p6', test: 'D02', status: 'final', version: 1, issuedAt: d(20), items: [{ code: 'echo.avpg', label: 'Aortic valve mean gradient', value: 36, unit: 'mm[Hg]' }], conclusion: 'Progression compared with prior study, severity as stated by reporting cardiologist (synthetic). Method: continuous-wave Doppler.', source: { system: 'mock-pacs', sourceId: 'ECH-10377' }, viewerLink: 'mock-pacs://study/ECH-10377', acknowledgedBy: 'u-walker', acknowledgedAt: d(19) },
  { id: 'rep6', orderId: 'ord6', patientId: 'p4', test: 'D02', status: 'final', version: 1, issuedAt: d(290), items: [{ code: 'echo.ef', label: 'LVEF (biplane)', value: 61, unit: '%' }], conclusion: 'Baseline study (synthetic). Method: biplane Simpson.', source: { system: 'mock-pacs', sourceId: 'ECH-09950' }, acknowledgedBy: 'u-walker', acknowledgedAt: d(289) },
  { id: 'rep7', orderId: 'ord7', patientId: 'p4', test: 'D02', status: 'final', version: 1, issuedAt: d(10), items: [{ code: 'echo.ef', label: 'LVEF (biplane)', value: 49, unit: '%' }], conclusion: 'Follow-up study (synthetic). Method: biplane Simpson.', source: { system: 'mock-pacs', sourceId: 'ECH-10390' } },
];

/** Read-only view of the (mock) external oncology record. Never edited by Cardioveya (J6 step 5). */
export const ONCOLOGY_EXPOSURE: Record<string, { source: string; regimen: string; status: string; updated: string; oncologist: string }> = {
  p4: { source: 'Mock oncology system (external, read-only)', regimen: 'Anthracycline-containing regimen followed by HER2-targeted therapy (demo description)', status: 'HER2-targeted therapy ongoing', updated: d(6), oncologist: 'Dr A Rao (oncology, demo)' },
};


/** Missed-transmission window for "disconnected" device state: placeholder, needs local protocol (G-register H11). */
export const DEVICE_DISCONNECT_DAYS_PLACEHOLDER = 14;
