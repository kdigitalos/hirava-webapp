"use client";
import { ModuleNavigation } from "@/features/workspace/ModuleNavigation";
import { assetManagementNav } from "@/config/asset-management-nav";
export function AssetManagementSubnav() { return <ModuleNavigation title="Asset Management" items={assetManagementNav} />; }
