// Fixture-driven AI simulation (PRD §H, BRF 7). No model calls. Every output cites signed sources.
export interface AISource { ref: string; label: string; objectId: string }
export interface AIFixture {
  id: string;
  capability: 'summary' | 'referral-extraction' | 'medication-review' | 'coding' | 'registry-prefill' | 'missing-info' | 'patient-message' | 'report-summary';
  patientId: string;
  title: string;
  paragraphs: { text: string; refs: string[] }[];
  uncertainty: string[];
  sources: AISource[];
}

export const AI_FIXTURES: AIFixture[] = [
  {
    id: 'ai-p1-preconsult',
    capability: 'summary',
    patientId: 'p1',
    title: 'Pre-consultation summary',
    paragraphs: [
      { text: 'Heart failure with reduced ejection fraction; LVEF 32% on transthoracic echo (biplane).', refs: ['1'] },
      { text: 'Atrial fibrillation first documented on ECG and confirmed by a clinician; AF plan v2.1 active alongside the HF plan.', refs: ['2', '3'] },
      { text: 'Bisoprolol was changed 18 days ago and a further change has been proposed by the HF nurse, awaiting prescriber signature.', refs: ['4', '5'] },
      { text: 'Heart rate 88 → 76 /min and systolic BP 118 → 108 mmHg over the last 7 weeks; weight steady at 81.6–82 kg.', refs: ['6'] },
    ],
    uncertainty: ['eGFR ordered 8 days ago: no result yet (shown as unknown).', 'No NT-proBNP result in the record.', 'Home readings: none received for 3 days.'],
    sources: [
      { ref: '1', label: 'TTE report (final)', objectId: 'e2' },
      { ref: '2', label: 'ECG report (clinician-confirmed)', objectId: 'e4' },
      { ref: '3', label: 'AF plan activation', objectId: 'e6' },
      { ref: '4', label: 'Medication change (signed)', objectId: 'e7' },
      { ref: '5', label: 'Titration proposal F14', objectId: 'e11' },
      { ref: '6', label: 'Observations: clinic and home device', objectId: 'obs' },
    ],
  },
];

/* Referral extraction fixtures: the source letter and draft fields with evidence spans (character offsets). */
export interface ExtractedField { field: 'reason' | 'urgencyRequested' | 'symptoms' | 'priorResults' | 'accessNeeds'; label: string; value: string; quote: string; confidence: 'clear' | 'uncertain' }
export interface ReferralExtraction { referralId: string; fixtureId: string; letter: string; fields: ExtractedField[] }

export const REFERRAL_EXTRACTIONS: ReferralExtraction[] = [
  {
    referralId: 'r1',
    fixtureId: 'ai-r1-extract',
    letter:
      'Dear Cardiology team, Thank you for seeing Mrs Jamie Patel (synthetic). She has atrial fibrillation and chronic kidney disease. ' +
      'Her most recent eGFR was 42. She reports palpitations on exertion for the last month. I would value review of her anticoagulation in light of her renal function. ' +
      'She prefers a Gujarati interpreter for appointments. Please see her soon if possible. Kind regards, Dr K Lim (synthetic GP).',
    fields: [
      { field: 'reason', label: 'Reason for referral', value: 'Anticoagulation review in AF with CKD', quote: 'review of her anticoagulation in light of her renal function', confidence: 'clear' },
      { field: 'symptoms', label: 'Symptoms', value: 'Palpitations on exertion, 1 month', quote: 'palpitations on exertion for the last month', confidence: 'clear' },
      { field: 'priorResults', label: 'Prior results mentioned', value: 'eGFR 42 (date not stated)', quote: 'Her most recent eGFR was 42', confidence: 'uncertain' },
      { field: 'accessNeeds', label: 'Access needs', value: 'Gujarati interpreter', quote: 'prefers a Gujarati interpreter', confidence: 'clear' },
      { field: 'urgencyRequested', label: 'Urgency requested by referrer', value: 'soon', quote: 'Please see her soon if possible', confidence: 'clear' },
    ],
  },
  {
    referralId: 'r3',
    fixtureId: 'ai-r3-extract',
    letter:
      'Hello, I am referring Mr Morgan Hale (synthetic), 52, for prevention advice. Home BP readings average in the 140s systolic over four weeks. ' +
      'LDL cholesterol 4.1 mmol/L. Non-smoker. Father had a heart attack at 58. Routine appointment is fine. Dr K Lim (synthetic GP).',
    fields: [
      { field: 'reason', label: 'Reason for referral', value: 'Prevention advice: raised home BP and LDL', quote: 'referring Mr Morgan Hale (synthetic), 52, for prevention advice', confidence: 'clear' },
      { field: 'priorResults', label: 'Prior results mentioned', value: 'Home systolic BP 140s (4 weeks); LDL 4.1 mmol/L', quote: 'Home BP readings average in the 140s systolic over four weeks', confidence: 'clear' },
      { field: 'symptoms', label: 'Symptoms', value: 'None stated', quote: '', confidence: 'uncertain' },
      { field: 'urgencyRequested', label: 'Urgency requested by referrer', value: 'routine', quote: 'Routine appointment is fine', confidence: 'clear' },
    ],
  },
];
