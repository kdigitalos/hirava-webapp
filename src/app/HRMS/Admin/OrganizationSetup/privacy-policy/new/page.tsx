import type { Metadata } from "next";

import { PolicyForm } from "../../_components/policy-form";

export const metadata: Metadata = {
  title: "Add Privacy Policy",
};

export default function NewPrivacyPolicyPage() {
  // Rendered inside the Organization Setup `.hv` layout; the form draws its own `ph` header.
  return <PolicyForm />;
}
