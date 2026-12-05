import { isAdminAskMeRoute } from "@/lib/is-admin-ask-me-route";
import { isAdminAssetManagementRoute } from "@/lib/is-admin-asset-management-route";
import { isAdminAttendanceLeaveRoute } from "@/lib/is-admin-attendance-leave-route";
import { isAdminEmployeeManagementRoute } from "@/lib/is-admin-employee-management-route";
import { isAdminEmployeeSelfServiceRoute } from "@/lib/is-admin-employee-self-service-route";
import { isAdminExitManagementRoute } from "@/lib/is-admin-exit-management-route";
import { isAdminOnboardingRoute } from "@/lib/is-admin-onboarding-route";
import { isAdminRecruitmentRoute } from "@/lib/is-admin-recruitment-route";

/** Primary shell shows icon rail only (no module list column). */
export function isAdminIconOnlyShellRoute(
  pathname: string | null | undefined,
): boolean {
  return (
    isAdminOnboardingRoute(pathname) ||
    isAdminExitManagementRoute(pathname) ||
    isAdminEmployeeManagementRoute(pathname) ||
    isAdminEmployeeSelfServiceRoute(pathname) ||
    isAdminAssetManagementRoute(pathname) ||
    isAdminAttendanceLeaveRoute(pathname) ||
    isAdminAskMeRoute(pathname) ||
    isAdminRecruitmentRoute(pathname)
  );
}
