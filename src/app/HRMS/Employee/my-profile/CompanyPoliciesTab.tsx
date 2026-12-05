"use client";

import { useEffect, useMemo, useState } from "react";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";

import type { Policy, PolicyCategory } from "./profile-view-model";

type Props = {
  allPolicies: Policy[];
  recentlyViewedPolicies: Policy[];
};

type CategoryFilter = "All" | PolicyCategory;
type SortKey = "newest" | "oldest" | "az";

const CATEGORIES: CategoryFilter[] = ["All", "HR", "IT", "Legal", "Finance"];
const SORT_LABEL: Record<SortKey, string> = {
  newest: "Newest First",
  oldest: "Oldest First",
  az: "A → Z",
};

export function CompanyPoliciesTab({ allPolicies, recentlyViewedPolicies }: Props) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [sort, setSort] = useState<SortKey>("newest");
  const [selected, setSelected] = useState<Policy | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    recentlyViewedPolicies.map((p) => p.id),
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = allPolicies;
    if (category !== "All") list = list.filter((p) => p.category === category);
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    if (sort === "az") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sort === "oldest") {
      list = [...list].slice().reverse();
    }
    return list;
  }, [allPolicies, category, search, sort]);

  const recentlyViewed = useMemo(() => {
    const byId = new Map(allPolicies.map((p) => [p.id, p]));
    return recentIds
      .map((id) => byId.get(id))
      .filter((p): p is Policy => Boolean(p));
  }, [allPolicies, recentIds]);

  function openPolicy(policy: Policy) {
    setSelected(policy);
    setRecentIds((prev) => {
      const next = [policy.id, ...prev.filter((id) => id !== policy.id)];
      return next.slice(0, 4);
    });
  }

  return (
    <>
      <section className="card flush">
        <div className="ch">
          <h3>Company Policies</h3>
        </div>
        {/* Search + filters */}
        <div className="toolbar">
          <div className={`in-ico ${css.search}`}>
            <HvIcon name="search" />
            <input
              type="text"
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search policies..."
              aria-label="Search policies"
            />
          </div>
          <Dropdown
            label="Category"
            value={category}
            options={CATEGORIES.map((c) => ({ value: c, label: c === "All" ? "All Categories" : c }))}
            onChange={(v) => setCategory(v as CategoryFilter)}
          />
          <Dropdown
            label="Sort"
            value={sort}
            options={(Object.keys(SORT_LABEL) as SortKey[]).map((k) => ({ value: k, label: SORT_LABEL[k] }))}
            onChange={(v) => setSort(v as SortKey)}
          />
        </div>
      </section>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="card">
          <div className="ch"><h3>Recently Viewed</h3></div>
          <div className={css.policyGrid}>
            {recentlyViewed.map((policy) => (
              <PolicyCard key={`recent-${policy.id}`} policy={policy} onView={openPolicy} />
            ))}
          </div>
        </section>
      )}

      {/* All Policies */}
      <section className="card">
        <div className="ch">
          <h3>All Policies</h3>
          <div className="r"><span className="chip grey">{filtered.length} of {allPolicies.length}</span></div>
        </div>
        {filtered.length === 0 ? (
          <div className="empty"><HvIcon name="search" />No policies match your filters.</div>
        ) : (
          <div className={css.policyGrid}>
            {filtered.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} onView={openPolicy} />
            ))}
          </div>
        )}
      </section>

      <ViewPolicyModal policy={selected} onClose={() => setSelected(null)} />
    </>
  );
}

// ── Subcomponents ────────────────────────────────────────────────────────────

function CategoryPill({ category }: { category: PolicyCategory }) {
  const tone =
    category === "HR"
      ? "teal"
      : category === "IT"
        ? "red"
        : category === "Legal"
          ? "amber"
          : "blue";
  return <span className={`chip ${tone}`}>{category}</span>;
}

function PolicyCard({ policy, onView }: { policy: Policy; onView: (p: Policy) => void }) {
  return (
    <article className={css.policy}>
      <div className={css.policyTop}>
        <CategoryPill category={policy.category} />
        {policy.acknowledged ? (
          <span className={css.ack} title="Acknowledged"><HvIcon name="check" /></span>
        ) : null}
      </div>
      <b className={css.policyTitle}>{policy.title}</b>
      <p className={css.policyText}>{policy.description}</p>
      <div className="skills">
        {policy.tags.map((tag) => (
          <span key={tag} className="tag">{tag}</span>
        ))}
      </div>
      <div className={css.policyFoot}>
        <span className={css.policyDate}><HvIcon name="cal" />Updated {policy.updatedDate}</span>
        <button type="button" className="btn sm primary" onClick={() => onView(policy)}>
          View Policy
        </button>
      </div>
    </article>
  );
}

function ViewPolicyModal({ policy, onClose }: { policy: Policy | null; onClose: () => void }) {
  useEffect(() => {
    if (!policy) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [policy, onClose]);

  if (!policy) return null;

  return (
    <HvDialog
      page="self-service"
      wide
      icon="file"
      title={policy.title}
      titleId="view-policy-title"
      sub={`Updated ${policy.updatedDate}`}
      onClose={onClose}
      footer={<button type="button" className="btn primary" onClick={onClose}>Close</button>}
    >
      <div className="skills">
        <CategoryPill category={policy.category} />
        {policy.tags.map((tag) => (
          <span key={tag} className="tag">{tag}</span>
        ))}
      </div>
      <p className="sect" style={{ marginTop: 16 }}>Summary</p>
      <p className={css.prose}>{policy.description}</p>
      {policy.content ? (
        <>
          <p className="sect" style={{ marginTop: 16 }}>Full Policy</p>
          <p className={`${css.prose} ${css.pre}`}>{policy.content}</p>
        </>
      ) : (
        <div className="empty" style={{ marginTop: 16 }}><HvIcon name="file" />No additional content provided.</div>
      )}
    </HvDialog>
  );
}

function Dropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (v: string) => void;
}) {
  return (
    <select
      className="input"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
