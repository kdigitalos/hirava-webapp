/** View model for employee My Profile, populated from saved records. */
export type EmployeeProfileViewModel = {
  employeeId: string | null;
  displayName: string;
  employeeCode: string;
  jobTitle: string;
  joinedLabel: string;
  department: string;
  managerName: string;
  workEmail: string;
  workPhone: string;
  pictureUrl: string | null;
  initials: string;
  // Basic information
  dateOfBirth: string;
  nationality: string;
  maritalStatus: string;
  // Contact information
  personalEmail: string;
  personalPhone: string;
  homeAddress: string;
  // Emergency contact
  emergencyName: string;
  emergencyPhone: string;
  emergencyEmail: string;
  emergencyRelationship: string;
  // Government IDs
  socialSecurityNumber: string;
  driversLicense: string;
  passportNumber: string;
  // Past experience
  pastCompanyName: string;
  pastJobTitle: string;
  pastEmploymentType: string;
  pastStartDate: string;
  pastEndDate: string;
  pastLocation: string;
  pastResponsibilities: string;
  // Educational details
  degree: string;
  fieldOfStudy: string;
  institution: string;
  eduStartDate: string;
  eduEndDate: string;
  grade: string;
  modeOfStudy: string;
  eduLocation: string;
  // Job – employee information
  employmentType: string;
  workLocation: string;
  workSchedule: string;
  // Job – important dates
  joinDate: string;
  lastPromotionDate: string;
  // Job – compensation
  salaryBand: string;
  payFrequency: string;
  // Job – bank information
  bankName: string;
  bankAccountNumber: string;
  bankRoutingNumber: string;
  // Job – reporting structure
  managerEmail: string;
  directReports: string;
  // Job – benefits & perks
  benefits: string[];
  // Documents
  requiredDocuments: RequiredDocument[];
  myDocuments: UploadedDocument[];
  // Requests
  requestStats: RequestStats;
  requestHistory: RequestHistoryEntry[];
  // Assets
  assetStats: AssetStats;
  assignedAssets: AssignedAsset[];
  assetCareGuidelines: string[];
  // Company policies
  recentlyViewedPolicies: Policy[];
  allPolicies: Policy[];
};

export type PolicyCategory = "IT" | "HR" | "Legal" | "Finance";

export type Policy = {
  id: string;
  title: string;
  description: string;
  /** Full policy body shown in the View Policy modal */
  content?: string;
  category: PolicyCategory;
  tags: string[];
  updatedDate: string;
  acknowledged?: boolean;
};

export type AssetStats = {
  totalAssets: number;
  temporaryAssignments: number;
  overdueReturns: number;
};

export type AssignedAsset = {
  /** AssetAssignment.id — used for the Return endpoint */
  id: string;
  /** Asset.id — used for the Report Incident endpoint */
  assetId: string;
  assetCode: string;
  name: string;
  category: string;
  status: "Allocated" | "Returned" | "Pending";
  state: "Good" | "Damaged" | "Fair";
  assignedDate: string;
  returnBy: string;
};

export type RequestStats = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

export type RequestField = {
  label: string;
  value: string;
};

export type RequestHistoryEntry = {
  id: string;
  icon: "phone" | "mail" | "info" | "document";
  title: string;
  requestId: string;
  category: string;
  fields: RequestField[];
  reason: string;
  submittedDate: string;
  processedDate?: string;
  processedBy?: string;
  status: "Approved" | "Pending" | "Rejected";
};

export type RequiredDocument = {
  name: string;
  status: "uploaded" | "required";
};

export type UploadedDocument = {
  id: string;
  title: string;
  filename: string;
  type: string;
  size: string;
  uploadDate: string;
  expiresDate: string;
  status: "Approved" | "Rejected" | "Pending";
  rejectionReason?: string;
};
