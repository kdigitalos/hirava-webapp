"use client";
import { ModuleNavigation } from "@/features/workspace/ModuleNavigation";
import { exitManagementNav } from "@/config/exit-management-nav";
export function ExitManagementSubnav() { return <ModuleNavigation title="Exit Management" items={exitManagementNav} />; }
