// API response contracts extracted from the imported backend.

type RouteContext = { params: Promise<{ id: string }> };

export type ClearanceStatus = "Pending" | "Approved" | "Rejected";

export type ClearanceItem = {
  id: string;
  label: string;
  done: boolean;
};

export type ClearanceDepartment = {
  key: string;
  label: string;
  status: ClearanceStatus;
  items: ClearanceItem[];
  comments: string;
  decidedBy: string | null;
  decidedAt: string | null;
};

export type ClearanceState = {
  departments: ClearanceDepartment[];
  /** Departments the viewer may sign; named owners sign their own department. */
  signable?: string[];
  /** Departments the viewer signs on the owner's behalf because no owner is named. */
  onBehalf?: string[];
  ownersConfigured?: string[];
  /** Only HR marks clearance complete. */
  canComplete?: boolean;
};
