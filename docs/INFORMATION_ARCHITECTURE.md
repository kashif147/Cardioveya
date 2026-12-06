# Information architecture

**Gate 2 deliverable · 6 Dec 2026.** Reconciles PRD §6 navigation with the 26 USR modules (G17).

## 1. Application shell

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ SYNTHETIC PROTOTYPE · NOT FOR CLINICAL USE                    (always visible)   │
├──────────────────────────────────────────────────────────────────────────────────┤
│ [≡] Cardioveya  [⊞ launcher] │ Global patient search (/ or Ctrl K) │ Country ▾ Site ▾ │
│                              │                                     │ Tasks ● AI ● Role ▾│
├─────────┬────────────────────────────────────────────────────────────────────────┤
│ Global  │  Patient banner (sticky, when in patient context)                       │
│ nav     ├───────────────┬───────────────────────────────────────┬────────────────┤
│ (rail,  │ Contextual    │  Main workspace (full page)            │ Right panel:  │
│ collap- │ sidebar       │                                        │ AI assistant /│
│ sible)  │ (patient or   │                                        │ drawer        │
│         │ module)       │                                        │ (slide-out)   │
└─────────┴───────────────┴───────────────────────────────────────┴────────────────┘
```

- **Top bar:** app launcher, global patient search (name, DEMO id, national identifier label per country), country pack, site/department, task and notification counts, AI inbox, demo role switcher (labelled "Demo role"), profile.
- **Global nav rail** (grouped, collapsible to icons on tablet):
  - **Home** — role dashboard (S01)
  - **My work** — Worklists (S11), Referrals (S02), Results inbox (S49), Schedule (S43), Correspondence (S45), AI review inbox (S25)
  - **Patients** — search and lists (S03)
  - **Services** — Heart failure, Rhythm & AF, Coronary & cath lab (S12), Electrophysiology, Devices (S50), Structural & valve (S48), Rehabilitation, Remote monitoring, Prevention (S46), Cardio-oncology, MDT meetings (S29)
  - **Quality** — Registries (S22), Reports & analytics (S17, S30)
  - **Configure** — Studios (S31–S39), Country & terminology (S26, S42), Integrations (S23, S40), Administration (S41), Audit (S19)
- **App launcher (S27):** grid of workspaces filtered by role; recent patients; pinned worklists. One click to any service workspace.
- Items a role cannot use are hidden from nav; deep links show a **permission denied** state with reason.

## 2. Patient workspace

Route root `/patients/:id`. Sticky **patient banner** on every patient route (PAT-01): name, DEMO id + country identifier label, DOB/age, sex, allergies (or "No known allergies — verified date", or "Allergies not recorded" in amber), site and encounter, active condition chips, alerts count, language/interpreter need, record source freshness. Switching patient with unsaved changes requires confirmation.

**Contextual sidebar** — always: Summary, Timeline, Problems, Plans, Assessments, Medications, Investigations, Tasks, Correspondence, Documents, Audit. **Conditional** (appear when relevant condition, plan or data exists; reachable via "More"): Titration, Procedures, Devices, Rehab, Monitoring, Cardio-oncology, MDT, Registry.

## 3. Interaction conventions (PRD §6)

| Pattern | Used for |
|---|---|
| Full page | Assessments, titration workspace, care plan, structured reports, studios |
| Slide-out drawer (right) | Referral detail, new order, result detail, task detail, AI suggestion evidence |
| Modal | Confirmations: sign, activate plan, unsaved changes, override flag |
| Inline row actions | Acknowledge routine result/transmission, assign, defer with reason |

List filters persist on back navigation. Every screen implements loading, empty, stale, permission denied, validation, conflict and failed-save states. Every button acts or is disabled with a stated reason.

## 4. Screen inventory and routes

| ID | Route | Screen | Module | Tier |
|---|---|---|---|---|
| S01 | /dashboard | Role dashboard (actionable queues; counts open filtered lists) | M01 | T1 |
| S02 | /referrals | Referral inbox + triage drawer | M02 | T1 |
| S03 | /patients | Patient search, potential-match warning, create synthetic | M03 | T1 |
| S04 | /patients/:id/overview | Patient summary | M03 | T1 |
| S05 | /patients/:id/assessment/:formId? | Assessment (full page, forms engine) | M04 | T1 |
| S06 | /patients/:id/plans | Concurrent care plans | M06 | T1 |
| S07 | /patients/:id/medications | Medicines: active/reported/stopped, reconciliation, history | M07 | T1 |
| S08 | /patients/:id/titration | Titration workspace (3 columns) | M07 | T1 |
| S09 | /patients/:id/investigations | Orders and results, trends | M08 | T1 |
| S10 | /patients/:id/timeline | Longitudinal timeline | M03 | T1 |
| S11 | /worklists/:listId? | Worklists | M18 | T1 |
| S12 | /procedures | Procedure calendar/list, readiness, recovery | M09/M10 | T2 |
| S13 | /patients/:id/devices | Patient devices and interrogations | M12 | T2 |
| S14 | /patients/:id/rehab | Rehab programme | M13 | T2 |
| S15 | /patients/:id/cardio-oncology | Cardio-oncology split view | M16 | T1 |
| S16 | /patients/:id/discharge | Discharge / shared-care letter | M20 | T1 |
| S17 | /reports | Quality reports | M21/M22 | T2 |
| S18 | /settings/pathways | Care pathway designer | M24 | T1 |
| S19 | /audit | Audit log | M26 | T1 |
| S20 | /assessments/library | Assessment and instrument library | M04 | T1 |
| S21 | /patients/:id/investigations/:reportId/edit | Structured diagnostic report editor | M08 | T2 |
| S22 | /registries | Registry staging | M21 | T2 |
| S23 | /integrations | Integration status | M25 | T2 |
| S24 | /monitoring | Patient monitoring queue (+ patient tab) | M14 | T1 |
| S25 | /ai-inbox | AI review inbox | M23 | T1 |
| S26 | /settings/country | Terminology and country pack settings | M26 | T2 |
| S27 | /launcher | App launcher | shell | T1 |
| S28 | /portal | Patient portal (patient role) | M19 | T2 |
| S29 | /mdt | MDT meeting board, case list, decision capture | M11/M17 | T1 |
| S30 | /analytics | Operational analytics | M22 | T2 |
| S31 | /studio/forms | Clinical form designer | M24 | T1 |
| S32 | /studio/rules | Clinical rule designer | M24 | T2 |
| S33 | /studio/investigations | Investigation template designer | M24 | T2 |
| S34 | /studio/medication-monitoring | Medication monitoring designer | M24 | T2 |
| S35 | /studio/terminology | Terminology manager | M24 | T2 |
| S36 | /studio/registry-mapping | Registry mapping designer | M24 | T2 |
| S37 | /studio/worklists | Worklist designer | M24 | T2 |
| S38 | /studio/dashboards | Dashboard designer | M24 | T3 |
| S39 | /studio/approvals | Content approval queue (shared by all studios) | M24/M26 | T1 |
| S40 | /integrations/messages | Message history, failed/quarantine, reconciliation | M25 | T2 |
| S41 | /admin | Users, roles, credentials, sites (demo) | M26 | T2 |
| S42 | /settings/organisations | Organisations, sites, departments | M26 | T2 |
| S43 | /schedule | Clinics, appointments, waiting list | M18 | T1 |
| S44 | /patients/:id/problems | Problem list / conditions | M05 | T1 |
| S45 | /correspondence | Correspondence and shared-care tracking | M20 | T1 |
| S46 | /services/prevention | Prevention workspace | M15 | T2 |
| S47 | /procedures/:id/report | Cath/EP procedure record | M09/M10 | T2 |
| S48 | /services/structural | Structural heart workspace | M11 | T2 |
| S49 | /results | Results inbox (cross-patient) | M08 | T1 |
| S50 | /services/devices | Device clinic (cross-patient alerts, advisories) | M12 | T2 |
| S51 | /services/:service | Generic service workspace (HF, Rhythm/AF, Rehab, Cardio-oncology): service worklist + cohort | M06 | T2 |

## 5. Role-specific dashboards (S01)

| Role | Queues (each count opens the filtered list) |
|---|---|
| Consultant | Today's clinic with prep status; results to acknowledge; referrals to triage; medication changes awaiting signature; MDT cases |
| HF nurse / NP | Titration reviews due; monitoring readings needing review; stale feeds; overdue labs |
| Pharmacist | Reconciliations pending; anticoagulation reviews; verification requests |
| Physiologist | Device transmissions; interrogations due; disconnected devices |
| Admin | Unassigned referrals; requests for information; bookings; no-shows |
| Service manager | Queue ageing, overdue tasks, referral waits, registry completeness (aggregates) |
| Informatics / safety officer | Content awaiting approval; overrides to review |

No decorative KPIs; zero states say what is empty and why.

## 6. Permissions matrix (demo, enforced in store and UI)

✔ allowed · ◐ draft/propose only · ✖ denied · R read-only

| Action | Consultant | Registrar | HF nurse | NP (prescriber) | Pharmacist | Physiologist | Sonographer | Cath nurse | Rehab | Admin | GP | Patient | Svc mgr | Informatics | Safety officer | Data steward | Integration |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Triage/accept referral | ✔ | ✔ | ◐ | ◐ | ✖ | ✖ | ✖ | ✖ | ✖ | ◐ route only | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Sign assessment | ✔ | ✔ | ✔ | ✔ | ✔ (pharm forms) | ✔ (device forms) | ◐ | ✔ (checklist) | ✔ (rehab) | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Activate care plan | ✔ | ◐ | ◐ | ✔ | ✖ | ✖ | ✖ | ✖ | ✔ (rehab) | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Propose medication change | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Sign medication change (simulated) | ✔ | ◐ co-sign | ✖ | ✔ in scope | ✖ (verify) | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Order investigation | ✔ | ✔ | ◐ | ✔ | ✖ | ◐ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Acknowledge result | ✔ | ✔ | ✔ assigned | ✔ | ✖ | ✔ device | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Final diagnostic report | ✔ | ◐ | ✖ | ✖ | ✖ | ◐ | ◐ preliminary | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| MDT decision sign | ✔ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| Send shared-care letter | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ | ✖ | ✔ | ✖ | ✔ ack | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| View identifiable record | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | R demographics | R shared scope | own only | ✖ | ✖ | R | R staged | R message |
| Author clinical content | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✔ | ◐ | ◐ mappings | ✖ |
| Approve/publish content | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ (not own) | ✔ | ✖ | ✖ |
| Validate registry staging | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✔ | ✖ |
| Retry/quarantine message | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✔ |
| Break-glass access | ✔ reason | ✔ reason | ✔ reason | ✔ reason | ✔ reason | ✔ reason | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | review | ✖ | ✖ |
| View audit | own | own | own | own | own | own | own | own | own | ✖ | ✖ | own access log | aggregate | ✔ | ✔ | ✔ | ✔ |

Site scope: users see patients at their assigned sites; out-of-scope patients appear in search as "restricted" with break-glass option (reason required, audited, reviewed by safety officer).

## 7. Country packs

| Element | NZ | AU | IE | UK |
|---|---|---|---|---|
| Primary patient identifier label | NHI | IHI | IHI | NHS number (Eng/Wal), CHI (Scot), H&C (NI) — by site |
| Provider identifiers | HPI-CPN / HPI facility | HPI-I / HPI-O | local / HSE | GMC/NMC + ODS code |
| SNOMED CT edition (metadata) | NZ edition | SNOMED CT-AU | Irish edition | UK edition |
| Medicines dictionary (metadata) | NZMT / NZULM | AMT | agreed national dictionary (to verify) | dm+d |
| Reporting classification | ICD-10-AM/ACHI | ICD-10-AM/ACHI/ACS | ICD-10-AM/ACHI/ACS (HIPE) | ICD-10 / OPCS-4 |
| Registry templates | ANZACS-QI (deep demo) | NCR, ACOR TAVI (illustrative) | NOCA IHAA (illustrative) | NICOR NCAP MINAP/PCI (illustrative) |
| FHIR profile family (label) | NZ Base / NZCDI | AU Base / AU Core | HSE/HIQA specs (verify) | UK Core |
| Ethnicity value set | NZ standard (policy required) | AU standard (policy required) | IE (policy required) | UK (policy required) |
| Locale | en-NZ, site TZ | en-AU, site TZ | en-IE, site TZ | en-GB, site TZ |
| AF stroke-risk tool options | per approved guideline (G22) | per approved guideline | per approved guideline | per approved guideline |
| Prevention risk tool options | candidates to verify (G09) | ← | ← | ← |

All rows marked "candidate requirement, verify contracts and adoption" (PRD §F1). Switching country re-renders labels, value sets, registry list and locale; it does not change stored clinical data (identifiers held per namespace).

## 8. Module ↔ workflow relationships

| From | Creates / updates | Seen in |
|---|---|---|
| Referral accepted | Patient (or match), Encounter, Appointment, triage tasks | S02, S43, S04, S10 |
| Assessment signed | Observations, Conditions (suggested, clinician confirms), RiskAssessments | S04, S09 trends, S44 |
| Plan activated | CarePlan (pinned template version), Goals, Tasks | S06, S11 |
| Order placed | DiagnosticOrder, Task (result review) | S09, S49 |
| Result final/amended | DiagnosticReport, Observations; (re)opens review task | S09, S49, S04 |
| Titration signed | MedicationChange, superseded/new MedicationRequest, monitoring Task, draft Communication | S07, S08, S11, S16 |
| Device transmission | DeviceInterrogation, alert Task | S13, S50, S24 |
| MDT decision signed | MDTDecision, Tasks, referrals | S29, S06 |
| Discharge signed | DischargeSummary, Communication (sent/delivered/acknowledged) | S16, S45 |
| Registry eligibility | RegistryRecord (staged) | S22 |
| Any of the above | AuditEvent, timeline entry, Provenance | S19, S10 |
| Any AI suggestion | AISuggestion (pending → accepted/edited/rejected) | S25 + context |
