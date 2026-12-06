import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import * as seed from '../data/seed';
import * as seed5 from '../data/seed5';
import * as seed5c from '../data/seed5c';
import { specialtyActions, type SpecialtyActions } from './specialty';
import { clinicalActions, type ClinicalActions } from './clinical';
import { FORMS } from '../forms/definitions';
import { pruneHidden, validate, type Answers } from '../forms/engine';
import { can, denialReason, type Action } from '../domain/permissions';
import type {
  DeviceRecord,
  FeedReview,
  MdtCase,
  ProcedureCase,
  RehabEpisode,
  SurveillanceItem,
  Transmission,
  Communication,
  DiagnosticOrder,
  DiagnosticReport,
  MedicationChange,
  PlanTemplateVersion,
  ReconciliationItem,
  AuditEvent,
  CarePlan,
  Condition,
  CountryCode,
  MedicationRequest,
  MonitoringFeed,
  Observation,
  Patient,
  Referral,
  Site,
  Task,
  TaskStatus,
  TimelineEvent,
  User,
} from '../domain/types';

export interface DataState {
  seedVersion: number;
  sites: Site[];
  users: User[];
  patients: Patient[];
  conditions: Condition[];
  plans: CarePlan[];
  observations: Observation[];
  medications: MedicationRequest[];
  tasks: Task[];
  timeline: TimelineEvent[];
  referrals: Referral[];
  feeds: MonitoringFeed[];
  audit: AuditEvent[];
  aiDecisions: Record<string, AIDecision>;
  formResponses: FormResponse[];
  planTemplates: PlanTemplateVersion[];
  medicationChanges: MedicationChange[];
  reconciliation: ReconciliationItem[];
  orders: DiagnosticOrder[];
  reports: DiagnosticReport[];
  communications: Communication[];
  devices: DeviceRecord[];
  transmissions: Transmission[];
  procedures: ProcedureCase[];
  rehab: RehabEpisode[];
  mdtCases: MdtCase[];
  surveillance: SurveillanceItem[];
  feedReviews: FeedReview[];
}

export interface FormResponse {
  id: string;
  patientId: string;
  formId: string;
  formVersion: string; // pinned version
  answers: Answers;
  status: 'draft' | 'signed' | 'amended';
  authorId: string;
  updatedAt: string;
  signature?: { userId: string; at: string; simulated: true };
  amends?: string;
  amendReason?: string;
}

export interface AIDecision {
  status: 'accepted' | 'edited-accepted' | 'rejected';
  by: string;
  at: string;
  editedText?: string;
  reason?: string;
}

export interface SessionState {
  userId: string;
  country: CountryCode;
  siteId: string;
  density: 'comfortable' | 'compact';
  recentPatientIds: string[];
  /** demo control: next save fails (J8 failed-save test) */
  failNextSave: boolean;
}

export type Result = { ok: true } | { ok: false; reason: string };

export interface Actions {
  switchUser: (userId: string) => void;
  setCountry: (c: CountryCode) => void;
  setSite: (siteId: string) => void;
  setDensity: (d: SessionState['density']) => void;
  openPatient: (patientId: string) => void;
  setFailNextSave: (v: boolean) => void;
  resetDemo: () => void;
  /** permission + audit wrapper used by every clinical action */
  guard: (action: Action, ctx: { patientId?: string; objectRef?: string }) => Result;
  updateTask: (taskId: string, next: TaskStatus, reason?: string) => Result;
  saveForm: (input: { responseId?: string; patientId: string; formId: string; answers: Answers; sign: boolean; amendsId?: string; amendReason?: string }) => Result & { id?: string; errors?: { fieldId: string; message: string }[] };
  decideAI: (fixtureId: string, patientId: string, d: Omit<AIDecision, 'by' | 'at'>) => Result;
  recordAudit: (e: Omit<AuditEvent, 'id' | 'at' | 'actorId' | 'role' | 'correlationId' | 'outcome'> & { outcome?: AuditEvent['outcome'] }) => void;
}

export type Store = DataState & SessionState & Actions & ClinicalActions & SpecialtyActions;

function freshData(): DataState {
  // structuredClone so seed arrays are never mutated
  return structuredClone({
    seedVersion: seed.SEED_VERSION,
    sites: seed.sites,
    users: seed.users,
    patients: seed.patients,
    conditions: seed.conditions,
    plans: seed.plans,
    observations: seed.observations,
    medications: seed.medications,
    tasks: seed.tasks,
    timeline: seed.timeline,
    referrals: seed.referrals,
    feeds: seed.feeds,
    audit: [],
    aiDecisions: {},
    formResponses: [],
    planTemplates: seed5.planTemplates,
    medicationChanges: seed5.medicationChanges,
    reconciliation: seed5.reconciliation,
    orders: [...seed5.orders, ...seed5c.orders5c],
    reports: [...seed5.reports, ...seed5c.reports5c],
    devices: seed5c.devices,
    transmissions: seed5c.transmissions,
    procedures: seed5c.procedures,
    rehab: seed5c.rehab,
    mdtCases: seed5c.mdtCases,
    surveillance: seed5c.surveillance,
    feedReviews: seed5c.feedReviews,
    communications: seed5.communications,
  });
}

const freshSession: SessionState = {
  userId: 'u-walker',
  country: 'NZ',
  siteId: 'nz-teawa',
  density: 'comfortable',
  recentPatientIds: ['p1'],
  failNextSave: false,
};

export { newId } from './ids';
import { newId } from './ids';

const TASK_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  open: ['assigned', 'acknowledged', 'deferred', 'escalated', 'completed'],
  assigned: ['acknowledged', 'deferred', 'escalated', 'completed'],
  acknowledged: ['completed', 'deferred', 'escalated'],
  deferred: ['assigned', 'acknowledged', 'completed'],
  escalated: ['acknowledged', 'completed'],
  completed: [],
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...freshData(),
      ...freshSession,
      ...clinicalActions(set, get),
      ...specialtyActions(set, get),

      switchUser: (userId) => {
        const prev = get().userId;
        set({ userId });
        get().recordAudit({ action: 'session.switch-demo-role', oldValue: prev, newValue: userId });
      },
      setCountry: (country) => {
        const prev = get().country;
        const site = get().sites.find((s) => s.country === country);
        set({ country, siteId: site?.id ?? get().siteId });
        get().recordAudit({ action: 'session.switch-country', oldValue: prev, newValue: country });
      },
      setSite: (siteId) => set({ siteId }),
      setDensity: (density) => set({ density }),
      setFailNextSave: (failNextSave) => set({ failNextSave }),
      openPatient: (patientId) => {
        set((s) => ({ recentPatientIds: [patientId, ...s.recentPatientIds.filter((p) => p !== patientId)].slice(0, 6) }));
        get().recordAudit({ action: 'record.open', patientId });
      },
      resetDemo: () => {
        set({ ...freshData(), ...freshSession });
      },

      recordAudit: (e) => {
        const s = get();
        const user = s.users.find((u) => u.id === s.userId)!;
        const event: AuditEvent = {
          id: newId('aud'),
          at: new Date().toISOString(),
          actorId: user.id,
          role: user.role,
          correlationId: newId('corr'),
          outcome: e.outcome ?? 'success',
          ...e,
        };
        set((st) => ({ audit: [event, ...st.audit] }));
      },

      guard: (action, ctx) => {
        const s = get();
        const user = s.users.find((u) => u.id === s.userId)!;
        if (!can(user.role, action)) {
          const reason = denialReason(user.role, action)!;
          s.recordAudit({ action, patientId: ctx.patientId, objectRef: ctx.objectRef, outcome: 'denied', reason });
          return { ok: false, reason };
        }
        return { ok: true };
      },

      saveForm: ({ responseId, patientId, formId, answers, sign, amendsId, amendReason }) => {
        const s = get();
        const form = FORMS.find((f) => f.formId === formId);
        if (!form) return { ok: false, reason: 'Form not found' };
        if (sign && form.lifecycle !== 'published') return { ok: false, reason: `${form.formId} is a ${form.lifecycle} template (${form.tier}); it can be drafted but not signed in this prototype` };
        const amended = amendsId ? s.formResponses.find((r) => r.id === amendsId) : undefined;
        if (amendsId && (!amended || amended.status !== 'signed')) return { ok: false, reason: 'Only a signed record can be amended' };
        if (amendsId && sign && !amendReason?.trim()) return { ok: false, reason: 'An amendment needs a reason' };
        if (sign) {
          const g = s.guard('assessment.sign', { patientId, objectRef: formId });
          if (!g.ok) return g;
        }
        const clean = pruneHidden(form, answers);
        if (sign) {
          const errors = validate(form, clean);
          if (errors.length) return { ok: false, reason: `${errors.length} item(s) need attention before signing`, errors };
        }
        if (s.failNextSave) {
          set({ failNextSave: false });
          s.recordAudit({ action: 'form.save-failed', patientId, objectRef: formId, reason: 'simulated failure' });
          return { ok: false, reason: 'Save failed (simulated). Your draft is still on screen; try again.' };
        }
        const now = new Date().toISOString();
        const existing = responseId ? s.formResponses.find((r) => r.id === responseId) : undefined;
        if (existing?.status === 'signed') return { ok: false, reason: 'Signed records cannot be edited in place. Use Amend, which keeps the original.' };
        const id = existing?.id ?? newId('fr');
        const resp: FormResponse = {
          id, patientId, formId, formVersion: form.version, answers: clean, status: sign ? 'signed' : 'draft', authorId: s.userId, updatedAt: now,
          signature: sign ? { userId: s.userId, at: now, simulated: true } : undefined,
          amends: amendsId ?? existing?.amends, amendReason: amendReason ?? existing?.amendReason,
        };
        const ctx = [clean['bp.position']?.value, clean['bp.arm']?.value ? `${clean['bp.arm']?.value} arm` : undefined].filter(Boolean).join(', ');
        const newObs: Observation[] = sign
          ? form.sections.flatMap((sec) => sec.fields)
              .filter((f) => f.id.startsWith('obs.') && clean[f.id] && (clean[f.id].value !== undefined || clean[f.id].nonValue))
              .map((f) => ({
                id: newId('o'), patientId, code: f.id, label: f.label,
                value: clean[f.id].nonValue ? null : Number(clean[f.id].value), nonValue: clean[f.id].nonValue,
                unit: f.unit === 'mmHg' ? 'mm[Hg]' : f.unit ?? '', clinicalTime: now, recordedTime: now,
                source: { system: 'manual' as const, sourceId: id }, status: 'final' as const,
                context: (f.id === 'obs.sbp' || f.id === 'obs.dbp') && ctx ? ctx : undefined,
              }))
          : [];
        set((st) => ({
          formResponses: (existing ? st.formResponses.map((r) => (r.id === id ? resp : r)) : [resp, ...st.formResponses])
            .map((r) => (sign && resp.amends && r.id === resp.amends ? { ...r, status: 'amended' as const } : r)),
          observations: [...st.observations, ...newObs],
          timeline: sign
            ? [{ id: newId('ev'), patientId, at: now, category: 'assessment' as const, title: `${form.formId} ${form.title} v${form.version} ${resp.amends ? 'amended' : 'signed'}`, planIds: [], actor: st.userId, source: { system: 'manual' as const, sourceId: id }, status: 'Signed' }, ...st.timeline]
            : st.timeline,
        }));
        s.recordAudit({ action: sign ? (resp.amends ? 'form.amend' : 'form.sign') : 'form.save-draft', patientId, objectRef: `${formId}@${form.version}:${id}`, oldValue: resp.amends, reason: sign ? resp.amendReason : undefined });
        return { ok: true, id };
      },

      decideAI: (fixtureId, patientId, d) => {
        const s = get();
        const user = s.users.find((u) => u.id === s.userId)!;
        if (!can(user.role, 'record.view') || user.role === 'admin') {
          const reason = 'Only clinical roles can review AI clinical suggestions.';
          s.recordAudit({ action: 'ai.review', patientId, objectRef: fixtureId, outcome: 'denied', reason });
          return { ok: false, reason };
        }
        if (d.status === 'rejected' && !d.reason?.trim()) return { ok: false, reason: 'A reason is required to reject' };
        const decision: AIDecision = { ...d, by: user.id, at: new Date().toISOString() };
        set((st) => ({ aiDecisions: { ...st.aiDecisions, [fixtureId]: decision } }));
        s.recordAudit({ action: `ai.${d.status}`, patientId, objectRef: fixtureId, newValue: d.editedText, reason: d.reason });
        return { ok: true };
      },

      updateTask: (taskId, next, reason) => {
        const s = get();
        const t = s.tasks.find((x) => x.id === taskId);
        if (!t) return { ok: false, reason: 'Task not found' };
        const g = s.guard('task.update', { patientId: t.patientId, objectRef: taskId });
        if (!g.ok) return g;
        if (!TASK_TRANSITIONS[t.status].includes(next)) return { ok: false, reason: `Cannot move a ${t.status} task to ${next}` };
        if ((next === 'deferred' || next === 'escalated') && !reason?.trim()) return { ok: false, reason: 'A reason is required' };
        if (s.failNextSave) {
          set({ failNextSave: false });
          return { ok: false, reason: 'Save failed (simulated). Your change has been kept; try again.' };
        }
        const now = new Date().toISOString();
        set((st) => ({
          tasks: st.tasks.map((x) => (x.id === taskId ? { ...x, status: next, history: [...x.history, { at: now, by: st.userId, action: next, reason }] } : x)),
          timeline: [
            { id: newId('ev'), patientId: t.patientId, at: now, category: 'task', title: `Task ${next}: ${t.title}`, planIds: t.planIds, actor: st.userId, source: { system: 'manual' }, status: next, detail: reason },
            ...st.timeline,
          ],
        }));
        s.recordAudit({ action: `task.${next}`, patientId: t.patientId, objectRef: taskId, oldValue: t.status, newValue: next, reason });
        return { ok: true };
      },
    }),
    {
      name: 'cardioveya-demo',
      version: seed.SEED_VERSION,
      storage: createJSONStorage(() => localStorage),
      // A new seed version discards old demo state rather than mixing shapes.
      migrate: () => ({ ...freshData(), ...freshSession }) as unknown as Store,
    },
  ),
);

// Selectors
export const useCurrentUser = () => useStore((s) => s.users.find((u) => u.id === s.userId)!);
export const useCurrentSite = () => useStore((s) => s.sites.find((x) => x.id === s.siteId)!);
