/** JSON shape for GET/PATCH `/api/employees/[id]/job-details` (shared client + server). */

export type JobDetailsPositionDto = {
  jobTitleId: string | null;
  jobTitle: string;
  departmentId: string | null;
  department: string;
  reportsToEmployeeId: string | null;
  reportsToName: string;
  employmentType: string;
};

export type JobDetailsWorkDto = {
  hireDate: string | null;
  hireDateDisplay: string;
  workLocation: string;
  status: string;
  statusLabel: string;
};

export type JobDetailsResponse = {
  employeeId: string;
  position: JobDetailsPositionDto;
  work: JobDetailsWorkDto;
  options: {
    departments: { id: string; name: string }[];
    jobTitles: { id: string; name: string }[];
    reportsToCandidates: { id: string; name: string }[];
  };
};
