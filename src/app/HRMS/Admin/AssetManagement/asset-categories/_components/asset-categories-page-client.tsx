"use client";

// Asset Categories. Markup and classes follow the approved prototype (new screens/assets.html, "cat" panel);
// data, API calls, toasts and the add-category flow are unchanged.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/lib/toast";

import { usePagination } from "@/app/components/shell-table-pagination";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { HvPager } from "../../_components/hv-pager";

type AssetCategoryDto = {
  id: string;
  name: string;
  idPrefix: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  assetCount: number;
};

type AssetInventoryRow = {
  id: string;
  assetTag: string;
  name: string;
  model: string | null;
  serialNumber: string | null;
  category: string | null;
  status: string;
  assignedTo: string | null;
  location: string;
  warranty: string | null;
  bookValue: string | null;
};

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    AVAILABLE: "Available",
    ALLOCATED: "Allocated",
    IN_REPAIR: "In repair",
    RETIRED: "Retired",
    LOST: "Lost",
    DISPOSED: "Disposed",
  };
  return map[status] ?? status;
}

const CATEGORY_TONES = ["", "ic-blue", "ic-teal", "ic-amber"];

function statusChip(status: string): string {
  const map: Record<string, string> = {
    AVAILABLE: "chip green dot",
    ALLOCATED: "chip dot",
    IN_REPAIR: "chip amber dot",
    LOST: "chip red dot",
  };
  return map[status] ?? "chip grey dot";
}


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

async function fetchCategories(): Promise<AssetCategoryDto[]> {
  const res = await fetch("/api/asset-categories", {
    cache: "no-store",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(await parseJsonError(res));
  }
  return res.json() as Promise<AssetCategoryDto[]>;
}

async function fetchInventory(): Promise<AssetInventoryRow[]> {
  const res = await fetch("/api/assets", {
    cache: "no-store",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(await parseJsonError(res));
  }
  return res.json() as Promise<AssetInventoryRow[]>;
}

export function AssetCategoriesPageClient() {
  const [categories, setCategories] = useState<AssetCategoryDto[]>([]);
  const [inventory, setInventory] = useState<AssetInventoryRow[]>([]);
  const [invLoading, setInvLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", idPrefix: "", description: "" });

  const pager = usePagination(inventory, 10);

  const load = useCallback(async () => {
    setLoading(true);
    setInvLoading(true);
    try {
      const [data, inv] = await Promise.all([fetchCategories(), fetchInventory()]);
      setCategories(data);
      setInventory(inv);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load categories");
      setCategories([]);
      setInventory([]);
    } finally {
      setLoading(false);
      setInvLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeModal = () => {
    setModalOpen(false);
    setForm({ name: "", idPrefix: "", description: "" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/asset-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: form.name.trim(),
          idPrefix: form.idPrefix.trim(),
          description: form.description.trim(),
        }),
      });
      if (!res.ok) {
        throw new Error(await parseJsonError(res));
      }
      const created = (await res.json()) as AssetCategoryDto;
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
      );
      toast.success("Asset category created successfully");
      closeModal();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hv" data-page="assets">
      <div className="col">
        <div className="ph">
          <div><h1>Asset Categories</h1></div>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => setModalOpen(true)}>
              + Add Category
            </button>
          </div>
        </div>

        {loading ? (
          <div className="empty"><HvIcon name="clock" />Loading categories…</div>
        ) : categories.length === 0 ? (
          <div className="empty">
            <HvIcon name="layers" />
            <span>No categories yet. Use <strong>+ Add Category</strong> to create one.</span>
          </div>
        ) : (
          <div className="cats">
            {categories.map((c, index) => (
              <div key={c.id} className="card lift cat">
                <span className={`sq ${CATEGORY_TONES[index % CATEGORY_TONES.length]}`.trim()}><HvIcon name="layers" /></span>
                <b>{c.name}</b>
                <p>{c.description}</p>
                <div className="ft">
                  <span className="tag">Prefix {c.idPrefix}</span>
                  <span><span className="n"><CountUp value={c.assetCount} /></span> assets</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <section className="card flush">
          <div className="ch">
            <h3>Asset Inventory</h3>
            <div className="r">
              <Link className="btn sm" href="/Admin/AssetManagement/add-asset">+ Add Assets</Link>
            </div>
          </div>
          <div className="tw" style={{ marginTop: 14 }}>
            <table style={{ minWidth: 960 }}>
              <thead>
                <tr>
                  <th>Tag</th>
                  <th>Asset Name / Model</th>
                  <th>Serial</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Location</th>
                  <th>Warranty</th>
                  <th>Book Value</th>
                </tr>
              </thead>
              <tbody>
                {invLoading ? (
                  <tr><td colSpan={9}><div className="empty"><HvIcon name="clock" />Loading assets…</div></td></tr>
                ) : inventory.length === 0 ? (
                  <tr><td colSpan={9}><div className="empty"><HvIcon name="package" /><span>No assets yet. Use <strong>+ Add Assets</strong> to add one.</span></div></td></tr>
                ) : (
                  pager.pageItems.map((row) => (
                    <tr key={row.id}>
                      <td><b>{row.assetTag}</b></td>
                      <td>
                        {row.name}
                        {row.model ? <><br /><small style={{ color: "var(--muted)" }}>{row.model}</small></> : null}
                      </td>
                      <td>{row.serialNumber ?? "—"}</td>
                      <td>{row.category ?? "—"}</td>
                      <td><span className={statusChip(row.status)}>{statusLabel(row.status)}</span></td>
                      <td>{row.assignedTo ?? "—"}</td>
                      <td>{row.location}</td>
                      <td>{row.warranty ?? "—"}</td>
                      <td>{row.bookValue ?? "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {inventory.length > 0 ? (
            <HvPager
              page={pager.page}
              pageCount={pager.pageCount}
              total={pager.total}
              rangeStart={pager.rangeStart}
              rangeEnd={pager.rangeEnd}
              onPageChange={pager.setPage}
              itemLabel="asset"
            />
          ) : null}
        </section>
      </div>

      {modalOpen ? (
        <>
          <div className="scrim open" role="presentation" onClick={closeModal} />
          <form
            className="modal open"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-category-title"
            onSubmit={submit}
          >
            <div className="dh">
              <span className="sq"><HvIcon name="layers" /></span>
              <div>
                <h3 id="add-category-title">Add New Category</h3>
                <p>Create a new asset category with unique identifier prefix</p>
              </div>
              <button type="button" className="ibtn x" onClick={closeModal} aria-label="Close"><HvIcon name="x" /></button>
            </div>
            <div className="db">
              <div className="form">
                <div className="f">
                  <label htmlFor="cat-name">Category Name <i>*</i></label>
                  <input
                    id="cat-name"
                    className="input"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Laptops"
                    autoComplete="off"
                  />
                </div>
                <div className="f">
                  <label htmlFor="cat-prefix">ID Prefix <i>*</i></label>
                  <input
                    id="cat-prefix"
                    className="input"
                    required
                    value={form.idPrefix}
                    onChange={(e) => setForm((f) => ({ ...f, idPrefix: e.target.value.toUpperCase() }))}
                    placeholder="e.g. LAP"
                    maxLength={32}
                    autoComplete="off"
                  />
                </div>
                <div className="f full">
                  <label htmlFor="cat-desc">Description <i>*</i></label>
                  <textarea
                    id="cat-desc"
                    required
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    rows={4}
                    placeholder="Short description for this category"
                  />
                </div>
              </div>
            </div>
            <div className="df">
              <button type="submit" className="btn primary" disabled={submitting} style={submitting ? { opacity: 0.7, pointerEvents: "none" } : undefined}>
                {submitting ? "Saving…" : "Submit"}
              </button>
            </div>
          </form>
        </>
      ) : null}
    </div>
  );
}
