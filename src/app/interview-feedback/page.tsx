import { requireSession } from "@/lib/require-session";
import { MyInterviewFeedback } from "@/features/jobs/MyInterviewFeedback";
// This route sits outside the workspace shell, so it loads the prototype styles itself.
import "@/styles/hv.css";
export default async function Page({ searchParams }: { searchParams: Promise<{ interviewId?: string; level?: string }> }) {
  await requireSession();
  const query = await searchParams;
  // Public interview-feedback link: same task list as RMS/feedback, in the prototype layout (new screens/feedback.html).
  return <main className="hv" data-page="feedback" style={{ maxWidth: 1100, margin: "0 auto", width: "100%", padding: 24 }}><MyInterviewFeedback interviewId={Number(query.interviewId) || undefined} level={Number(query.level) || undefined} /></main>;
}
