export const ASSET_CONDITION_OPTIONS = [
  { value: "NEW", label: "New" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
  { value: "POOR", label: "Poor" },
  { value: "USED", label: "Used" },
  { value: "REFURBISHED", label: "Refurbished" },
] as const;

export type AssetCondition = (typeof ASSET_CONDITION_OPTIONS)[number]["value"];

export type EmployeeAssetAssignment = {
  id: string;
  assignedAt: string;
  notes: string | null;
  asset: {
    id: string;
    assetTag: string;
    name: string;
    model: string | null;
    condition: AssetCondition;
    status: string;
    purchaseValue: string | null;
    category: string | null;
    notes: string;
  };
};

export type EmployeeAssetsResponse = {
  employee: {
    id: string;
    name: string;
    jobTitle: string;
    department: string | null;
    location: string;
    status: string;
    avatarPhoto: string | null;
  };
  assignments: EmployeeAssetAssignment[];
};

export type AddAssetDraft = {
  assetName: string;
  assetType: string;
  condition: AssetCondition;
  dateHandedToEmployee: string;
  originalPrice: string;
  displaySize: string;
  notes: string;
};

export function emptyAssetDraft(): AddAssetDraft {
  return {
    assetName: "",
    assetType: "",
    condition: "NEW",
    dateHandedToEmployee: new Date().toISOString().slice(0, 10),
    originalPrice: "",
    displaySize: "",
    notes: "",
  };
}
