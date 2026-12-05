"use client";
import { ModuleNavigation } from "@/features/workspace/ModuleNavigation";
import { recruitmentNav } from "@/config/recruitment-nav";
import { useSearchParams } from "next/navigation";
export function RecruitmentSubnav() {
 const searchParams = useSearchParams();
 const activeTab = searchParams.get("tab") ?? recruitmentNav[0]!.tab;
 return <ModuleNavigation title="Recruitment" items={recruitmentNav.map(item => ({...item, active: item.tab === activeTab}))} />;
}
