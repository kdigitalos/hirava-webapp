import { AssetManagementSubnav } from "./_components/asset-management-subnav";

export default function AdminAssetManagementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="module-workspace">
      <AssetManagementSubnav />
      <div className="module-workspace-content">{children}</div>
    </div>
  );
}
