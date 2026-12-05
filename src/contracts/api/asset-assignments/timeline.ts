// API response contracts extracted from the imported backend.
import { AssetReturnRequestStatus, Prisma } from "@/generated/prisma/client";
export type AllocationTimelineEvent =
  | "Asset Allocated"
  | "Return Requested"
  | "Return Approved"
  | "Return Rejected"
  | "Asset Returned";

export type AllocationTimelineItemDto = {
  id: string;
  event: AllocationTimelineEvent;
  detail: string;
  date: string;
  time: string;
};

