import type { CountryCode } from './types';

// Candidate requirements; verify contracts and adoption (PRD §F1). No real national connectivity.
export interface CountryPack {
  code: CountryCode;
  name: string;
  locale: string;
  primaryIdentifier: { namespace: string; label: string };
  providerIdentifiers: string;
  snomedEdition: string;
  medicinesDictionary: string;
  classification: string;
  fhirProfiles: string;
  registries: { name: string; depth: 'deep demo' | 'illustrative'; note: string }[];
  afRiskTools: string[];
  preventionRiskTools: string[];
  verified: false;
}

export const COUNTRY_PACKS: Record<CountryCode, CountryPack> = {
  NZ: {
    code: 'NZ',
    name: 'New Zealand',
    locale: 'en-NZ',
    primaryIdentifier: { namespace: 'NHI', label: 'NHI' },
    providerIdentifiers: 'HPI-CPN / HPI facility',
    snomedEdition: 'SNOMED CT NZ edition (metadata only)',
    medicinesDictionary: 'NZMT / NZULM (metadata only)',
    classification: 'ICD-10-AM / ACHI',
    fhirProfiles: 'NZ Base / NZCDI',
    registries: [{ name: 'ANZACS-QI', depth: 'deep demo', note: 'Field list illustrative; official dictionary not obtained' }],
    afRiskTools: ['CHA₂DS₂-VASc (version per approved guideline)', 'CHA₂DS₂-VA (version per approved guideline)'],
    preventionRiskTools: ['NZ PREDICT-based equation (candidate, verify)'],
    verified: false,
  },
  AU: {
    code: 'AU',
    name: 'Australia',
    locale: 'en-AU',
    primaryIdentifier: { namespace: 'IHI', label: 'IHI' },
    providerIdentifiers: 'HPI-I / HPI-O',
    snomedEdition: 'SNOMED CT-AU (metadata only)',
    medicinesDictionary: 'AMT (metadata only)',
    classification: 'ICD-10-AM / ACHI / ACS',
    fhirProfiles: 'AU Base / AU Core',
    registries: [
      { name: 'National Cardiac Registry (NCR)', depth: 'illustrative', note: 'Unverified field list' },
      { name: 'ACOR TAVI registry', depth: 'illustrative', note: 'Unverified field list' },
    ],
    afRiskTools: ['CHA₂DS₂-VA (version per approved guideline)'],
    preventionRiskTools: ['Australian CVD risk guideline calculator (candidate, verify)'],
    verified: false,
  },
  IE: {
    code: 'IE',
    name: 'Ireland',
    locale: 'en-IE',
    primaryIdentifier: { namespace: 'IHI', label: 'IHI' },
    providerIdentifiers: 'Local / HSE identifiers',
    snomedEdition: 'SNOMED CT Irish edition (metadata only)',
    medicinesDictionary: 'Agreed national dictionary (to verify)',
    classification: 'ICD-10-AM / ACHI / ACS (HIPE)',
    fhirProfiles: 'HSE / HIQA specifications (verify)',
    registries: [{ name: 'NOCA Irish Heart Attack Audit', depth: 'illustrative', note: 'Unverified field list' }],
    afRiskTools: ['CHA₂DS₂-VA (version per approved guideline)'],
    preventionRiskTools: ['SCORE2 (candidate, verify)'],
    verified: false,
  },
  UK: {
    code: 'UK',
    name: 'United Kingdom',
    locale: 'en-GB',
    primaryIdentifier: { namespace: 'NHS', label: 'NHS number' },
    providerIdentifiers: 'GMC / NMC + ODS code',
    snomedEdition: 'SNOMED CT UK edition (metadata only)',
    medicinesDictionary: 'dm+d (metadata only)',
    classification: 'ICD-10 / OPCS-4',
    fhirProfiles: 'UK Core',
    registries: [{ name: 'NICOR NCAP (MINAP, PCI)', depth: 'illustrative', note: 'Unverified field list' }],
    afRiskTools: ['CHA₂DS₂-VASc (version per approved guideline)'],
    preventionRiskTools: ['QRISK3 (licensed; candidate, verify)'],
    verified: false,
  },
};
