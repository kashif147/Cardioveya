# Data model

**Gate 2 deliverable · 6 Dec 2026.** Canonical model for the prototype's typed store. FHIR names are conceptual mappings (PRD §8), not claims of partner support.

## 1. Conventions (all entities)

```ts
interface Meta {
  id: string;                 // internal UUID; never a hospital identifier (PRD §7)
  tenantId: string; orgId: string; siteId?: string;
  status: string;             // per state machine below
  version: number;            // optimistic concurrency; conflicts surface a conflict state
  clinicalTime?: string;      // when it happened (ISO 8601 UTC)
  recordedTime: string;       // when entered
  receivedTime?: string;      // when received from source
  author: { userId: string; role: RoleId };
  source: Provenance;         // system, message id, original identifier, method
  signature?: Signature;      // simulated: who, role, credential scope, time
  amends?: string;            // id of the record this corrects (non-destructive)
  amendmentReason?: string;
  synthetic: true;            // every record
}
interface Provenance { system: 'manual'|'mock-pas'|'mock-lis'|'mock-pacs'|'mock-ecg'|'mock-device'|'mock-oncology'|'patient-portal'|'ai-suggestion-accepted'|'import'; sourceId?: string; sourceVersion?: string; method?: string; }
type NonValue = 'missing' | 'not-assessed' | 'not-applicable' | 'declined' | 'unknown';
interface Coded { system: 'SNOMED'|'LOINC'|'UCUM'|'ICD10'|'ICD10AM'|'OPCS4'|'MED-DICT'|'LOCAL'; code: string; display: string; version?: string; demo: boolean /* true = DEMO concept, verify */; }
interface Quantity { value: number; unit: string /* UCUM */; }
```

Corrections never overwrite: a correction is a new record with `amends`; views show the latest with an amendment chain.

## 2. Domain entities

| Context | Entity | Key fields | FHIR concept |
|---|---|---|---|
| Identity & org | Organisation, Site, Department | name, country, timeZone | Organization, Location |
| | User, RoleAssignment, Credential | role, sites, scope (e.g. prescribing classes) | Practitioner, PractitionerRole |
| | CountryPack | identifier namespaces, editions, dictionaries, registries, locale, tool lists | (config) |
| Patient | Patient | names, dob, sex/gender, language, interpreter, ethnicity (policy), contacts | Patient |
| | Identifier | namespace (NHI/IHI/NHS/CHI/H&C/MRN/DEMO), value, assigner | Patient.identifier |
| | Allergy | substance (Coded), reaction, verification, or NonValue | AllergyIntolerance |
| | PotentialMatch | candidate pair, score label, status (review/confirmed distinct/merged by authorised user) | — |
| Care | Referral | source, reason, urgency requested/assigned, attachments, owner, disposition | ServiceRequest |
| | Encounter, Appointment | type, clinic, attendance, preference vs service priority | Encounter, Appointment |
| | Condition | code, certainty, status, onset, resolution, severity (separate), evidence, owner | Condition |
| | Observation | code (LOINC where applicable), value Quantity or NonValue, method, context (e.g. BP position/arm/cuff), device | Observation |
| | RiskAssessment | tool, toolVersion, inputs[], missingInputs[], result (clinician-entered), interpretation | RiskAssessment |
| | FormResponse | formVersionId (pinned), answers, status | QuestionnaireResponse |
| Plans | CarePlanTemplate, TemplateVersion | immutable after publish | PlanDefinition |
| | CarePlan | templateVersionId (pinned), conditions[], owner, goals[], reviewInterval, closureReason | CarePlan |
| | Goal | description, target (clinician-entered), status history | Goal |
| | Task | owner, team, dueDate, priority, linkedConditions[], trigger (object ref), dedupeKey | Task |
| Medicines | MedicationStatement | reported use, source, last dose, adherence | MedicationStatement |
| | MedicationRequest | medicine (Coded), dose (synthetic Quantity), route, frequency, indications[], start/stop/review, prescriber | MedicationRequest |
| | MedicationChange | from/to request ids, proposal, rationale, observationsReviewed[], approvals[], effectiveDate | (Provenance + Task) |
| | ReconciliationItem | reported/imported/prescribed refs, discrepancy type, resolution, reason | — |
| | SafetyFlag | type (allergy/duplication/interaction/renal/missing-data/stale), source = mock fixture, acknowledgement | DetectedIssue |
| Diagnostics | DiagnosticOrder | test (D01–D14), reason, priority, requester, accession | ServiceRequest |
| | DiagnosticReport | template, status, version, observations[], machine vs clinician findings, viewer link | DiagnosticReport |
| | ImagingStudyRef | Study UID (demo), source PACS, availability | ImagingStudy |
| Procedures | ProcedureRequest, Procedure, Checklist, RecoveryRecord | type, team, resource, items with unresolved state | Procedure |
| Devices | Device, Lead, DeviceInterrogation, DeviceAlert | model, serial/UDI (demo), battery as reported, episodes, alert source/priority | Device, Observation |
| Rehab | RehabProgramme, RehabSession | eligibility, goals, attendance, outcomes | CarePlan, Encounter |
| Monitoring | MonitoringFeed, Reading | feed status (active/stale/disconnected), validation state | Device, Observation |
| Oncology | OncologyExposure (read-only external) | regimen label, start/end, source | MedicationStatement (external) |
| MDT | MDTMeeting, MDTCase, MDTDecision | participants, evidence refs, options, preference, decision, dissent, owner | CarePlan/Communication |
| Comms | Communication, DischargeSummary | recipients, delivery status (draft/signed/sent/delivered/acknowledged/failed) | Communication, DocumentReference |
| Registry | RegistryDefinition, RegistryMapping, RegistryRecord | dataset version, field→source map, missing fields, validation, mock export, outcome | — |
| AI | AISuggestion | capability, input refs, output, evidenceSpans[], uncertainty, fixtureId, status, edits, reviewer | (Provenance) |
| Integration | IntegrationMessage | channel (HL7v2/FHIR/DICOM/vendor), type (ADT/ORU…), status (received/processed/failed/duplicate/quarantined/replayed), payload (synthetic) | (Bundle/MessageHeader) |
| Governance | GovernedContent, ContentVersion, Approval | kind (form/pathway/rule/template/value set/mapping/worklist/dashboard), version lifecycle | — |
| | AuditEvent | action, actor, role, time, patient, objectRef, old/new, reason, correlationId | AuditEvent |

Relationships follow PRD §7: Patient 1:N Encounters/Conditions/Observations/CarePlans; CarePlan N:M Conditions and Tasks; MedicationRequest N:M indications; MedicationChange references superseded and replacement; DiagnosticReport links order and observations; Procedure → optional Device; MDTDecision → evidence and plans; Task → owner and trigger; TemplateVersion immutable after publish.

## 3. Metadata-driven forms engine

```ts
interface FormDefinition { id: string; code: 'F01'…'F30'|'D01'…'D14'|string; title: string; owner: string; tier: 'T1'|'T2'|'T3'|'T4'; }
interface FormVersion extends Meta { formId: string; semver: string; lifecycle: 'draft'|'in-review'|'approved'|'published'|'retired'; sections: Section[]; changeNote: string; }
interface Section { id: string; title: string; fields: FieldDef[]; visibleWhen?: Expr; }
interface FieldDef {
  id: string;                     // stable, e.g. obs.sbp
  label: string; help?: string;
  type: 'text'|'longtext'|'number'|'quantity'|'date'|'datetime'|'boolean'|'choice'|'multichoice'|'coded'|'score'|'file'|'repeat';
  unit?: string;                  // UCUM, fixed or choice
  range?: { min?: number; max?: number };   // structural only, e.g. EF 0–100; no clinical thresholds
  valueSet?: string;              // terminology binding
  requiredness: 'R'|'C'|'O'; requiredWhen?: Expr; visibleWhen?: Expr;
  allowNonValues: NonValue[];     // required fields accept a non-value with reason, never force invented data
  fhirPath?: string; registryMap?: string[]; privacy: 'standard'|'sensitive'|'restricted';
  licence?: { instrument: string; status: 'licensed'|'pending'|'not-required' };
}
type Expr = { field: string; op: 'eq'|'neq'|'in'|'present'|'absent'|'gt'|'lt'; value?: unknown } | { all: Expr[] } | { any: Expr[] };
```

Responses store `formVersionId`; publishing v1.1 never alters v1.0 responses. History comparison renders two responses of the same form side by side with changed fields highlighted.

## 4. State machines

| Entity | States and transitions | Guards |
|---|---|---|
| Referral | received → triage → {accepted, info-requested, redirected, declined} → booked → completed; cancelled (reason) | decline/redirect require reason |
| CarePlan | draft → active → paused → {completed, closed} | owner + reason on every transition |
| Order | draft → authorised → {scheduled, in-progress} → {completed, cancelled}; failed-delivery branch | authorise requires role |
| Result | preliminary → final → amended (n) ; acknowledged → actioned | amended **reopens** review task |
| Task | open → assigned → acknowledged → completed; deferred (reason), escalated (recipient) | overdue computed from due date, not a state |
| MedicationChange | draft → review → signed → active; previous request → superseded; hold/stop explicit | sign requires credential scope; safety flags acknowledged |
| Procedure | requested → booked → readiness-reviewed → performed → recovery → finalised; cancelled/rescheduled | unresolved checklist blocks readiness |
| Device | implanted/active → {replaced, explanted}; interrogations separate | |
| Alert (monitoring/device) | new → assigned → acknowledged → actioned → closed; escalated | missed data, disconnected, amended are separate event types |
| Communication | draft → signed → sent → delivered → acknowledged; failed → retry | |
| AISuggestion | generated → {accepted, edited-accepted, rejected (reason)} | only humans transition; nothing writes to record until accepted |
| GovernedContent | draft → in-review → approved → published → retired | approver ≠ author |
| RegistryRecord | eligible → staged → missing-data → validated → exported (mock) → {accepted, rejected} → amended | |
| IntegrationMessage | received → processed / failed → retried / quarantined → reconciled; duplicate detected → ignored (linked) | idempotency key |

## 5. Store, persistence and failure simulation

- Single typed store (e.g. Zustand or Redux Toolkit) with action functions that **enforce permissions and state guards**, write AuditEvent and timeline entries in the same transaction.
- Persisted to IndexedDB (fallback localStorage); versioned seed; "Reset demo data" in admin and footer.
- Simulated latency, and a demo control to inject failures (failed save, conflict, stale feed, duplicate message) for J8 tests. Failed save keeps the draft.
- No network calls; a build-time check fails if any `fetch`/XHR to non-relative URLs exists (BRF 8: verify no production endpoints).

## 6. Seed data plan

7 patients (CLINICAL_WORKFLOWS §2), ~18 months of history each, ~15 demo users, 4 country packs, 2 orgs per country with 1–3 sites, template library (F01–F30 v1.0; selected v1.1 drafts), demo value sets, ~60 integration messages (incl. failed, duplicate, amended), AI fixtures per capability with evidence spans.
