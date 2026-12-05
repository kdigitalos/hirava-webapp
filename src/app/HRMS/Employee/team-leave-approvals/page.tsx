import { redirect } from "next/navigation";
import { getAppUser } from "@/server/auth/get-app-user";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { hasRole, workspaceAccess } from "@/lib/roles";
import { ClearanceTasks } from "@/features/offboarding/Clearance";
import { OvertimeQueue } from "@/features/shifts/Shifts";
import { TeamExits } from "@/features/offboarding/OffboardingPanel";
import { CorrectionQueue } from "@/features/hr-operations/HrOperationsWorkspace";
import { TeamClaims } from "@/features/claims/TeamClaims";
import { TeamProbations } from "@/features/probation/TeamProbations";
import { ApprovalQueueClient } from "../../Admin/AttendanceLeave/approval-queue/_components/approval-queue-client";
export default async function TeamLeaveApprovalsPage() {
  const user = await getAppUser();
  if (!user) redirect(getAuthLoginUrl());
  if (!workspaceAccess(user).teamApprovals) redirect("/HRMS/Employee/leaves-management");
  const manager = hasRole(user, "manager");
  // One full-width column, same rhythm as the prototype pages (new screens/attendance.html). The wrapper is not
  // `.hv` itself so the embedded clearance / probation / exit panels keep their own styling.
  return <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>{manager && <ApprovalQueueClient scope="team" />}{hasRole(user, "clearance") && <ClearanceTasks />}{manager && <><CorrectionQueue scope="team" title="Team attendance corrections" /><OvertimeQueue scope="team" title="Team overtime" /><TeamProbations /><TeamClaims /><TeamExits /></>}</div>;
}
