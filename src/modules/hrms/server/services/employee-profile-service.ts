export type ProfileDto = {
  // Basic information
  dateOfBirth?: string | null;
  nationality?: string | null;
  maritalStatus?: string | null;
  displayName?: string | null;
  gender?: string | null;
  country?: string | null;
  state?: string | null;
  preferredLanguage?: string | null;
  timeZone?: string | null;
  // Contact information
  personalEmail?: string | null;
  personalPhone?: string | null;
  homeAddress?: string | null;
  permanentAddress?: string | null;
  // Emergency contact
  emergencyName?: string | null;
  emergencyPhone?: string | null;
  emergencyEmail?: string | null;
  emergencyRelationship?: string | null;
  // Government IDs
  socialSecurityNumber?: string | null;
  driversLicense?: string | null;
  passportNumber?: string | null;
  // Past experience
  pastCompanyName?: string | null;
  pastJobTitle?: string | null;
  pastEmploymentType?: string | null;
  pastStartDate?: string | null;
  pastEndDate?: string | null;
  pastLocation?: string | null;
  pastResponsibilities?: string | null;
  // Education
  degree?: string | null;
  fieldOfStudy?: string | null;
  institution?: string | null;
  eduStartDate?: string | null;
  eduEndDate?: string | null;
  grade?: string | null;
  modeOfStudy?: string | null;
  eduLocation?: string | null;
  // Job details
  workSchedule?: string | null;
  lastPromotionDate?: string | null;
  // Compensation
  salaryBand?: string | null;
  payFrequency?: string | null;
  // Bank
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankRoutingNumber?: string | null;
  // Benefits
  benefits?: string[] | null;
};
