export type AskMeNavItem = {
  href: string;
  label: string;
};

export const askMeNav: AskMeNavItem[] = [
  { href: "/Admin/AskMe/dashboard", label: "Dashboard" },
  { href: "/Admin/AskMe/tickets", label: "Tickets" },
  { href: "/Admin/AskMe/knowledge-base", label: "Knowledge Base" },
  { href: "/Admin/AskMe/reports", label: "Reports" },
  { href: "/Admin/AskMe/settings", label: "Settings" },
  { href: "/Admin/AskMe/roles-permissions", label: "Roles & Permissions" },
];
