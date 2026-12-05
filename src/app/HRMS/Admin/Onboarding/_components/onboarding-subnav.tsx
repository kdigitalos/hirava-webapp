"use client";
import { ModuleNavigation } from "@/features/workspace/ModuleNavigation";
import { onboardingNav } from "@/config/onboarding-nav";
export function OnboardingSubnav() { return <ModuleNavigation title="Onboarding" items={onboardingNav} />; }
