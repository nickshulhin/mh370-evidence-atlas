export type EvidenceLevel =
  | 'recorded'
  | 'official'
  | 'derived'
  | 'traced'
  | 'modelled'
  | 'unverified';

export const EVIDENCE_COLOR: Record<EvidenceLevel, string> = {
  recorded: '#ffb454',
  official: '#5cd7ff',
  derived: '#b39bff',
  traced: '#ff8a3d',
  modelled: '#84e39b',
  unverified: '#ff5d6c',
};

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  recorded: 'Recorded',
  official: 'Official',
  derived: 'Derived',
  traced: 'Traced / approx.',
  modelled: 'Modelled',
  unverified: 'Unverified',
};
