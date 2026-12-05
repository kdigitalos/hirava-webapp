"use client";
import { ModuleNavigation } from "@/features/workspace/ModuleNavigation";
const items = [
 {href:"/HRMS/Employee/Dashboard",label:"Dashboard"},
 {href:"/HRMS/Employee/my-profile",label:"My Profile"},
 {href:"/HRMS/Employee/my-tasks",label:"My Tasks"},
 {href:"/HRMS/Employee/performance-hub",label:"Performance Hub"},
 {href:"/HRMS/Employee/leaves-management",label:"Leave Management"},
 {href:"/HRMS/Employee/payslips-docs",label:"My Finances"},
 {href:"/HRMS/Employee/reimbursements-claims",label:"Reimbursements & Claims"},
 {href:"/HRMS/Employee/job-openings",label:"Job Openings"},
 {href:"/HRMS/Employee/ask-me",label:"Ask Me"},
];
export function EmployeeSidebar({showTeamApprovals=false}:{showTeamApprovals?:boolean}) {
 return <ModuleNavigation title="Employee workspace" items={showTeamApprovals ? [...items,{href:"/HRMS/Employee/team-leave-approvals",label:"Team Leave Approvals"}] : items} />;
}
