# Requirements traceability matrix

**Gate 1 deliverable · 6 Dec 2026 · Cardioveya (working name) prototype**

Sources: **PRD** = Cardiovascular_Product_Requirements.md v2.0 (master). **BRF** = Claude_Cardiovascular_Prototype_Brief.md (implementation spec). **USR** = Kashif's instruction of 6 Dec 2026 (26 modules, 9 studios, 13 AI capabilities, 7 journeys).
Gaps and contradictions are numbered **G01…** in [DECISIONS_AND_GAPS.md](DECISIONS_AND_GAPS.md).

Status values used throughout the project: **Planned** → **Implemented** → **Tested** (only after a recorded test run), or **Simulated** (works on fixtures, by design), **Deferred** (labelled roadmap), **Blocked** (needs external input). Nothing below is implemented yet; every row is **Planned** at Gate 1.

## 1. Delivery depth tiers

The combined USR + BRF scope (26 modules, 30 forms, 14 investigation templates, 26+ screens, 9 studios, 13 AI capabilities, 4 country packs) is far larger than the PRD's P0. Nothing is removed; instead each item gets an explicit depth (see G07).

| Tier | Meaning in the prototype | Label shown in UI |
|---|---|---|
| **T1 Core** | Full create/edit/review/sign/amend, validation, persistence, permissions, audit. Covered by tests. | none (P0) |
| **T2 Working** | Real interactions on the journey path (create, edit, state change, audit) with reduced breadth. | "P1 scope" or "P2 scope" chip |
| **T3 Sample** | Usable draft form or configuration with sample data; saves and versions; not every branch. | "Sample, P1/P2" chip |
| **T4 Roadmap** | Visible, explained, explicitly disabled with reason (PRD §6: "explicitly disabled with reason"). | "Roadmap" chip + reason |

## 2. Product modules (USR §5) → requirements, screens, tier

| # | Module | PRD requirements | Screens | Forms / templates | Tier | Gap refs |
|---|---|---|---|---|---|---|
| M01 | Clinical dashboard | S01, UX-01 | S01 | — | T1 | |
| M02 | Referral and triage | REF-01, REF-02 | S02, S03 | F01 | T1 | |
| M03 | Patient management | REF-02, PAT-01, PAT-03 | S03, S04, S10 | — | T1 | |
| M04 | Clinical assessments | ASM-01, ASM-02, ASM-03 | S05, S20 | F02, F03, F06, F07, F30 (+ all forms as library) | T1 | G13 |
| M05 | Diagnosis and condition management | PAT-02, §E | S44 | condition.code | T1 | G13 |
| M06 | Care pathways and treatment plans | PLN-01…04 | S06 | pathway templates | T1 | |
| M07 | Medication management and titration | MED-01…06 | S07, S08 | F13, F14, F15 | T1 | G14 |
| M08 | Investigations and diagnostic reporting | DX-01…05 | S09, S21, S49 | D01, D02, D10 (T1); D03–D14 (T3) | T1 | |
| M09 | Interventional cardiology | PRC-01…03, PRC-05 | S12, S47 | F05, F16, F17, F21 | T2 | G02 |
| M10 | Electrophysiology | PRC-04 | S12, S47 | F18, D03, D12 | T2 | |
| M11 | Structural heart disease | MDT-01 (Heart Team) | S48, S29 | F09, F27 | T2 | |
| M12 | Cardiac device management | DEV-01, DEV-02 | S13 | F19, F20, D14 | T2 | |
| M13 | Cardiac rehabilitation | REH-01 | S14 | F22, F23 | T2 | |
| M14 | Remote patient monitoring | RPM-01 (P2) | S24 | F24 (BRF: full) | T2 | G03 |
| M15 | Preventive cardiology | §3 Hypertension/prevention (P2) | S46 | F04 (BRF: full) | T2 | G09 |
| M16 | Cardio-oncology | CO-01, CO-02 (P0) | S15 | F26 | T1 | G01 |
| M17 | MDT management | MDT-01 | S29 | F27 | T1 | |
| M18 | Scheduling and worklists | SCH-01, PLN-04 | S11, S43 | — | T1 | |
| M19 | Patient portal | §2 persona Patient/whānau | S28 | F24, F29 (patient entry) | T2 | G10 |
| M20 | Shared care and correspondence | DIS-01 | S16, S45 | F25 | T1 | |
| M21 | Registries and quality reporting | RPT-01, §F2 | S17, S22 | registry mappings | T2 | G04, G19 |
| M22 | Clinical and operational analytics | §F2 quality dashboards, S17 | S17, S30 | metric definitions | T2 | |
| M23 | AI clinical assistant | §H, §9 AI, BRF 7 | S25 + embedded panels | — | T1 (simulated) | G12 |
| M24 | Clinical configuration studios | PLN-02, S18 | S18, S31–S39 | — | T2 (form + pathway designer T1) | G11 |
| M25 | Integration management | INT-01, §F, §8 | S23, S40 | — | T2 | |
| M26 | Administration and clinical governance | SEC-01, S19, §9 | S19, S41, S42, S26 | — | T1 | |

## 3. Functional requirements (PRD §4)

| ID | PRD priority | Prototype tier | Screens | Verified by (TEST_SCENARIOS, Gate 7) |
|---|---|---|---|---|
| REF-01 | P0 | T1 | S02 | J1, J9 |
| REF-02 | P0 | T1 | S03 | J8 (ambiguous match never merges) |
| PAT-01 | P0 | T1 | all patient routes | J8 (unsaved switch blocked) |
| PAT-02 | P0 | T1 | S44, S04 | J1, J2 |
| PAT-03 | P0 | T1 | S10 | all journeys |
| ASM-01 | P0 | T1 | S05 | J1 |
| ASM-02 | P0 | T1 | S05, S24 | J1, J7 |
| ASM-03 | P0 | T1 (clinician-entered scores only) | S05, S20 | J2 |
| PLN-01 | P0 | T1 | S06 | J2 |
| PLN-02 | P0 | T1 | S18 | template versioning test |
| PLN-03 | P0 | T1 | S06 | J1, J7 |
| PLN-04 | P0 | T1 | S11 | all |
| MED-01 | P0 | T1 | S07 | J2 |
| MED-02 | P0 | T1 (simulated signature) | S07 | J1 |
| MED-03 | P0 | T1 | S08 | J1 |
| MED-04 | P0 | T1 | S07, S08 | J1 |
| MED-05 | P0 | T1 (mock flags only) | S07, S08 | J2, J8 |
| MED-06 | P0 | T1 | S07 (F15) | J2 |
| MED-07 | P1 | T4 | — | G15 |
| MED-08 | P1 | T4 | — | G15 |
| DX-01 | P0 | T1 | S09 | J1 |
| DX-02 | P0 | T1 | S09, S49 | J1, J8 (amended reopens) |
| DX-03 | P0 | T1 | S09, S04 | J1, J6 |
| DX-04 | P0 | T1 (mock viewer link, no waveforms) | S09 | J1 |
| DX-05 | P1 | T2 | S21 | J2, J6 |
| PRC-01 | P1 | T2 | S12 | J3 |
| PRC-02 | P1 | T2 | S12 | J3 |
| PRC-03 | P1 | T2 | S47 | J3 |
| PRC-04 | P1 | T3 | S47 | sample |
| PRC-05 | P1 | T2 | S12 | J3 |
| DEV-01 | P1 | T2 | S13 | J4 |
| DEV-02 | P1 | T2 | S13 | J4 |
| MDT-01 | P0 | T1 | S29 | J5, J6 |
| CO-01 | P0 | T1 | S15 | J6 |
| CO-02 | P0 | T1 | S15 | J6 |
| REH-01 | P1 | T2 | S14 | J3 |
| DIS-01 | P0 | T1 | S16 | J3 |
| SCH-01 | P0 | T1 | S43 | J4, J5 |
| RPM-01 | P2 | T2 | S24 | J1, J4 |
| RPT-01 | P1 | T2 | S22 | J3, missing-registry-data test |
| SEC-01 | P0 | T1 | S41, S19 | J8 (permission denial) |
| INT-01 | P0 | T1 | S23, S40 | J8 (duplicate import) |
| UX-01 | P0 | T1 | all | Gate 7 accessibility pass |

## 4. Forms catalogue F01–F30 (PRD §B, BRF 3)

BRF requires full implementation of F01–F07, F13–F15, F24–F25, F30; others "usable draft forms with scope labels". Every form inherits the common header (patient, encounter, service, author/role, clinical time, recorded time, source, status, version, signature, correction, reason) and the four distinct non-values: *missing*, *not assessed*, *not applicable*, *declined*.

| Form | Tier | Journey | Notes |
|---|---|---|---|
| F01 Referral/triage | T1 | J1, J9 | AI extraction prefill (simulated) |
| F02 Initial consultation | T1 | J1 | |
| F03 Examination | T1 | J1 | BP position/arm/cuff context |
| F04 Prevention | T1 | J7 | Risk score clinician-entered with model/version; no calculator (G09) |
| F05 Chest pain / ACS | T1 | J3 | Retrospective event documentation only; banner "not emergency triage" (G02) |
| F06 HF assessment | T1 | J1 | NYHA distinct from ACC/AHA stage; phenotype versioned |
| F07 AF assessment | T1 | J2 | CHA2DS2-VASc *or* CHA2DS2-VA by country pack; clinician-entered (G22) |
| F08 Syncope | T3 | — | |
| F09 Valve assessment | T2 | J5 | |
| F10 Cardiomyopathy/inherited | T3 | — | P2; genetics restricted |
| F11 Pulmonary hypertension | T3 | — | P2 |
| F12 Congenital/paediatric | T4 | — | Adult scope first (G16) |
| F13 Medication reconciliation | T1 | J2, J3 | |
| F14 Titration review | T1 | J1 | |
| F15 Anticoagulation review | T1 | J2 | |
| F16 Procedure readiness | T2 | J3 | |
| F17 Cath/PCI report | T2 | J3 | |
| F18 EP/ablation report | T3 | — | |
| F19 Implant record | T2 | J4 | |
| F20 Device interrogation | T2 | J4 | |
| F21 Recovery | T2 | J3 | |
| F22 Rehab intake | T2 | J3 | Psychosocial screen = placeholder pending licence |
| F23 Rehab session/outcome | T2 | J3 | |
| F24 Home monitoring | T1 | J1, J4 | Service-hours notice, no continuous surveillance claim (G03) |
| F25 Discharge/shared care | T1 | J3 | |
| F26 Cardio-oncology | T1 | J6 | Oncology data read-only (G01) |
| F27 Heart Team decision | T1 | J5 | |
| F28 Advanced HF/transplant | T3 | — | P2 |
| F29 PROM | T3 | — | KCCQ/MLHFQ/PHQ-9 etc. as licence-pending placeholders, no item text |
| F30 Clinical follow-up | T1 | J1, J2, J7 | |

## 5. Investigation templates D01–D14 (PRD §C)

| Template | Tier | Notes |
|---|---|---|
| D01 ECG | T1 | Machine vs clinician findings separated; waveform = "view in source system (mock)" link, no drawn waveform |
| D02 TTE/TEE/stress echo | T1 | EF method, GLS sign convention, comparable-method trend |
| D10 Laboratory | T1 | Units, ranges, corrected results, amended reopens review |
| D03 Holter, D04 Exercise/CPET, D05 ABPM, D06 CTCA, D07 CMR, D08 Nuclear, D09 Angio/RHC, D11 Tilt, D12 EP study, D13 Genetic (restricted), D14 Device transmission | T3 (D09, D14: T2 for J3, J4) | Structured fields; draft/final/amend; Heartflow-type partner results shown as external |

Common lifecycle (all D templates): requested → accepted/clarification → booked → performed → preliminary → final → acknowledged → actioned; cancelled, amended, failed delivery as explicit branches.

## 6. Screens S01–S26 (PRD §6, BRF 1) and added screens

S01–S19 as PRD §6; S20–S26 as BRF 1. Added screens S27–S49 cover USR modules not in the PRD. Full inventory with routes is in [INFORMATION_ARCHITECTURE.md §4](INFORMATION_ARCHITECTURE.md).

## 7. AI capabilities (USR §8, PRD §H, BRF 7)

All fixture-driven; no external model calls. Every output: source references with evidence spans, uncertainty statement, accept / edit / reject, audit record.

| Capability | PRD basis | Where embedded | Tier |
|---|---|---|---|
| Patient history summarisation | Chart summarisation | S04 summary panel | T1 |
| Pre-consultation preparation | Chart summarisation | S04, S43 clinic list | T1 |
| Referral information extraction | Referral extraction | S02 drawer | T1 |
| Clinical documentation assistance | Ambient documentation (consent) | S05 | T2 (text-input draft; no audio) |
| Investigation report summarisation | Result extraction | S09, S21 | T1 |
| Longitudinal trend analysis | Chart summarisation (descriptive only) | S04, S08 | T2 (describes trends; no prediction) |
| Medication review preparation | Workflow assistant | S08 | T1 |
| Clinical coding suggestions | Coding assistant | S44, S05 | T1 |
| Registry data preparation | Registry prefill | S22 | T1 |
| Missing information identification | Workflow assistant | S05, S22, S08 | T1 |
| Clinical task prioritisation | Workflow assistant | S11 | T2 (suggested order, owner confirms) |
| Patient communication drafting | Patient education | S16, S28 | T1 |
| Operational analytics | — (not in PRD) | S30 | T2 (narrative over aggregates, no identifiable data) |
| Predictive monitoring, imaging/rhythm AI | PRD: later / partner | S25 info panel | T4 |

## 8. Configuration studios (USR §9)

| Studio | PRD basis | Tier | Notes |
|---|---|---|---|
| Clinical Form Designer | §B, BRF 3 | T1 | Edit schema, conditional logic, preview, version, approve, publish |
| Care Pathway Designer | PLN-02, S18 | T1 | Published versions immutable; instances pinned |
| Clinical Rule Designer | MED-05, §D | T2 | Structure only; thresholds are placeholders requiring governance (G11) |
| Investigation Template Designer | §C | T2 | |
| Medication Monitoring Designer | §D | T2 | Monitoring schedule structure; no doses or intervals pre-filled |
| Terminology Manager | §E | T2 | Demo value sets, edition metadata per country |
| Registry Mapping Designer | §F2 | T2 | Field → source mapping, missing-field rules |
| Worklist Designer | S11 | T2 | Filters, columns, ownership rules |
| Dashboard Designer | S01, S17 | T3 | Choose from governed metric definitions |

## 9. Brief (BRF) delivery items

| BRF item | Coverage |
|---|---|
| 1 Screens S01–S26 | §6 above |
| 2 Enterprise UI, WCAG 2.2 AA, synthetic banner on every screen | DESIGN_SYSTEM.md (Gate 4) |
| 3 Schema-driven forms | §4, DATA_MODEL.md §3 |
| 4 Concurrent plans, reconciled list, mock titration | J1, J2 |
| 5 State transitions, typed store, persistence, reset, failure/duplicate/stale/denied/missing states | DATA_MODEL.md §5, J8 |
| 6 Country selector | INFORMATION_ARCHITECTURE.md §7, G05 |
| 7 AI simulation | §7 |
| 8 Tests and README | Gate 7 |
| "Build now; do not stop at planning" | Overridden by USR gated approach (G06) |

## 10. Implementation status log

| Date | Gate | Implemented and tested (see app/README.md test results) |
|---|---|---|
| 6 Dec 2026 | 4 | Shell, launcher (S27), command search, role, country and site switching; S01 dashboard, S03 patients, S04 summary with pathway lanes (PLN-01 display), S10 timeline (PAT-03), S11 worklists (PLN-04), S19 audit (SEC-01 audit), S26 country packs; PAT-01 banner and unsaved-change guard; forms engine core with F03 (ASM-02 subset); AI summary panel (simulated); store permissions enforced and audited; persistence and reset; failed-save simulation. Status: **Implemented + Tested** for these items only. All other rows remain Planned. |
| 6 Dec 2026 | 5a/5b | S02 referral inbox with evidence-linked extraction review and triage (REF-01..03 demo); S44 problems; S06 care plans with versioned templates, concurrent plans and task dedup (PLN-01..03); S07 medications and F13 reconciliation; S08 titration (F14) with acknowledged data-quality checks, sign, supersede, monitoring task, GP letter, NP scope; S09 investigations with D01/D02/D10 results, preliminary/final/amended/duplicate handling; S49 results inbox; correspondence lifecycle. Store-level journey tests J1 and J2 pass (33 tests in total). Status: **Implemented + Tested (store level)**; screen-level UI tests for these screens are pending Gate 7. Gate 5c items remain Planned. |
| 6 Dec 2026 | 5c | Forms F04, F05, F09, F16, F17, F19–F27 (F18 draft) with amendment and comparison; S12 procedures with readiness, recovery and F25 discharge gating; S13 devices and D14 transmission review; S14 rehab; S29 Heart Team decision; S15 cardio-oncology surveillance and joint decision; S46 prevention; S24 monitoring review; S43 schedule (read-only). Store-level journey tests J3–J7 pass (45 tests in total). Status: **Implemented + Tested (store level)**; screen-level UI tests pending Gate 7. Registry staging (J3 step 8) and AI evidence-pack preparation (J5 step 3) are Gate 6. |
