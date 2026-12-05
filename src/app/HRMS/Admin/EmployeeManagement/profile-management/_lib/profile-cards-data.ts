export type EmpStatus = "Active" | "Probation" | "Onboarding" | "Inactive";

export type ProfileEmployee = {
  id: string;
  name: string;
  empId: string;
  role: string;
  department: string;
  location: string;
  status: EmpStatus;
  avatarPhoto?: string;
  initials: string;
  avatarColor: string;
};

/** Display the authoritative employee code without rewriting it. */
export function formatEmployeeCodeDisplay(empId: string): string {
  return empId;
}

export type ProfileBasicInfoView = {
  fullName: string;
  displayName: string;
  gender: string;
  country: string;
  state: string;
  language: string;
  timeZone: string;
  personalEmail: string;
  phoneMasked: string;
  currentAddressMasked: string;
  permanentAddressMasked: string;
  emergencyRelation: string;
  emergencyNameMasked: string;
  emergencyPhoneMasked: string;
  dateOfJoin: string;
};

/** Editable Basic info shape (header + all tab fields). */
export type ProfileBasicInfoForm = ProfileBasicInfoView & {
  cardName: string;
  jobTitle: string;
  employeeCode: string;
};

