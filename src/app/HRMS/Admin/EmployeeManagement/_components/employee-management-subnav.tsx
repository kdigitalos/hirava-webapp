"use client";
import { ModuleNavigation } from "@/features/workspace/ModuleNavigation";
import { employeeManagementNav } from "@/config/employee-management-nav";
export function EmployeeManagementSubnav() { return <ModuleNavigation title="Employee Management" items={employeeManagementNav} />; }
