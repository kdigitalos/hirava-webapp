import { EmployeeSelfServiceSubnav } from "./_components/employee-self-service-subnav";

// Employee Self Service shell: prototype `.hv` scope (new screens/self-service.html) with the `.subnav` route bar on top.
export default function AdminEmployeeSelfServiceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="hv" data-page="self-service">
      <EmployeeSelfServiceSubnav />
      {children}
    </div>
  );
}
