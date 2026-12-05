import { OrgSetupSidebar } from "./_components/org-setup-sidebar";

// Organization Setup shell: prototype `.hv` scope (new screens/organization.html) with the `.subnav` route bar on top.
export default function AdminOrganizationSetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="hv" data-page="organization">
      <OrgSetupSidebar />
      {children}
    </div>
  );
}
