"use client";

import { useEffect } from "react";
import { useTheme } from "./header/useTheme";
import Link from "next/link";


import { ProfileMenu } from "./ProfileMenu";
import { GlobalSearch } from "@/app/components/search/GlobalSearch";
import { MessagesPanel } from "@/app/components/header/MessagesPanel";
import { MetaChatPanel } from "@/app/components/header/MetaChatPanel";
import { NotificationsPanel } from "@/app/components/header/NotificationsPanel";
import { useNotifications } from "./header/useNotifications";
import { ThemePanel } from "@/app/components/header/ThemePanel";
import { useHeaderPanel } from "@/app/components/header/useHeaderPanel";

// Same as the prototype's top-bar buttons (new screens .bell): 40px frosted squares that lift on hover.
const iconBtn =
  "inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white bg-white/85 text-[#586078] transition duration-200 hover:-translate-y-0.5 hover:text-violet-600 hover:shadow-[0_12px_30px_#1b18321a]";

type HeaderClientProps = {
  loginHref: string;
  profile: {
    initials: string;
    displayName: string;
    showAdminItems: boolean;
  } | null;
};

export function HeaderClient({ profile, loginHref }: HeaderClientProps) {
  const theme = useTheme(state => state.theme);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const open = useHeaderPanel((s) => s.open);
  const active = useHeaderPanel((s) => s.active);
  const notifications = useNotifications(!!profile, active === "notifications");

  return (
    <>
      <div className="flex items-center gap-2.5">
        <button data-ui="button"
          type="button"
          onClick={() => open("search")}
          className={iconBtn}
          aria-label="Search"
          aria-pressed={active === "search"}
        >
          <IconSearch />
        </button>

        <button data-ui="button"
          type="button"
          onClick={() => open("notifications")}
          className={`hv-bell relative ${iconBtn}`}
          aria-label={notifications.unread ? `Notifications, ${notifications.unread} unread` : "Notifications"}
          aria-pressed={active === "notifications"}
        >
          <IconBell />
          {notifications.unread > 0 && <span className="hv-bell-badge absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ef4444] px-1 text-[10px] font-bold text-white shadow-[0_0_0_2px_#f1f2f6]">{notifications.unread > 99 ? "99+" : notifications.unread}</span>}
        </button>

        <button data-ui="button"
          type="button"
          onClick={() => open("messages")}
          className={iconBtn}
          aria-label="Messages"
          aria-pressed={active === "messages"}
        >
          <IconMessage />
        </button>

        <Link
          href="/systems"
          className={iconBtn}
          aria-label="Systems"
          title="Switch Systems"
        >
          <IconSystems />
        </Link>

        <button data-ui="button"
          type="button"
          onClick={() => open("theme")}
          className={iconBtn}
          aria-label="Theme"
          aria-pressed={active === "theme"}
        >
          <IconTheme />
        </button>

        <button data-ui="button"
          type="button"
          onClick={() => open("metaChat")}
          className={iconBtn}
          aria-label="HIRAVA Assistant"
          aria-pressed={active === "metaChat"}
        >
          {/* Prototype sparkle icon; opens the same HIRAVA Assistant as before. */}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9.94 14.06 4 12l5.94-2.06L12 4l2.06 5.94L20 12l-5.94 2.06L12 20z" />
          </svg>
        </button>

        {profile ? (
          <ProfileMenu
            initials={profile.initials}
            displayName={profile.displayName}
            showAdminItems={profile.showAdminItems}
          />
        ) : (
          <>
            <span
              className="ml-1 hidden h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-violet-500 to-amber-500 sm:block"
              aria-hidden
            />
            <Link
              href={loginHref}
              className="ml-1 flex h-9 min-w-[2.25rem] shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-600 px-2 text-xs font-medium text-white ring-2 ring-slate-700 transition hover:bg-slate-500"
              aria-label="Sign in"
            >
              HR
            </Link>
          </>
        )}
      </div>

      <GlobalSearch />
      <NotificationsPanel {...notifications} />
      <MessagesPanel />
      <ThemePanel />
      <MetaChatPanel />
    </>
  );
}

function IconSearch() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );
}

function IconBell() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
      />
    </svg>
  );
}

function IconMessage() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
      />
    </svg>
  );
}

function IconTheme() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 3a9 9 0 100 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.39-.61-.39-1 0-.83.67-1.49 1.5-1.49H16a5 5 0 005-5c0-4.42-4.03-8-9-8z"
      />
      <circle cx="7.5" cy="11" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="11" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconSystems() {
  return (
    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="3" width="7" height="7" rx="1.5" strokeWidth={2} />
      <rect x="14" y="3" width="7" height="7" rx="1.5" strokeWidth={2} />
      <rect x="14" y="14" width="7" height="7" rx="1.5" strokeWidth={2} />
      <rect x="3" y="14" width="7" height="7" rx="1.5" strokeWidth={2} />
    </svg>
  );
}
