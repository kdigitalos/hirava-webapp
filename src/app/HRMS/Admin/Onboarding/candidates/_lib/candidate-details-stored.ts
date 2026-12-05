/** Shape stored in `OnboardingCandidate.details` (JSON). */
export type CandidateDetailsStored = {
  /** Canonical display name (mirrors top-level `name`; used if DB column is out of sync). */
  fullName?: string;
  /** Legacy / alternative key for full name in stored JSON. */
  candidateName?: string;
  displayCandidateId?: string;
  startDateIso?: string;
  department?: string;
  departmentLabel?: string;
  role?: string;
  roleLabel?: string;
  template?: string;
  probationPolicy?: string;
  probationLabel?: string;
  manager?: string;
  managerLabel?: string;
  description?: string;
};
