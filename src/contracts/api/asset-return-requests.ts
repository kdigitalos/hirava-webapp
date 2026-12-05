// API response contracts extracted from the imported backend.
import { AssetReturnRequestStatus, Prisma } from "@/generated/prisma/client";
export type AssetReturnRequestRowDto = {
  id: string;
  assetId: string;
  assetName: string;
  employee: string;
  requestDate: string;
  expectedReturn: string;
  reason: string;
  status: "Pending Approval" | "Approved" | "Rejected";
};
