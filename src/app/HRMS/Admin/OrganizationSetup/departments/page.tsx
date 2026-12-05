import type { Metadata } from "next";

import { DepartmentDirectory } from "../_components/department-directory";

export const metadata: Metadata = {
  title: "Departments & Designations",
};

export default function DepartmentsPage() {
  // Rendered inside the Organization Setup layout (`.hv` scope, data-page="organization").
  return <DepartmentDirectory />;
}
