export type RecruitmentNavItem = {
  href: string;
  label: string;
  /** `?tab=` value this item selects on the Recruitment page. */
  tab: string;
};

/**
 * Admin → Recruitment sub-modules.
 *
 * All three live on one page and are switched by the `tab` query param, so the
 * sidebar and the in-page tab strip stay in sync from the URL.
 */
export const recruitmentNav: RecruitmentNavItem[] = [
  { href: "/HRMS/Admin/Recruitment/job-openings?tab=manage-jobs", label: "Manage Jobs", tab: "manage-jobs" },
  { href: "/HRMS/Admin/Recruitment/job-openings?tab=applications", label: "Applications", tab: "applications" },
  { href: "/HRMS/Admin/Recruitment/job-openings?tab=referrals", label: "Referrals", tab: "referrals" },
];
