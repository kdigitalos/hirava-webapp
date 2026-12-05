import { redirect } from "next/navigation";

/** Legacy URL: open create flow on the tickets list (modal). */
export default function CreateTicketRedirectPage() {
  redirect("/Admin/AskMe/tickets?create=1");
}
