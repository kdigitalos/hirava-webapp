"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import type { AssetCondition } from "@/generated/prisma/enums";

type CategoryOption = { id: string; name: string; idPrefix: string };
type DeptOption = { id: string; name: string };
type VendorOption = { id: string; name: string };

const CONDITIONS: { value: AssetCondition; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
  { value: "POOR", label: "Poor" },
  { value: "USED", label: "Used" },
  { value: "REFURBISHED", label: "Refurbished" },
];

async function parseJsonError(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const j = JSON.parse(text) as { error?: string };
    if (j.error) return j.error;
  } catch {
    /* ignore */
  }
  return text.slice(0, 200) || `Request failed (${res.status})`;
}

function Opt() {
  return <span style={{ marginLeft: 4, fontSize: 11, fontWeight: 500, color: "var(--muted-2)" }}>(optional)</span>;
}

export function AddAssetPageClient() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropId = useId();
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [departments, setDepartments] = useState<DeptOption[]>([]);
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [newVendorName, setNewVendorName] = useState("");
  const [addingVendor, setAddingVendor] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [assetTag, setAssetTag] = useState("");
  const [name, setName] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<AssetCondition>("NEW");
  const [vendorId, setVendorId] = useState("");
  const [purchaseOrder, setPurchaseOrder] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchaseValue, setPurchaseValue] = useState("");
  const [usefulLifeMonths, setUsefulLifeMonths] = useState("36");
  const [warrantyEndDate, setWarrantyEndDate] = useState("");
  const [location, setLocation] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);

  const load = useCallback(async () => {
    setLoadErr(null);
    try {
      const [cRes, dRes, vRes] = await Promise.all([
        fetch("/api/asset-categories", { cache: "no-store", credentials: "include" }),
        fetch("/api/departments", { cache: "no-store", credentials: "include" }),
        fetch("/api/vendors", { cache: "no-store", credentials: "include" }),
      ]);
      if (!cRes.ok) {
        throw new Error(await parseJsonError(cRes));
      }
      if (!dRes.ok) {
        throw new Error(await parseJsonError(dRes));
      }
      if (!vRes.ok && vRes.status !== 404) {
        throw new Error(await parseJsonError(vRes));
      }
      if (vRes.ok) {
        setVendors((await vRes.json()) as VendorOption[]);
      } else {
        setVendors([]);
      }
      const cats = (await cRes.json()) as {
        id: string;
        name: string;
        idPrefix: string;
      }[];
      setCategories(cats.map((c) => ({ id: c.id, name: c.name, idPrefix: c.idPrefix })));
      setDepartments(
        (await dRes.json()) as { id: string; name: string }[],
      );
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : "Failed to load options");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addVendor = async () => {
    const n = newVendorName.trim();
    if (!n) {
      toast.error("Enter a vendor name");
      return;
    }
    setAddingVendor(true);
    try {
      const res = await fetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: n }),
      });
      if (!res.ok) {
        throw new Error(await parseJsonError(res));
      }
      const v = (await res.json()) as VendorOption;
      setVendors((prev) => [...prev, v].sort((a, b) => a.name.localeCompare(b.name)));
      setVendorId(v.id);
      setNewVendorName("");
      toast.success("Vendor added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add vendor");
    } finally {
      setAddingVendor(false);
    }
  };

  const onPickFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const next = [...photos];
    for (let i = 0; i < list.length; i += 1) {
      const f = list.item(i);
      if (f) next.push(f);
    }
    setPhotos(next.slice(0, 10));
  };

  const onDrop: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    setDragOver(false);
    onPickFiles(e.dataTransfer.files);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const fd = new FormData();
    fd.set("assetTag", assetTag.trim());
    fd.set("name", name.trim());
    fd.set("model", model.trim());
    fd.set("serialNumber", serialNumber.trim());
    fd.set("categoryId", categoryId);
    fd.set("condition", condition);
    fd.set("vendorId", vendorId);
    fd.set("purchaseOrder", purchaseOrder.trim());
    fd.set("invoiceNumber", invoiceNumber.trim());
    fd.set("purchaseDate", purchaseDate);
    fd.set("purchaseValue", purchaseValue.replace(/[,\s]/g, ""));
    if (Number(usefulLifeMonths) > 0) fd.set("usefulLifeMonths", String(Number(usefulLifeMonths)));
    fd.set("warrantyEndDate", warrantyEndDate);
    fd.set("location", location.trim());
    if (departmentId) {
      fd.set("departmentId", departmentId);
    }
    fd.set("notes", notes.trim());
    photos.forEach((p) => fd.append("photos", p));

    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        body: fd,
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(await parseJsonError(res));
      }
      toast.success("Asset saved");
      router.push("/Admin/AssetManagement/asset-categories");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const span2 = { gridColumn: "span 2" } as const;

  return (
    <div className="hv" data-page="assets">
      <div className="col">
        <div className="ph">
          <div>
            <h1>Add New Asset</h1>
            <p>Add a new asset to your inventory</p>
          </div>
          <div className="actions">
            <Link className="btn" href="/Admin/AssetManagement/asset-categories">
              <span aria-hidden>←</span> Back to Assets
            </Link>
          </div>
        </div>

        {loadErr ? <div className="info amber"><HvIcon name="alert" />{loadErr}</div> : null}

        <form onSubmit={submit} className="card">
          <div className="form" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
            <p className="sect" style={{ marginTop: 0 }}>Basic Information</p>
            <div className="f">
              <label htmlFor={`${dropId}-tag`}>Asset Tag <i>*</i></label>
              <input id={`${dropId}-tag`} className="input" required value={assetTag} onChange={(e) => setAssetTag(e.target.value)} placeholder="LAP-001" autoComplete="off" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-name`}>Asset Name <i>*</i></label>
              <input id={`${dropId}-name`} className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="MacBook Pro M2" autoComplete="off" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-cat`}>Category <i>*</i></label>
              <select id={`${dropId}-cat`} className="input" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.idPrefix})
                  </option>
                ))}
              </select>
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-model`}>Model <i>*</i></label>
              <input id={`${dropId}-model`} className="input" required value={model} onChange={(e) => setModel(e.target.value)} placeholder="MacBook Pro M2" autoComplete="off" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-serial`}>Serial Number <i>*</i></label>
              <input id={`${dropId}-serial`} className="input" required value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} placeholder="FVFXDS9URUEJKJSF" autoComplete="off" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-cond`}>Condition <i>*</i></label>
              <select id={`${dropId}-cond`} className="input" required value={condition} onChange={(e) => setCondition(e.target.value as AssetCondition)}>
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-loc`}>Location &amp; Assignment <i>*</i></label>
              <input id={`${dropId}-loc`} className="input" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-dept`}>Department</label>
              <select id={`${dropId}-dept`} className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <p className="sect">Purchase &amp; Financial Information</p>
            <div className="f" style={span2}>
              <label htmlFor={`${dropId}-vendor`}>Vendor<Opt /></label>
              <select id={`${dropId}-vendor`} className="input" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                <option value="">Select Vendor</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            {vendors.length === 0 ? (
              <div className="f full">
                <label htmlFor={`${dropId}-newvendor`}>Add your first vendor:</label>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <input
                    id={`${dropId}-newvendor`}
                    className="input"
                    style={{ flex: 1, minWidth: 200 }}
                    value={newVendorName}
                    onChange={(e) => setNewVendorName(e.target.value)}
                    placeholder="e.g. Apple Authorized Reseller"
                    autoComplete="off"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void addVendor();
                      }
                    }}
                  />
                  <button type="button" className="btn" disabled={addingVendor} style={addingVendor ? { opacity: 0.6 } : undefined} onClick={() => void addVendor()}>
                    <HvIcon name="plus" />{addingVendor ? "Adding…" : "Add vendor"}
                  </button>
                </div>
              </div>
            ) : null}
            <div className="f">
              <label htmlFor={`${dropId}-po`}>Purchase Order<Opt /></label>
              <input id={`${dropId}-po`} className="input" value={purchaseOrder} onChange={(e) => setPurchaseOrder(e.target.value)} placeholder="PO-2024-001" autoComplete="off" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-inv`}>Invoice Number<Opt /></label>
              <input id={`${dropId}-inv`} className="input" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="INV-2024-990" autoComplete="off" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-pdate`}>Purchase Date<Opt /></label>
              <input id={`${dropId}-pdate`} type="date" className="input" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} placeholder="Pick a date" />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-pval`}>Purchase Value (₹)<Opt /></label>
              <input
                id={`${dropId}-pval`}
                className="input"
                style={{ fontVariantNumeric: "tabular-nums" }}
                value={purchaseValue}
                onChange={(e) => setPurchaseValue(e.target.value)}
                placeholder="80,000"
                inputMode="decimal"
                autoComplete="off"
              />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-life`}>Useful Life<Opt /></label>
              <input
                id={`${dropId}-life`}
                className="input"
                style={{ fontVariantNumeric: "tabular-nums" }}
                value={usefulLifeMonths}
                onChange={(e) => setUsefulLifeMonths(e.target.value)}
                min={1}
                placeholder="36"
                inputMode="numeric"
                autoComplete="off"
              />
            </div>
            <div className="f">
              <label htmlFor={`${dropId}-warranty`}>Warranty End Date<Opt /></label>
              <input id={`${dropId}-warranty`} type="date" className="input" value={warrantyEndDate} onChange={(e) => setWarrantyEndDate(e.target.value)} placeholder="Pick a date" />
            </div>

            <p className="sect">Additional Information</p>
            <div className="f" style={span2}>
              <label htmlFor={`${dropId}-notes`}>Notes<Opt /></label>
              <textarea
                id={`${dropId}-notes`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Additional notes about the asset…."
              />
            </div>
            <div className="f" style={span2}>
              <label htmlFor={dropId}>Asset Photos</label>
              <span className="hint">Upload photos of the asset</span>
              <div
                id={dropId}
                role="presentation"
                className="file"
                style={{ cursor: "default", ...(dragOver ? { background: "#faf7ff", borderColor: "var(--purple)" } : null) }}
                onDragOver={(ev) => {
                  ev.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  multiple
                  onChange={(e) => onPickFiles(e.target.files)}
                />
                <span className="fi"><HvIcon name="upload" /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>Drag and drop photos here, or click to browse</b>
                  {photos.length > 0 ? <small>{photos.length} file(s) selected</small> : null}
                </div>
                <button type="button" className="btn sm" onClick={() => fileInputRef.current?.click()}>
                  Choose Files
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
            <Link className="btn" href="/Admin/AssetManagement/asset-categories">Cancel</Link>
            <button type="submit" className="btn primary" disabled={saving} style={saving ? { pointerEvents: "none", opacity: 0.7 } : undefined}>
              {saving ? "Saving…" : "Save Asset"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
