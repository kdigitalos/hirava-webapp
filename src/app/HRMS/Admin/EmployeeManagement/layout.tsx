import { EmployeeManagementSubnav } from "./_components/employee-management-subnav";

export default function AdminEmployeeManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="module-workspace">
      <EmployeeManagementSubnav />
      <div className="module-workspace-content">
        {children}
      </div>
    </div>
  );
}
