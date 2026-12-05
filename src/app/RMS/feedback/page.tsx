import { MyInterviewFeedback } from "@/features/jobs/MyInterviewFeedback";

/** Interviewers land here from "Feedback tasks": the interviews assigned to them and a form for each. */
export default function FeedbackTasksPage() {
  return <div className="hv" data-page="feedback"><MyInterviewFeedback /></div>;
}
