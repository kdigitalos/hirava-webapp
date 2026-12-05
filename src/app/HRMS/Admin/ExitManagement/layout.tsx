import { ExitManagementSubnav } from "./_components/exit-management-subnav";
import "./_components/exit-global.css";

/**
 * Exit Management shares the gray textured `.app-canvas` workspace
 * background used by every other admin module.
 */
export default function AdminExitManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="module-workspace">
      <ExitManagementSubnav />
      <div className="module-workspace-content">
        {children}
      </div>
    </div>
  );
}
