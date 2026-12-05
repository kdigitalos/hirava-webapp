import ClaimsWorkspace from "@/features/claims/ClaimsWorkspace";

/** Finance reviews approved claims and records payments here. */
export default function ClaimsReviewPage() {
  return <ClaimsWorkspace initialScope="review" />;
}
