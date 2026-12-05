/** Row shape for the Admin Ask Me tickets table (list API + local mock). */
export type AskMeAdminTicketRow = {
  rowId: string;
  ticketNumber: string;
  employee: string;
  dept: string;
  initials: string;
  avatarColor: string;
  subject: string;
  category: string;
  priority: "High" | "Medium" | "Low" | "Critical";
  status: "In Progress" | "Open" | "Escalated" | "Closed" | "Resolved";
  assignedAgent: string;
  createdDate: string;
};
