"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import type { ShellNavItem } from "@/config/shell-nav";
import { shellNav } from "@/config/shell-nav";
import { useAccountNavigation } from "@/features/auth/AccountNavigationContext";
import { isAdminIconOnlyShellRoute } from "@/lib/is-admin-icon-only-shell";

import { useModuleSubnav } from "./module-subnav-context";

/** Sidebar background — themed via the `--sidebar-chrome` CSS variable (dark fallback). */
export const shellSidebarChrome = "var(--sidebar-chrome, #1e2632)";
/** Expanded-nav backdrop — dark navy (matches the employee sidebar) so the solid
 *  `#2F3E52` row hover reads as a lighter highlight. Shared by the primary admin
 *  nav and every module subnav panel. */
export const shellExpandedNavBackground =
  "linear-gradient(180deg, #1d2940 0%, #161f2e 100%)";

/**
 * Themed accent gradient for active / hover sidebar surfaces. The endpoints are
 * the `--sidebar-active-*` CSS variables, so the gradient follows the active
 * theme (see globals.css). Written as full literal class strings so Tailwind's
 * source scanner can detect them — do NOT build these via interpolation.
 */
const shellAccentGradientBg =
  "bg-[linear-gradient(90deg,var(--sidebar-active-from)_0%,var(--sidebar-active-to)_100%)]";
const shellAccentGradientHover =
  "hover:bg-[linear-gradient(90deg,var(--sidebar-active-from)_0%,var(--sidebar-active-to)_100%)]";

/** Selected expanded module row: themed accent gradient (all modules). */
export const shellNavActiveGradient = `${shellAccentGradientBg} text-white shadow-sm`;

/** Hover on sidebar links/icons: themed accent gradient across all modules. */
export const shellNavHoverGradient = `${shellAccentGradientHover} hover:text-white`;

/**
 * Label-row hover for the admin nav (primary + module subnavs): the same
 * themed accent gradient used for the active row, so hovering previews the
 * selected state. Shared by every module subnav panel.
 */
export const shellNavLabelHover = `${shellAccentGradientHover} hover:text-white`;

/** Module title chip at top of each Admin expanded sidebar (shared across all modules). */
export const shellModuleHeadingClassName = `w-full cursor-default rounded-md ${shellAccentGradientBg} px-3 py-2.5 text-center text-sm font-semibold tracking-tight text-white shadow-sm transition-[filter,opacity] duration-200 hover:brightness-110`;

/** Same row height + alignment as expanded shell module links (Dashboard, etc.). */
export const shellNavLinkRow = "flex h-11 shrink-0 items-center";

/** Keeps icon rail and expanded labels on the same row (avoids cumulative gap mismatch). */
const PRIMARY_NAV_GAP = "gap-y-4";

/** Fixed label column: same width for every row so active/hover bars align. */
const SHELL_LABEL_COL_W = "w-[16rem] shrink-0 sm:w-[17.5rem]";

/** Icon rail + label column (expanded primary nav total width). */
const SHELL_EXPANDED_NAV_TOTAL_W = "w-[20.25rem] shrink-0 sm:w-[22.25rem]";

const RAIL_COL =
  "flex w-[4.25rem] shrink-0 items-center justify-center border-r border-slate-700/50 sm:w-[4.75rem]";

/**
 * Drops the "/HRMS" mount prefix. Applied to the pathname *and* to the nav
 * item's href/prefix so matching holds whether or not those carry it —
 * without this nothing ever matches, so no icon highlights and the rail's
 * collapse-on-active-icon branch can never fire.
 */
function stripMount(pathname: string): string {
  return pathname.replace(/^\/HRMS(?=\/|$)/i, "") || "/";
}

/**
 * Modules that own an icon-only shell — their rail icon gets the "current
 * module" ring. Stored without the "/HRMS" mount prefix.
 */
const MODULE_RAIL_PREFIXES = new Set([
  "/Admin/Onboarding",
  "/Admin/ExitManagement",
  "/Admin/EmployeeManagement",
  "/Admin/EmployeeSelfService",
  "/Admin/AssetManagement",
  "/Admin/AttendanceLeave",
  "/Admin/AskMe",
]);

function navItemIsActive(pathname: string, item: ShellNavItem): boolean {
  const normalizedPathname = stripMount(pathname).toLowerCase();
  const normalizedHref = stripMount(item.href).toLowerCase();
  const normalizedPrefix = item.activePathPrefix
    ? stripMount(item.activePathPrefix).toLowerCase()
    : undefined;

  if (normalizedPrefix) {
    return normalizedPathname.startsWith(normalizedPrefix);
  }
  if (normalizedHref === "/admin/dashboard") {
    return (
      normalizedPathname === "/admin/dashboard" ||
      normalizedPathname === "/" ||
      normalizedPathname === ""
    );
  }
  return (
    normalizedPathname === normalizedHref ||
    normalizedPathname.startsWith(`${normalizedHref}/`)
  );
}

type IconRailProps = {
  effectivePath: string;
  iconOnlyShell: boolean;
  globalLabelsExpanded: boolean;
  setGlobalLabelsExpanded: (open: boolean) => void;
};

/** Circular shell icon buttons — larger than text nav rows. Fixed box + no UA padding avoids hover width jitter. */
function railClasses(railActiveModule: boolean, active: boolean): string {
  /* `group/rail` + `group-hover/rail:` isolates icon hovers from any other `group` on the page (avoids wrong icon lighting up). */
  return `group/rail relative isolate z-0 inline-flex size-12 shrink-0 flex-none cursor-pointer items-center justify-center overflow-hidden rounded-full border-0 p-0 outline-none transition-[color,background,box-shadow] duration-200 appearance-none hover:z-[1] ${shellNavHoverGradient} ${
    railActiveModule
      ? `${shellAccentGradientBg} text-white shadow-md ring-2 ring-inset ring-white/30`
      : active
        ? `${shellAccentGradientBg} text-white`
        : "text-slate-400"
  }`;
}

function IconRail({
  effectivePath,
  iconOnlyShell,
  globalLabelsExpanded,
  setGlobalLabelsExpanded,
}: IconRailProps) {
  const router = useRouter();
  const accountAccess = useAccountNavigation();
  const moduleSubnav = useModuleSubnav();

  /**
   * Single click on a rail icon — instant, no double-click delay:
   *  - panel collapsed                 → open the label panel (switch module if needed)
   *  - panel open + active module icon → close the label panel
   *  - panel open + a different icon   → switch module, keep the panel open
   */
  const handleIconClick = useCallback(
    (item: ShellNavItem) => {
      const isActiveIcon = navItemIsActive(effectivePath, item);
      if (!globalLabelsExpanded) {
        setGlobalLabelsExpanded(true);
        if (!isActiveIcon) router.push(item.href);
        return;
      }
      if (isActiveIcon) {
        setGlobalLabelsExpanded(false);
        return;
      }
      router.push(item.href);
    },
    [effectivePath, globalLabelsExpanded, setGlobalLabelsExpanded, router],
  );

  return (
    <div className="flex h-full min-h-0 w-[4.25rem] shrink-0 flex-col border-r border-slate-700/50 sm:w-[4.75rem]">
      <div
        className={`scrollbar-hidden flex max-h-full min-h-0 flex-shrink-0 flex-col items-center ${PRIMARY_NAV_GAP} overflow-y-auto overflow-x-hidden py-2`}
      >
        {shellNav.filter(item => accountAccess || !item.href.endsWith("/user-access")).map((item) => {
          const active = navItemIsActive(effectivePath, item);
          // Compared with the mount prefix stripped, so this holds whether or
          // not `activePathPrefix` carries "/HRMS".
          const prefix = item.activePathPrefix
            ? stripMount(item.activePathPrefix)
            : undefined;

          const railActiveModule =
            iconOnlyShell && active && Boolean(prefix) && MODULE_RAIL_PREFIXES.has(prefix!);

          const className = railClasses(railActiveModule, active);

          if (iconOnlyShell) {
            return (
              <button data-ui="button"
                key={`rail-${item.href}-${item.label}`}
                type="button"
                title={item.label}
                aria-expanded={active ? !moduleSubnav.collapsed : undefined}
                onClick={() => {
                  // Active module → toggle its subnav panel open/closed.
                  // Other module → switch to it with the panel open.
                  if (active) {
                    moduleSubnav.toggle();
                  } else {
                    moduleSubnav.setCollapsed(false);
                    router.push(item.href);
                  }
                }}
                className={className}
              >
                <Image
                  src={item.icon}
                  alt=""
                  width={30}
                  height={30}
                  className="pointer-events-none h-[1.75rem] w-[1.75rem] object-contain object-center opacity-90 transition-opacity group-hover/rail:opacity-100 sm:h-8 sm:w-8"
                />
              </button>
            );
          }

          return (
            <button data-ui="button"
              key={`rail-${item.href}-${item.label}`}
              type="button"
              title={item.label}
              onClick={() => handleIconClick(item)}
              className={className}
            >
              <Image
                src={item.icon}
                alt=""
                width={30}
                height={30}
                className="pointer-events-none h-[1.75rem] w-[1.75rem] object-contain object-center opacity-90 transition-opacity group-hover/rail:opacity-100 sm:h-8 sm:w-8"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

type FullShellNavWithLabelsProps = {
  effectivePath: string;
  globalLabelsExpanded: boolean;
  setGlobalLabelsExpanded: (open: boolean) => void;
};

/** Icon + label rows share one scroll stack so each rail icon lines up with its module name (e.g. Ask Me). */
function FullShellSidebarNavWithLabels({
  effectivePath,
  globalLabelsExpanded,
  setGlobalLabelsExpanded,
}: FullShellNavWithLabelsProps) {
  const router = useRouter();
  const accountAccess = useAccountNavigation();

  /**
   * Single click on a rail icon — instant, no double-click delay:
   *  - panel collapsed                 → open the label panel (switch module if needed)
   *  - panel open + active module icon → close the label panel
   *  - panel open + a different icon   → switch module, keep the panel open
   */
  const handleIconClick = useCallback(
    (item: ShellNavItem) => {
      const isActiveIcon = navItemIsActive(effectivePath, item);
      if (!globalLabelsExpanded) {
        setGlobalLabelsExpanded(true);
        if (!isActiveIcon) router.push(item.href);
        return;
      }
      if (isActiveIcon) {
        setGlobalLabelsExpanded(false);
        return;
      }
      router.push(item.href);
    },
    [effectivePath, globalLabelsExpanded, setGlobalLabelsExpanded, router],
  );

  return (
    <div
      className={`relative flex h-full min-h-0 flex-col overflow-x-hidden overflow-y-hidden ${SHELL_EXPANDED_NAV_TOTAL_W}`}
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-0 w-[4.25rem] border-r border-slate-700/50 sm:w-[4.75rem]"
        style={{ backgroundColor: shellSidebarChrome }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-0 border-l border-slate-600/30 left-[4.25rem] sm:left-[4.75rem]"
        style={{ background: shellExpandedNavBackground }}
      />

      <nav
        className={`scrollbar-hidden relative z-10 flex min-h-0 flex-1 flex-col ${PRIMARY_NAV_GAP} overflow-y-auto py-2 pr-3`}
        aria-label="Primary modules"
      >
        {shellNav.filter(item => accountAccess || !item.href.endsWith("/user-access")).map((item) => {
          const active = navItemIsActive(effectivePath, item);
          const className = railClasses(false, active);
          return (
            <div
              key={`row-${item.href}`}
              className="flex h-[3rem] w-full min-w-0 shrink-0 items-stretch"
            >
              <div className={`${RAIL_COL} bg-transparent`}>
                <button data-ui="button"
                  type="button"
                  title={item.label}
                  onClick={() => handleIconClick(item)}
                  className={className}
                >
                  <Image
                    src={item.icon}
                    alt=""
                    width={30}
                    height={30}
                    className="pointer-events-none h-[1.75rem] w-[1.75rem] object-contain object-center opacity-90 transition-opacity group-hover/rail:opacity-100 sm:h-8 sm:w-8"
                  />
                </button>
              </div>
              <div
                className={`${SHELL_LABEL_COL_W} flex min-h-0 min-w-0 items-stretch px-2.5 sm:px-3`}
              >
                <Link
                  href={item.href}
                  className={`relative z-10 flex h-full min-h-[3rem] w-full items-center rounded-md px-3 text-left text-sm font-medium leading-none transition-[color,background] duration-200 ${shellNavLabelHover} ${
                    active
                      ? `${shellNavActiveGradient} font-semibold`
                      : "bg-transparent text-slate-300"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </Link>
              </div>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

type ShellSidebarProps = {
  initialPathname?: string;
};

export function ShellSidebar({ initialPathname = "" }: ShellSidebarProps) {
  const pathname = usePathname();
  const effectivePath = pathname || initialPathname;
  const iconOnlyShell = isAdminIconOnlyShellRoute(effectivePath);

  const [globalLabelsExpanded, setGlobalLabelsExpanded] = useState(true);

  /**
   * Modules with their own subnav show only the rail here — the rail icon
   * toggles that module's panel via ModuleSubnavContext, so the shell never
   * stacks the primary labels and a module subnav side by side.
   */
  if (iconOnlyShell) {
    return (
      <aside
        className="relative z-10 flex h-full min-h-0 shrink-0 flex-row self-stretch overflow-hidden border-r border-slate-700/60 transition-colors"
        style={{ backgroundColor: shellSidebarChrome }}
      >
        <IconRail
          effectivePath={effectivePath}
          iconOnlyShell
          globalLabelsExpanded={globalLabelsExpanded}
          setGlobalLabelsExpanded={setGlobalLabelsExpanded}
        />
      </aside>
    );
  }

  return (
    <aside
      className="relative z-10 flex h-full min-h-0 shrink-0 flex-row self-stretch overflow-hidden border-r border-slate-700/60 transition-colors"
      style={{ backgroundColor: shellSidebarChrome }}
      aria-expanded={globalLabelsExpanded}
    >
      {globalLabelsExpanded ? (
        <FullShellSidebarNavWithLabels
          effectivePath={effectivePath}
          globalLabelsExpanded={globalLabelsExpanded}
          setGlobalLabelsExpanded={setGlobalLabelsExpanded}
        />
      ) : (
        <IconRail
          effectivePath={effectivePath}
          iconOnlyShell={false}
          globalLabelsExpanded={globalLabelsExpanded}
          setGlobalLabelsExpanded={setGlobalLabelsExpanded}
        />
      )}
    </aside>
  );
}
