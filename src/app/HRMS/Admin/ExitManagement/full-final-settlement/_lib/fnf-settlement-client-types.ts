/** Row shape returned by `GET /api/fnf-settlements` (client-safe mirror of `FnFSettlementRowJson`). */
export type FnfSettlementListRow = {
  id: string;
  employeeId: string;
  exitRequestId: string | null;
  name: string;
  empId: string;
  initials: string;
  avatarColor: string;
  avatarPhoto?: string;
  exitDateIso: string;
  exitDateDisplay: string;
  department: string;
  netAmountPaise: number;
  netAmountDisplay: string;
  companyPayoutPaise: number | null;
  employeeRecoveryPaise: number | null;
  status: string;
  statusLabel: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};
