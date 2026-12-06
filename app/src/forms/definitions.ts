import { SPECIALTY_FORMS } from './specialty';
import type { FormVersion } from './engine';

// Original proposed templates informed by PRD §B; not reproduced official forms. Clinical sign-off required.
// Ranges are data-entry plausibility limits only, never clinical thresholds.

export const F03_EXAMINATION_V1: FormVersion = {
  formId: 'F03',
  title: 'Examination',
  version: '1.0',
  lifecycle: 'published',
  tier: 'T1',
  changeNote: 'Initial published version (demo).',
  sections: [
    {
      id: 'bp',
      title: 'Blood pressure and pulse',
      fields: [
        { id: 'obs.sbp', label: 'Systolic BP', type: 'quantity', unit: 'mmHg', range: { min: 40, max: 300 }, requiredness: 'R', allowNonValues: ['not-assessed', 'declined'], fhirPath: 'Observation(8480-6)' },
        { id: 'obs.dbp', label: 'Diastolic BP', type: 'quantity', unit: 'mmHg', range: { min: 20, max: 200 }, requiredness: 'C', requiredWhen: { field: 'obs.sbp', op: 'hasValue' }, allowNonValues: ['not-assessed'], fhirPath: 'Observation(8462-4)' },
        { id: 'bp.position', label: 'Position', type: 'choice', requiredness: 'C', requiredWhen: { field: 'obs.sbp', op: 'hasValue' }, options: [{ value: 'seated', label: 'Seated' }, { value: 'standing', label: 'Standing' }, { value: 'supine', label: 'Supine' }] },
        { id: 'bp.arm', label: 'Arm', type: 'choice', requiredness: 'O', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
        { id: 'obs.hr', label: 'Heart rate', type: 'quantity', unit: '/min', range: { min: 10, max: 300 }, requiredness: 'R', allowNonValues: ['not-assessed'], fhirPath: 'Observation(8867-4)' },
        { id: 'hr.rhythm', label: 'Rhythm on palpation', type: 'choice', requiredness: 'O', options: [{ value: 'regular', label: 'Regular' }, { value: 'irregular', label: 'Irregular' }] },
        { id: 'hr.ecg-advised', label: 'ECG requested to confirm rhythm?', type: 'boolean', requiredness: 'C', requiredWhen: { field: 'hr.rhythm', op: 'eq', value: 'irregular' }, visibleWhen: { field: 'hr.rhythm', op: 'eq', value: 'irregular' }, help: 'Shown only when the rhythm is irregular. Clinician decision; nothing is ordered automatically.' },
      ],
    },
    {
      id: 'other',
      title: 'Other observations',
      fields: [
        { id: 'obs.spo2', label: 'Oxygen saturation', type: 'quantity', unit: '%', range: { min: 50, max: 100 }, requiredness: 'O', allowNonValues: ['not-assessed'] },
        { id: 'obs.rr', label: 'Respiratory rate', type: 'quantity', unit: '/min', range: { min: 4, max: 80 }, requiredness: 'O' },
        { id: 'obs.weight', label: 'Weight', type: 'quantity', unit: 'kg', range: { min: 1, max: 400 }, requiredness: 'O', allowNonValues: ['not-assessed', 'declined'], fhirPath: 'Observation(29463-7)' },
        { id: 'exam.oedema', label: 'Peripheral oedema', type: 'choice', requiredness: 'O', options: [{ value: 'none', label: 'None' }, { value: 'present', label: 'Present' }] },
        { id: 'exam.oedema-extent', label: 'Oedema extent (describe)', type: 'text', requiredness: 'C', requiredWhen: { field: 'exam.oedema', op: 'eq', value: 'present' }, visibleWhen: { field: 'exam.oedema', op: 'eq', value: 'present' } },
        {
          id: 'exam.finding', label: 'Notable finding (coded)', type: 'coded', requiredness: 'O',
          options: [
            { value: 'jvp', label: 'Raised jugular venous pressure', code: 'DEMO-JVP', demo: true },
            { value: 'murmur', label: 'Heart murmur', code: 'DEMO-MUR', demo: true },
            { value: 'crackles', label: 'Lung crackles', code: 'DEMO-CRK', demo: true },
          ],
          help: 'Demonstration concepts; verify against the current SNOMED CT national edition.',
        },
        { id: 'exam.summary', label: 'Examination summary', type: 'longtext', requiredness: 'O' },
      ],
    },
  ],
};

export const FORMS: FormVersion[] = [F03_EXAMINATION_V1, ...SPECIALTY_FORMS].sort((a, b) => a.formId.localeCompare(b.formId));
