# Design system · Pathway Lanes

**Status:** Gate 4 draft, 6 Dec 2026. Based on Direction B (approved by Kashif on 6 Dec 2026), plus the refinements listed in DESIGN_DIRECTIONS.md. Original visual identity, with no MAHA or vendor branding. Target: WCAG 2.2 AA.

## 1. Principles
1. **Data first, decoration never.** Every value shows its unit, date and source. No decorative KPIs, gradients or hero headers.
2. **One patient, many pathways.** Condition lanes are the primary way to orient. Shared items show every linked condition.
3. **State is explicit.** Unknown, stale, pending, amended, draft and signed each have a text label as well as colour.
4. **Calm by default, loud when it matters.** Neutral surfaces. Amber means needs attention, red means allergy, critical or overdue, purple means AI.
5. **Human authority is visible.** Sign, approve and accept actions name the role and credential. AI never presents itself as the source.
6. **Few clicks.** Routine items can be acted on in place (row actions, drawers). Complex work opens a full page.

## 2. Tokens (CSS custom properties)

### Colour
| Token | Value | Use | Contrast on white |
|---|---|---|---|
| `--bg` | #F4F6F5 | App background | — |
| `--surface` | #FFFFFF | Panels | — |
| `--surface-sunken` | #F9FAF9 | Inputs, table header | — |
| `--border` | #DFE3E1 | Panel borders | — |
| `--border-strong` | #C9CFCC | Inputs | — |
| `--text` | #1C2421 | Body | 15.6:1 |
| `--text-muted` | #4F5A56 | Labels, meta | 7.0:1 |
| `--accent` | #0F6E66 | Primary action, focus, HF lane | 6.0:1 |
| `--accent-weak` | #E3F1EF | Selected nav, HF lane fill | — |
| `--lane-2` | #2F5FA7 / weak #EEF2F9 | Second lane (e.g. AF) | 6.3:1 |
| `--lane-3…6` | #7A4D9A, #8A5A12, #2E7D4F, #9B3B5A | More lanes; each paired with a label, never colour only | ≥4.5:1 |
| `--warn` | text #6B3F00, bg #FDF3E2, border #E8C48A | Unknown, stale, pending, needs review | 8.9:1 |
| `--danger` | text #8F1D14, bg #FDECEA, border #F3B8B2 | Allergy, critical, overdue | 8.6:1 |
| `--ai` | text #3B3175, bg #F5F3FB, border #CFC8EA | AI suggestions | 10.4:1 |
| `--synthetic` | #5C3D00 (white text) | Synthetic prototype banner | 10.9:1 |

A dark theme is out of scope for the prototype.

### Type
Inter (400/500/600/700), with system-ui as fallback. Monospace (JetBrains Mono) for identifiers and codes.
| Token | Size / line height | Use |
|---|---|---|
| `--fs-xs` | 11/16 | Table headers (uppercase, +4% tracking), meta |
| `--fs-sm` | 12/18 | Secondary text, chips |
| `--fs-md` | 13/20 | Body, tables (default density) |
| `--fs-lg` | 14/20 | Panel titles (600) |
| `--fs-xl` | 18/24 | Patient name, page title (700) |
Compact density: tables use 12.5 px with 4 px cell padding. Headings never exceed 18 px inside the app.

### Spacing, radius, elevation
Spacing scale: 2, 4, 6, 8, 12, 16, 20, 24, 32. Panel padding is 12×16, page gutter 16–20. Radius: 4 for chips and inputs, 6 for buttons, 8 for panels. Elevation: only drawers and modals cast a shadow (0 8px 24px rgba(16,24,22,.16)). Panels use a border, not a shadow.

### Breakpoints
≥1440 is the full layout. 1280 narrows the AI panel. 1024 (tablet landscape) collapses the nav rail to icons and turns the AI panel into a drawer. 768 (tablet portrait) gives a single column: lanes scroll horizontally and the patient banner wraps to two lines. Touch targets are at least 44 px on tablet.

## 3. Layout
Shell: synthetic banner, then top bar (launcher, Ctrl K command/search, country, site, tasks, AI review, demo role), then nav rail (188 px, collapsible to 64 px), then, on patient routes, a sticky patient banner, then main area and an optional right panel (300–340 px) for AI or a drawer.

## 4. Components
| Component | Key rules |
|---|---|
| **SyntheticBanner** | Always rendered. Cannot be dismissed. Text: "SYNTHETIC PROTOTYPE · NOT FOR CLINICAL USE". |
| **TopBar / CommandBar** | Ctrl K and / open it. Searches patients (name, DEMO id, national identifier label), screens and actions. Out-of-scope patients show as restricted, with a break-glass option. |
| **AppLauncher** | Grid of workspaces filtered by role, plus recent patients and pinned worklists. |
| **NavRail** | Groups: My work, Patients, Services, Quality, Configure. `aria-current` on the active item. Routes the role cannot use are hidden. |
| **PatientBanner** | Name, age/sex/DOB, DEMO id and country identifier, allergy status (three states: allergy, NKA verified with date, not recorded), encounter, plan chips, source freshness. Sticky. Confirms before switching patient with unsaved changes. |
| **PathwayLanes** | One lane per active plan (label, version and colour), shared-task lane, monitoring lane. Range: 6 m, 18 m or all. Event markers are buttons that open a drawer. Due or overdue items use a dashed amber outline. Grouped by specialty when there are more than five lanes. Keyboard: arrow keys move between markers. A table alternative is available. |
| **ValueCell** | Value, unit, date and source. Variants: normal, unknown, stale (with age), amended (with chain link), preliminary. |
| **DataTable** | TanStack-based. Sort, filter, column chooser, compact toggle, sticky header, row actions, keyboard row focus, empty state with reason. |
| **TrendChart** | Units on the axis, dates, gaps drawn as hatched "Unknown" bands, method changes marked, "Show as table" toggle, text summary for screen readers. No waveforms. |
| **StatusChip** | Text plus colour, plus an icon for warn and danger. States: draft, in review, signed, active, superseded, held, stopped, preliminary, final, amended, overdue, stale. |
| **Drawer** | Right side, 480–640 px, focus trapped, Esc closes, unsaved guard. |
| **Modal** | Confirmations only: sign, activate, override, unsaved changes. |
| **SignPanel** | Shows signer, role and credential scope. Checks must be acknowledged. States what will happen on sign (supersede, tasks, letters). Disabled with a stated reason when the role is not permitted, and the store enforces the same rule. |
| **ChecksPanel** | Missing, stale and safety flags (mock), each with an acknowledge control and override reason. |
| **FormRenderer** | Metadata engine (DATA_MODEL §3). Section navigation, conditional fields, R/C/O markers, non-value picker (missing, not assessed, not applicable, declined), units, inline validation, autosave of drafts, compare with the previous response, version badge. |
| **CodedConceptPicker** | Searches the demo value set and shows system, code, display and edition, with a "DEMO concept" badge. |
| **AIPanel / AISuggestion** | Purple frame with a "Simulated AI · Draft" label, numbered citations that open the source, an uncertainty block, Accept, Edit and Reject (reject asks for a reason), and an audit note. |
| **TaskRow** | Owner, due date, linked conditions (chips), and actions: assign, acknowledge, defer (with reason), complete, escalate. |
| **Timeline** | Filterable by category. Items expand to show the source record and amendment chain. |
| **EmptyState / Loading / Error / Denied / Conflict / Stale** | Each one says what happened, why, and what to do next. Skeletons for loading. A failed save keeps the draft and offers retry. |
| **Toast** | Confirms an action and offers Undo where the action can be reversed. |

## 5. Accessibility
Visible 2 px accent focus ring with offset. Every input has a label. Charts are `role="img"` with a summary and a table alternative. Status never relies on colour alone. Users can move through the shell by landmarks. Respects `prefers-reduced-motion`. Tested with axe and keyboard-only passes at Gate 7.

## 6. Content style
Plain clinical English, sentence case, DD MMM YYYY dates, 24-hour time with site time zone, UCUM units with a space ("4.6 mmol/L"). "Unknown" is used rather than a dash when data is expected but absent. No exclamation marks.
