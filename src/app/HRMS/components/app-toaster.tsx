"use client";

import { useEffect } from "react";
import { Toaster, toast } from "sonner";

let patchedToastMessages = false;

type ToastFn = (message?: unknown, ...rest: unknown[]) => string | number;

function inferModuleName(input: string, pathname: string): string {
  const s = input.toLowerCase();
  if (/\bprofile\b/.test(s)) return "Profile";
  if (/\bpayroll\b/.test(s)) return "Payroll";
  if (/\battendance\b/.test(s)) return "Attendance";
  if (/\bpolicy\b/.test(s)) return "Policy";
  if (/\bbranch\b/.test(s)) return "Branch";
  if (/\bdepartment\b/.test(s)) return "Department";
  if (/\bdesignation\b/.test(s)) return "Designation";
  if (/\bonboarding\b/.test(s)) return "Onboarding";
  if (/\bexit\b/.test(s)) return "Exit Management";
  if (/\basset\b/.test(s)) return "Asset Management";
  if (/\bask ?me\b/.test(s)) return "Ask Me";
  if (/\bemployee\b/.test(s)) return "Employee Management";

  if (pathname.includes("/profile-management")) return "Profile";
  if (pathname.includes("/EmployeeManagement")) return "Employee Management";
  if (pathname.includes("/AttendanceLeave")) return "Attendance & Leave";
  if (pathname.includes("/AssetManagement")) return "Asset Management";
  if (pathname.includes("/ExitManagement")) return "Exit Management";
  if (pathname.includes("/Onboarding")) return "Onboarding";
  if (pathname.includes("/OrganizationSetup")) return "Organization Setup";
  if (pathname.includes("/AskMe") || pathname.includes("/ask-me")) return "Ask Me";
  return "Record";
}

function inferAction(input: string): "Edited" | "Updated" | "Deleted" | "Created" | "Saved" {
  const s = input.toLowerCase();
  if (/\b(edit|edited|modify|modified)\b/.test(s)) return "Edited";
  if (/\b(update|updated|change|changed)\b/.test(s)) return "Updated";
  if (/\b(delete|deleted|remove|removed)\b/.test(s)) return "Deleted";
  if (/\b(create|created|add|added|upload|uploaded)\b/.test(s)) return "Created";
  return "Saved";
}

function toActionSuccessMessage(input: unknown, pathname: string): string {
  const raw = typeof input === "string" ? input.trim() : "";
  if (raw.length > 0 && raw !== "Successfully") {
    return raw;
  }
  const action = inferAction(raw);
  const moduleName = inferModuleName(raw, pathname);
  return `${moduleName} ${action.toLowerCase()} successfully`;
}

function toActionErrorMessage(input: unknown, pathname: string): string {
  const raw = typeof input === "string" ? input.trim() : "";
  if (raw.length > 0 && raw !== "Something went wrong") {
    return raw;
  }
  const action = inferAction(raw).toLowerCase();
  const moduleName = inferModuleName(raw, pathname);
  return `Something went wrong while ${action} ${moduleName.toLowerCase()}`;
}

export function AppToaster() {
  useEffect(() => {
    if (patchedToastMessages) return;
    patchedToastMessages = true;

    const t = toast as unknown as {
      success?: ToastFn;
      error?: ToastFn;
    };

    const baseSuccess = t.success?.bind(toast);
    const baseError = t.error?.bind(toast);

    if (baseSuccess) {
      t.success = (message?: unknown, ...rest: unknown[]) => {
        const pathname = typeof window !== "undefined" ? window.location.pathname : "";
        return baseSuccess(toActionSuccessMessage(message, pathname), ...rest);
      };
    }
    if (baseError) {
      t.error = (message?: unknown, ...rest: unknown[]) => {
        const pathname = typeof window !== "undefined" ? window.location.pathname : "";
        return baseError(toActionErrorMessage(message, pathname), ...rest);
      };
    }
  }, []);

  return (
    <Toaster
      position="top-right"
      theme="light"
      expand={false}
      visibleToasts={4}
      gap={10}
      offset={16}
      closeButton
      style={{ zIndex: 99999 }}
      toastOptions={{
        duration: 3600,
        classNames: {
          toast:
            "app-toast font-sans rounded-xl border border-slate-200/90 bg-white/95 text-slate-900 shadow-[0_14px_38px_rgba(15,23,42,0.16)] backdrop-blur supports-[backdrop-filter]:bg-white/85",
          title: "text-[13px] font-semibold leading-tight tracking-tight text-slate-900",
          description: "text-[12px] leading-relaxed text-slate-600",
          closeButton:
            "app-toast-close rounded-md border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-700",
          success:
            "app-toast-success border-emerald-200/80 bg-emerald-50/90 text-emerald-900",
          error:
            "app-toast-error border-rose-200/80 bg-rose-50/90 text-rose-900",
          warning:
            "app-toast-warning border-amber-200/80 bg-amber-50/90 text-amber-900",
          info:
            "app-toast-info border-indigo-200/80 bg-indigo-50/90 text-indigo-900",
          loading:
            "app-toast-loading border-slate-200/90 bg-slate-50/95 text-slate-800",
          actionButton:
            "rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40",
          cancelButton:
            "rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300",
        },
      }}
    />
  );
}
