# Gate 3 · UI/UX design directions

**6 Dec 2026 · Kashif approved Direction B · Pathway Lanes.** Visual canvas: https://claude.ai/artifact/XoHTfPJXQp3HnDLPczS7Aw (private to Kashif). Each direction shows the same two representative screens with the same synthetic data (DEMO-001 Alex Morgan, HF + AF): **Patient overview (S04)** and **Titration workspace (S08)**, so they can be compared like for like.

Common to all three (non-negotiable from PRD/BRF): persistent synthetic banner; sticky patient banner with name, DEMO id, country identifier, DOB, allergy; dates as DD MMM YYYY; units on every value; date + source on every value; "Unknown" shown explicitly for missing results; amber/red only for real states, never colour alone; AI output marked simulated, cited, with accept/edit/reject; demo role labelled; signature simulated and role-checked.

| | A · Clinical Ledger | B · Pathway Lanes (recommended) | C · Focus Copilot |
|---|---|---|---|
| Idea | Dense, table-first enterprise EHR grammar | Condition/pathway swimlanes over dense, dated data | AI-prepared narrative first, detail on demand |
| Look | IBM Plex Sans 12.5 px, navy rail, blue accent, gridded tables | Inter 13 px, calm neutrals, teal accent, per-plan lane colours | Manrope 15 px, generous whitespace, indigo accent, rounded |
| Density | Highest | High | Low–medium |
| Shows concurrent pathways | As table rows | As visible lanes with shared tasks | As a short list |
| AI placement | Collapsed button | Contextual right panel, cited | Centre of the screen |
| Tablet | Busy; needs reflow | Lanes scroll horizontally; columns stack | Best |
| Clinical safety | Strong (familiar, raw data visible) | Strong (raw data stays primary; AI secondary) | Weaker: narrative-first invites over-trust (H11) |
| Differentiation for investors | Low (looks like incumbents) | High (makes "one patient, many pathways" tangible) | High visually, but the value rests on AI the prototype only simulates |
| Build effort | Lowest | Medium (custom lanes, charts) | Medium |

## Recommendation: B · Pathway Lanes

It is the only direction that makes the product's core differentiator (D1: one longitudinal record with concurrent pathways and deduplicated shared tasks) visible at first glance, while keeping the clinical density and provenance that A gets right. AI stays contextual and evidence-cited rather than the centrepiece, which matches PRD §H ("AI is assistive") and the safety register.

Proposed refinements if B is chosen:
1. Borrow A's compact table mode as a user density toggle (comfortable / compact).
2. Borrow C's command bar (Ctrl K) for search and navigation, and C's guided "checks" panel for signing flows.
3. Lane overflow: group lanes by specialty when a patient has more than five active plans; lanes collapse to a single summary row on tablet portrait.
4. Every chart gets a "Show as table" toggle (G25).

On approval, DESIGN_SYSTEM.md (tokens, components, states) is written at the start of Gate 4.
