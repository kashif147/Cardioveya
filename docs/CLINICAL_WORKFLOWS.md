# Clinical personas and workflows

**Gate 1 deliverable · 6 Dec 2026.** Workflow requirements, not prescribing protocols. No step automatically diagnoses, changes a dose, holds a treatment or triages an emergency (PRD §3). All patients are synthetic.

## 1. Clinical personas

Demo users are fictional. "Can sign" is demo-only and enforced in the UI (BRF 5).

| Persona (demo user) | Daily queue / jobs to be done | Lands on | Can sign | Cannot |
|---|---|---|---|---|
| Consultant cardiologist (Dr Mere Walker) | Triage referrals, clinic, review results, sign plans/decisions, MDT | Clinic dashboard: today's clinic, results to review, referrals to triage | Assessments, plans, mock medication changes, reports, MDT decisions | Edit oncology regimen; publish clinical content |
| Registrar (Dr Sam Okafor) | Histories, draft plans, request investigations, review results | Clinic dashboard | Assessments; orders within delegated policy | Final sign of medication changes (needs consultant co-sign) |
| HF nurse specialist (Aroha Tane) | Titration queue, phone reviews, observations, patient contact | Titration and monitoring worklist | Assessments, observations; *proposes* medication changes | Sign medication changes |
| Nurse practitioner (prescriber) (Lena Fischer) | As HF nurse, plus authorised prescribing within scope | Titration worklist | Mock medication changes within credential scope | Out-of-scope medication classes (demo flag) |
| Clinical pharmacist (Priya Raman) | Reconciliation, interaction review, anticoagulation review, verification | Reconciliation and verification queue | Verification; reconciliation decisions | Prescriber signature |
| Cardiac physiologist (Tom Hughes) | ECG/Holter/exercise tests, device interrogations, remote transmissions | Device and rhythm worklist | Device observations and interrogation records | Clinical interpretation sign-off beyond scope |
| Sonographer (Jess Ward) | Acquire echo, enter measurements, prepare report | Echo worklist | Preliminary report | Final report (cardiologist) |
| Interventional cardiologist (Dr Hamish Reid) | Procedure list, consent, cath report, complications | Procedure list | Procedure report, readiness sign-off | — |
| Cath lab nurse (Mia Taufa) | Readiness checklist, recovery, handover | Procedure readiness list | Checklist items, recovery record | Procedure report |
| Rehab physiotherapist (Ben Carter) | Intake, goals, sessions, non-attendance follow-up | Rehab programme list | Rehab records | Medication changes |
| Booking administrator (Nikki Brown) | Referral routing, booking, waiting list | Referral inbox and waiting list | — (administrative only) | Any clinical decision; clinical notes hidden by default |
| GP / community team (Dr Kate Lim, external) | Receive letters, acknowledge, reconcile shared-care meds | Shared-care inbox | Acknowledge receipt | Edit hospital record |
| Patient / whānau (Alex Morgan, DEMO-001) | See plan, appointments, report readings/symptoms | Patient portal | Submit readings, questionnaires | See clinician-only notes, draft results |
| Service manager (Grace Liu) | Capacity, overdue tasks, quality, equity | Operational analytics | — | Identifiable records by default |
| Clinical informatics lead (Owen Park) | Author forms, pathways, rules, mappings | Configuration studios | Submit for approval | Approve own content |
| Clinical safety officer (Dr Anna Byrne) | Approve clinical content, review hazard log and overrides | Governance queue | Approve/publish content | — |
| Registry data steward (Raj Singh) | Resolve missing fields, validate, stage exports | Registry staging | Validate submissions | Clinical documentation |
| Integration analyst (Chloe Martin) | Failed messages, duplicates, reconciliation | Integration monitor | Retry, quarantine, reconcile | Clinical content |

## 2. Synthetic patients

PRD §10 defines six. A seventh is added for USR journey 7 (prevention) because none of the six is a primary-prevention patient (see G08).

| Patient | Conditions | Concurrent pathways | Journeys |
|---|---|---|---|
| DEMO-001 Alex Morgan, 68 | HF (HFrEF, historical EF 32%), AF | HF + AF + RPM | J1, J2 (second plan), J8 |
| DEMO-002 Jamie Patel, 74 | AF, CKD | AF + anticoagulation review | J2 |
| DEMO-003 Taylor Ngata, 59 | ACS → PCI (mock LAD) | ACS/post-PCI + rehab + secondary prevention | J3 |
| DEMO-004 Casey Wilson, 53 | Breast cancer, cardio-oncology surveillance | Cardio-oncology surveillance | J6 |
| DEMO-005 Jordan Lee, 79 | Pacemaker (DEMO-SERIAL-05) | Device follow-up + remote monitoring | J4 |
| DEMO-006 Riley Chen, 70 | Aortic valve disease | Valve surveillance + Heart Team | J5 |
| DEMO-007 Morgan Hale, 52 *(added)* | Hypertension, dyslipidaemia, no prior CVD | Prevention | J7 |

Values are illustrative and do not imply action thresholds. Medication doses in fixtures are synthetic display values, never targets or recommendations (G14).

## 3. End-to-end journeys

Each step names the actor, the screen and the resulting state change. Every step writes an audit event and a timeline event.

### J1 Heart failure diagnosis, medication optimisation and monitoring (USR 1, PRD journey 1)
1. Admin receives referral; AI extracts draft fields with evidence spans; admin verifies (S02, F01). Referral: received → triage.
2. Consultant accepts and assigns urgency (triage → accepted → booked) (S02, S43).
3. Pre-consultation AI summary reviewed and accepted (S04).
4. Registrar records initial consultation, examination, HF assessment; signs (S05, F02, F03, F06). NYHA and ACC/AHA stage recorded separately.
5. HF condition confirmed with SNOMED demo concept; phenotype recorded with EF method/date (S44).
6. Consultant activates HF pathway template v1.0 (S06); goals entered by clinician.
7. Echo and labs ordered (S09, D02, D10); mock results arrive (preliminary → final); one lab missing → shown as **unknown**, not normal.
8. HF nurse opens titration workspace (S08, F14): current regimen, trends, proposed change with rationale; status draft → review.
9. Consultant (or NP within scope) signs the simulated change → previous order **superseded**, new order active, follow-up lab task created, GP letter drafted (S08 → S16).
10. Patient reports home readings in portal (S28, F24); nurse reviews trend; stale feed shown if no reading received.
11. Follow-up review (F30); plan goals updated without rewriting history. Refresh preserves all state.

### J2 Atrial fibrillation assessment and longitudinal management (USR 2, PRD journey 2)
1. ECG result (D01) with machine vs clinician findings; clinician acknowledges.
2. AF assessment (F07); clinician enters stroke and bleeding risk scores with tool/version per country pack; missing inputs visible.
3. Activate AF plan alongside existing HF plan (DEMO-001) → two concurrent plans; shared renal-function task deduplicated but linked to both conditions.
4. Pharmacist reconciles medicines (F13): reported vs imported vs prescribed; duplicate-indication flag raised without a duplicate prescription; discrepancy resolved with reason.
5. Anticoagulation review (F15) for DEMO-002 with renal function and method; signed decision; review task assigned.
6. Longitudinal view: AF episodes, ECGs and anticoagulation history on the timeline over 12 months of synthetic history.

### J3 ACS, intervention and cardiac rehabilitation (USR 3, PRD journey 3)
1. Source event imported from mock ED system; event times shown as reported with source ownership (F05, retrospective documentation).
2. Procedure request and readiness checklist (S12, F16); unresolved item blocks "ready" with reason.
3. Cath/PCI report imported and reviewed (F17, D09); implant details recorded.
4. Recovery record (F21) and handover.
5. Medication reconciliation (F13) and clinician antithrombotic plan with intended review date.
6. Discharge/shared-care summary drafted with pending results and follow-up owner (S16, F25); signed; simulated send → delivered → GP acknowledges.
7. Rehab referral → intake (F22) → sessions (F23) including a non-attendance follow-up → completion.
8. Registry staging (S22): ANZACS-QI-style record with missing fields, provenance, steward validation, mock export.

### J4 Implanted device management and remote monitoring (USR 4, PRD journey 5)
1. Register mock implant (F19) with model/serial/UDI (demo) and leads.
2. Import interrogation (F20, D14); duplicate transmission import produces no duplicate record.
3. Alert enters device worklist with context (rhythm, anticoagulation); physiologist assigns and reviews; routine transmission cleared in two actions; abnormal requires full review.
4. "Device disconnected" state after missed transmission window (configurable placeholder) → outreach task.
5. Acknowledge and schedule next check (S43).

### J5 Valvular heart disease assessment and MDT review (USR 5)
1. Echo report (D02) with valve findings; compare with prior comparable study.
2. Valve assessment (F09); frailty and surgical-risk scores as clinician-entered, licence-pending placeholders (EuroSCORE II / STS).
3. Case listed for Heart Team meeting (S29); evidence pack assembled (AI-prepared, clinician-reviewed).
4. Heart Team decision (F27): participants, options, patient preference, decision, dissent, owner, review date; signed.
5. Referrals/tasks created from the decision; surveillance or procedure pathway activated.

### J6 Cardio-oncology surveillance (USR 6, PRD journey 4)
1. Linked oncology regimen and exposure displayed read-only from mock external oncology system (S15).
2. Baseline EF 61% and follow-up EF 49% compared (same method flagged; method difference would be shown).
3. Surveillance task and joint review created (F26).
4. Cardiology and oncology reviews recorded; both acknowledge the joint decision.
5. Oncology plan visibly unchanged; no automatic hold.

### J7 Preventive care and risk management (USR 7)
1. Prevention assessment (F04) for DEMO-007 with lipid panel, BP context, smoking, diabetes, family history.
2. Clinician enters risk result from the country's approved tool, with model name and version (no calculation in prototype).
3. Clinician-agreed goals (BP, lipids, lifestyle) and review interval.
4. Home BP readings via portal; trend with missing days shown.
5. Reassessment (F30); goal progress recorded.

### J8 Clinical safety journey (PRD journey 6)
Wrong patient / unsaved switch blocked; missing lab shown as unknown; amended result reopens review task; failed save preserves draft; unauthorised role cannot sign (button disabled with reason **and** action rejected by store); duplicate import creates no duplicate order; every action audited.

### J9 Design acceptance journey (BRF "Design acceptance")
Referral → longitudinal record → structured assessment → two concurrent plans → investigation request → mock result acknowledged → medicine reconciled → simulated prescriber decision → monitoring tasks → shared-care communication → audit/registry record staged, with consistent linked state across all screens. Covered by J1 + J2 + J3 on DEMO-001 and DEMO-003.

### Additional required tests (BRF 8)
Country switch, template versioning, missing registry data, AI accept/reject with provenance, correction workflow, permission denial, duplicate import, no production endpoints.

## 4. Workflow relationships

```
Referral ─accept─▶ Encounter/Appointment ─▶ Assessment(s) ─▶ Condition(s)
                                                   │               │
                                                   ▼               ▼
                                Order ─▶ Result ─ack─▶ Task ◀── CarePlan (N per patient)
                                                   │               │
                                     MedicationChange ◀── Titration review
                                                   │
                         Shared-care letter ◀──────┴──▶ Monitoring task ──▶ Patient portal readings
                                                   │
                                  MDT decision ◀───┴──▶ Registry staging ──▶ Mock export
```
Every arrow writes AuditEvent + timeline entry; every object carries provenance.
