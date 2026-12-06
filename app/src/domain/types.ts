// Canonical domain model (see docs/DATA_MODEL.md). All records are synthetic.

export type CountryCode = 'NZ' | 'AU' | 'IE' | 'UK';

export type RoleId =
  | 'consultant'
  | 'registrar'
  | 'hf-nurse'
  | 'nurse-practitioner'
  | 'pharmacist'
  | 'physiologist'
  | 'sonographer'
  | 'interventional'
  | 'cath-nurse'
  | 'rehab'
  | 'admin'
  | 'gp'
  | 'patient'
  | 'service-manager'
  | 'informatics'
  | 'safety-officer'
  | 'data-steward'
  | 'integration';

export type NonValue = 'missing' | 'not-assessed' | 'not-applicable' | 'declined' | 'unknown';

export type SourceSystem =
  | 'manual'
  | 'mock-pas'
  | 'mock-lis'
  | 'mock-pacs'
  | 'mock-ecg'
  | 'mock-device'
  | 'mock-oncology'
  | 'patient-portal'
  | 'home-device'
  | 'ai-suggestion-accepted'
  | 'import';

export interface Provenance {
  system: SourceSystem;
  sourceId?: string;
  method?: string;
}

export interface Actor {
  userId: string;
  role: RoleId;
}

export interface Signature {
  userId: string;
  role: RoleId;
  at: string;
  simulated: true;
}

export interface Coded {
  system: 'SNOMED' | 'LOINC' | 'UCUM' | 'ICD10' | 'MED-DICT' | 'LOCAL';
  code: string;
  display: string;
  /** true = demonstration concept; verify against the current national edition */
  demo: boolean;
}

export interface User {
  id: string;
  name: string;
  role: RoleId;
  title: string;
  siteIds: string[];
  /** e.g. prescribing scope for nurse practitioners (demo only) */
  scope?: string[];
}

export interface Site {
  id: string;
  name: string;
  orgName: string;
  country: CountryCode;
  timeZone: string;
  department: string;
}

export interface Identifier {
  namespace: string; // NHI, IHI, NHS, CHI, HC, MRN, DEMO
  value: string;
}

export type AllergyStatus =
  | { kind: 'allergy'; substance: string; reaction: string; verified: string }
  | { kind: 'nka'; verified: string }
  | { kind: 'not-recorded' };

export interface Patient {
  id: string; // internal key
  demoId: string; // DEMO-001
  givenName: string;
  familyName: string;
  dob: string; // ISO date
  sex: 'Male' | 'Female' | 'Other' | 'Unknown';
  identifiers: Identifier[];
  allergies: AllergyStatus[];
  language: string;
  interpreter: boolean;
  siteId: string;
  summary: string;
  synthetic: true;
}

export type ConditionStatus = 'active' | 'resolved' | 'suspected';

export interface Condition {
  id: string;
  patientId: string;
  code: Coded;
  label: string;
  onset: string;
  status: ConditionStatus;
  certainty: 'confirmed' | 'provisional';
  owner: string;
  source: Provenance;
}

export type ResultStatus = 'preliminary' | 'final' | 'amended';

export interface Observation {
  id: string;
  patientId: string;
  code: string; // field dictionary id, e.g. obs.sbp
  label: string;
  value: number | null;
  nonValue?: NonValue;
  unit: string;
  clinicalTime: string;
  recordedTime: string;
  source: Provenance;
  status: ResultStatus;
  context?: string; // e.g. "seated, left arm"
  amends?: string;
}

export type PlanStatus = 'draft' | 'active' | 'paused' | 'completed' | 'closed';

export interface CarePlan {
  id: string;
  patientId: string;
  templateId: string;
  templateVersion: string;
  title: string;
  conditionIds: string[];
  status: PlanStatus;
  owner: string;
  start: string;
  nextReview?: string;
  goals: { id: string; text: string; setBy: string; at: string; status: 'active' | 'achieved' | 'changed' }[];
  lane: number; // colour slot in the pathway lanes
}

export type TaskStatus = 'open' | 'assigned' | 'acknowledged' | 'completed' | 'deferred' | 'escalated';

export interface Task {
  id: string;
  patientId: string;
  title: string;
  planIds: string[];
  ownerId: string;
  due: string;
  status: TaskStatus;
  priority: 'routine' | 'soon' | 'urgent';
  createdAt: string;
  history: { at: string; by: string; action: string; reason?: string }[];
  relatedId?: string; // triggering object (report, change, referral)
}

export type MedStatus = 'draft' | 'review' | 'signed' | 'active' | 'held' | 'stopped' | 'superseded';

export interface MedicationRequest {
  id: string;
  patientId: string;
  medicine: string;
  code: Coded;
  /** synthetic display value only, not a dosing reference */
  dose: string;
  frequency: string;
  route: string;
  indications: string[]; // plan ids or condition labels
  status: MedStatus;
  start: string;
  prescriberId: string;
  supersedes?: string;
  flags?: string[];
}

export type TimelineCategory =
  | 'referral'
  | 'encounter'
  | 'assessment'
  | 'result'
  | 'medication'
  | 'plan'
  | 'task'
  | 'letter'
  | 'procedure'
  | 'device'
  | 'monitoring'
  | 'decision';

export interface TimelineEvent {
  id: string;
  patientId: string;
  at: string;
  category: TimelineCategory;
  title: string;
  detail?: string;
  planIds: string[];
  actor?: string;
  source: Provenance;
  status?: string;
}

export interface Referral {
  id: string;
  patientId: string;
  source: string;
  reason: string;
  received: string;
  urgencyRequested: 'routine' | 'soon' | 'urgent';
  urgencyAssigned?: 'routine' | 'soon' | 'urgent';
  ownerId?: string;
  state: 'received' | 'triage' | 'accepted' | 'info-requested' | 'redirected' | 'declined' | 'booked' | 'completed' | 'cancelled';
  history: { at: string; by: string; action: string; reason?: string }[];
}

export interface AuditEvent {
  id: string;
  at: string;
  actorId: string;
  role: RoleId;
  action: string;
  patientId?: string;
  objectRef?: string;
  oldValue?: string;
  newValue?: string;
  reason?: string;
  correlationId: string;
  outcome: 'success' | 'denied';
}

export interface MonitoringFeed {
  id: string;
  patientId: string;
  label: string;
  source: SourceSystem;
  lastReceived: string;
  /** placeholder window, requires governance approval */
  staleAfterHours: number;
}

/* ---------- Gate 5 entities ---------- */

export interface PlanTemplateVersion {
  templateId: string;
  title: string;
  version: string;
  status: 'published' | 'draft' | 'retired';
  conditionHint: string; // SNOMED display used to suggest the template (clinician still chooses)
  defaultTasks: { title: string; ownerRole: RoleId; dueInDays: number }[];
  goalPrompts: string[]; // prompts only; the clinician writes the goal
  reviewIntervalDays: number | null; // null = clinician sets it
}

export interface MedicationChange {
  id: string;
  patientId: string;
  medicationId: string; // current order being changed
  medicine: string;
  fromDose: string;
  fromFrequency: string;
  toDose: string; // clinician-entered
  toFrequency: string;
  kind: 'dose-change' | 'start' | 'hold' | 'stop';
  rationale: string;
  observationsReviewed: string[];
  status: 'draft' | 'review' | 'signed' | 'returned';
  proposedBy: string;
  proposedAt: string;
  signedBy?: string;
  signedAt?: string;
  returnReason?: string;
  monitoring: { title: string; due: string; ownerId: string };
  notifyGp: boolean;
  acknowledgedFlags: string[];
  newMedicationId?: string;
}

export interface ReconciliationItem {
  id: string;
  patientId: string;
  medicine: string;
  hospital?: string; // prescribed in this platform
  gp?: string; // imported from GP / shared care list
  patientReported?: string;
  discrepancy: 'none' | 'dose' | 'missing-from-list' | 'start-date' | 'duplicate-indication';
  status: 'open' | 'resolved';
  resolution?: string;
  reason?: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export type OrderStatus = 'draft' | 'authorised' | 'scheduled' | 'in-progress' | 'completed' | 'cancelled';

export interface DiagnosticOrder {
  id: string;
  patientId: string;
  test: string; // D01..D14 code
  testLabel: string;
  reason: string;
  priority: 'routine' | 'soon' | 'urgent';
  requesterId: string;
  requestedAt: string;
  status: OrderStatus;
  accession: string;
  planIds: string[];
}

export interface ResultItem { code: string; label: string; value: number | null; unit: string; range?: string; flag?: 'H' | 'L' }

export interface DiagnosticReport {
  id: string;
  orderId: string;
  patientId: string;
  test: string;
  status: 'preliminary' | 'final' | 'amended';
  version: number;
  issuedAt: string;
  items: ResultItem[];
  conclusion?: string;
  machineFindings?: string;
  source: Provenance;
  viewerLink?: string; // mock link to source system
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  previousVersionId?: string;
}

export interface Communication {
  id: string;
  patientId: string;
  kind: 'gp-letter' | 'patient-message' | 'discharge-summary' | 'specialist-letter';
  to: string;
  subject: string;
  body: string;
  status: 'draft' | 'signed' | 'sent' | 'delivered' | 'acknowledged' | 'failed';
  createdBy: string;
  createdAt: string;
  history: { at: string; status: string; by?: string }[];
  relatedId?: string;
}

/* ---------- Gate 5c entities ---------- */

export interface DeviceRecord {
  id: string; patientId: string; type: string; manufacturer: string; model: string; serial: string; leads: string[]; implantDate: string; indication: string; feedId?: string;
}

export interface Transmission {
  id: string; patientId: string; deviceId: string; receivedAt: string;
  kind: 'scheduled' | 'alert';
  /** priority as assigned by the (mock) vendor; Cardioveya does not re-score */
  vendorPriority: 'high' | 'medium' | 'low';
  summary: string;
  items: { label: string; value: string }[];
  status: 'new' | 'reviewed';
  disposition?: 'no-action' | 'contact-patient' | 'book-clinic' | 'escalate';
  note?: string; reviewedBy?: string; reviewedAt?: string;
}

export type ProcedureStage = 'requested' | 'readiness' | 'scheduled' | 'in-lab' | 'recovery' | 'discharged' | 'cancelled';
export interface ChecklistItem { id: string; label: string; status: 'open' | 'done' | 'na'; reason?: string; by?: string; at?: string }
export interface ProcedureCase {
  id: string; patientId: string; procedure: string; planIds: string[]; operatorId: string; stage: ProcedureStage; scheduledFor?: string;
  checklist: ChecklistItem[]; reportResponseId?: string; dischargeCommId?: string; history: { at: string; by: string; stage: string; reason?: string }[];
}

export type RehabStage = 'referred' | 'intake' | 'active' | 'completed' | 'declined' | 'withdrawn';
export interface RehabEpisode {
  id: string; patientId: string; planIds: string[]; stage: RehabStage; sessionsPlanned: number | null;
  sessions: { id: string; at: string; attended: boolean; reason?: string; by: string }[];
  history: { at: string; by: string; stage: string; reason?: string }[];
}

export interface MdtCase {
  id: string; patientId: string; meeting: string; question: string; evidence: string[];
  status: 'draft' | 'listed' | 'discussed' | 'signed';
  participants: string[]; options?: string; preference?: string; decision?: string; dissent?: string; ownerId?: string; reviewDate?: string;
  signedBy?: string; signedAt?: string;
}

export interface SurveillanceItem {
  id: string; patientId: string; planId: string; test: string; testLabel: string; due: string; setBy: string; orderId?: string; status: 'planned' | 'requested' | 'done' | 'cancelled'; reason?: string;
}

export interface FeedReview { id: string; feedId: string; patientId: string; at: string; by: string; action: 'no-action' | 'contacted-patient' | 'escalated'; note?: string; readingsSeen: number }
