export type AssetManagementNavItem = {
  href: string;
  label: string;
};

export const assetManagementNav: AssetManagementNavItem[] = [
  {
    href: "/Admin/AssetManagement/asset-categories",
    label: "Asset Categories",
  },
  {
    href: "/Admin/AssetManagement/allocation-returns",
    label: "Allocation & Returns",
  },
  {
    href: "/Admin/AssetManagement/lost-damage-assets",
    label: "Lost/Damage Assets",
  },
];
