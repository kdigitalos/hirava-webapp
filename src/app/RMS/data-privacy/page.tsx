import PrivateLayout from "@/components/Layout/PrivateLayout";
import { CandidatePrivacy } from "@/features/candidate-privacy/CandidatePrivacy";

// Prototype: new screens/data-privacy.html. CandidatePrivacy renders its own `.hv` root, so it spans the full page width here.
export default function Page() {
  return <PrivateLayout><CandidatePrivacy /></PrivateLayout>;
}
