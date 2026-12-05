export interface Column {
  key: string;
  header: string;
  width?: string;
  render?: (value: any, row: any) => React.ReactNode;
}

export interface TableProps {
  columns: Column[];
  data: any[];
  headerClassName?: string;
  rowClassName?: string;
  cellClassName?: string;
  onRowClick?: (row: any) => void;
  uniqueIdField?: string;
  isLoading?: boolean;
}

export interface TableRowProps {
  row: any;
  columns: Column[];
  cellClassName?: string;
  onClick?: () => void;
  uniqueIdField?: string;
}

export interface HiringFlow {
  r: number;
  l: number;
  i: number;
  h: number;
}

export interface Recruiter {
  name: string;
  avatar: string;
}

export interface JobOpening {
  id: string;
  jobTitle: string;
  openings: number;
  location: string;
  budget: number;
  recruiter: Recruiter;
  jobLink: string;
  hiringDueIn: string;
  jobStatus: "Open" | "Close" | "Hold";
}

export interface Candidate {
  id: string;
  jobTitle: string;
  applications: number;
  location: string;
  recruiter: {
    name: string;
    avatar: string;
  };
}

export interface CandidateDetail {
  id: string;
  firstName: string;
  lastName: string;
  gender: "Male" | "Female" | "Other";
  location: string;
  email: string;
  phoneNumber: string;
  dob: string; // format: "DD-MM-YYYY"
  experience: string; // format: "X years"
}

export interface InterviewsDetail {
  id: string;
  name: string;
  avatar: string;
  interviewDate: string;
  panelMember: {
    name: string;
    avatar: string;
  };
  platform: string;
}

export interface InterviewFlow {
  id: string;
  companyName: string;
  jobTitle: string;
  applications: number;
  hiringFlow: HiringFlow;
}
