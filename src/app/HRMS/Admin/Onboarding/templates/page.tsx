"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import { SectionTabs } from "../_components/hv-bits";
import css from "../_components/onboarding.module.css";
import {
  type TemplateItem,
  TemplateCard,
  templateToPreviewData,
} from "./_components/onboarding-template-card";
import { ImportOnboardingTemplateModal } from "./_components/import-onboarding-template-modal";
import { apiRowToTemplateItem } from "./_lib/onboarding-template-from-api";
import { TemplatePreviewModal } from "./_components/template-preview-modal";

const FAV_STORAGE = "hirava:onboarding-template-favorites";
const USE_TEMPLATE_GROUP_KEY = "hirava:pendingGroupTemplateId";

function loadFavoriteIds(): Set<string> {
  try {
    const raw = localStorage.getItem(FAV_STORAGE);
    if (!raw) return new Set();
    const a = JSON.parse(raw) as unknown;
    if (!Array.isArray(a)) return new Set();
    return new Set(a.filter((x): x is string => typeof x === "string"));
  } catch {
    return new Set();
  }
}


const sectionTabs = [
  { href: "/Admin/Onboarding/groups", label: "Groups" },
  { href: "/Admin/Onboarding/candidates", label: "Candidates" },
  { href: "/Admin/Onboarding/templates", label: "Template" },
] as const;

function OnboardingTemplatesContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const justCreated = searchParams.get("created") === "1";

  const [previewItem, setPreviewItem] = useState<TemplateItem | null>(null);
  const [apiTemplates, setApiTemplates] = useState<TemplateItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [importOpen, setImportOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all-categories");
  const [typeFilter, setTypeFilter] = useState("all-types");
  const [levelFilter, setLevelFilter] = useState("all-levels");
  const [refetchToken, setRefetchToken] = useState(0);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => new Set());
  const [favHydrated, setFavHydrated] = useState(false);

  const previewData = useMemo(
    () => (previewItem ? templateToPreviewData(previewItem) : null),
    [previewItem],
  );

  const openPreview = useCallback((item: TemplateItem) => {
    setPreviewItem(item);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewItem(null);
  }, []);

  const handleUseTemplate = useCallback(
    (item: TemplateItem) => {
      try {
        sessionStorage.setItem(USE_TEMPLATE_GROUP_KEY, item.id);
      } catch {
        /* ignore */
      }
      router.push("/Admin/Onboarding/groups/create");
    },
    [router],
  );

  const toggleFavorite = useCallback((item: TemplateItem) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  }, []);

  useEffect(() => {
    setFavoriteIds(loadFavoriteIds());
    setFavHydrated(true);
  }, []);

  useEffect(() => {
    if (!favHydrated) return;
    try {
      localStorage.setItem(FAV_STORAGE, JSON.stringify([...favoriteIds]));
    } catch {
      /* ignore */
    }
  }, [favoriteIds, favHydrated]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300);
    return () => window.clearTimeout(id);
  }, [searchQuery]);

  useEffect(() => {
    let cancelled = false;
    setLoadingList(true);
    (async () => {
      const params = new URLSearchParams();
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (categoryFilter !== "all-categories") params.set("category", categoryFilter);
      if (typeFilter !== "all-types") params.set("type", typeFilter);
      if (levelFilter !== "all-levels") params.set("level", levelFilter);
      const qs = params.toString();
      const url = qs ? `/api/onboarding-templates?${qs}` : "/api/onboarding-templates";
      try {
        const res = await fetch(url, {
          cache: "no-store",
          credentials: "include",
        });
        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
          const msg =
            errBody?.error?.trim() ||
            (res.status === 401
              ? "Sign in to load saved templates."
              : `Could not load saved templates (${res.status}).`);
          throw new Error(msg);
        }
        const rows = (await res.json()) as {
          id: string;
          name: string;
          stagesJson: unknown;
        }[];
        if (cancelled) return;
        setApiTemplates(
          Array.isArray(rows) ? rows.map((r) => apiRowToTemplateItem(r)) : [],
        );
        setLoadError(null);
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : "Could not load saved templates.");
          setApiTemplates([]);
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, categoryFilter, typeFilter, levelFilter, refetchToken]);

  useEffect(() => {
    if (!justCreated) return;
    const id = window.setTimeout(() => {
      router.replace("/Admin/Onboarding/templates", { scroll: false });
    }, 6000);
    return () => window.clearTimeout(id);
  }, [justCreated, router]);

  const filteredTemplates = useMemo(() => {
    if (!favoritesOnly) return apiTemplates;
    return apiTemplates.filter((t) => favoriteIds.has(t.id));
  }, [apiTemplates, favoritesOnly, favoriteIds]);

  return (
    <div className="hv" data-page="onboarding">
      <ImportOnboardingTemplateModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => {
          toast.success("Template created successfully");
          setRefetchToken((n) => n + 1);
        }}
      />
      <TemplatePreviewModal
        open={previewItem != null}
        data={previewData}
        onClose={closePreview}
        onUseTemplate={
          previewItem ? () => handleUseTemplate(previewItem) : undefined
        }
        onCloneCustomize={() => router.push("/Admin/Onboarding/templates/create")}
      />
      <div className="ph">
        <SectionTabs pathname={pathname} tabs={sectionTabs} />
        <div className="actions">
          <button type="button" className="btn" onClick={() => setImportOpen(true)}>
            <HvIcon name="upload" />
            Import Template
          </button>
          <Link href="/Admin/Onboarding/templates/create" className="btn primary">
            <HvIcon name="plus" />
            Create Template
          </Link>
        </div>
      </div>

      {justCreated ? (
        <div className="info green" role="status">
          <HvIcon name="check" />
          <span><b>Template saved.</b> It appears in the grid below.</span>
        </div>
      ) : null}

      {loadError ? (
        <div className="info amber" role="alert"><HvIcon name="alert" />{loadError}</div>
      ) : null}

      <section className="card flush" aria-label="Search and filters" style={{ overflow: "visible" }}>
        <div className="toolbar">
          <div style={{ marginRight: 4 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Templates</h3>
            <small style={{ color: "var(--muted)", fontSize: 12 }}>
              {loadingList ? "Loading…" : `${filteredTemplates.length} of ${apiTemplates.length}`}
            </small>
          </div>
          <div className="in-ico" style={{ flex: "1 1 220px" }}>
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search templates"
            />
          </div>
          <select className="input" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category">
            <option value="all-categories">All Categories</option>
            <option value="Engineering">Engineering</option>
            <option value="Sales">Sales</option>
            <option value="General">General</option>
          </select>
          <select className="input" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by type">
            <option value="all-types">All Types</option>
            <option value="role-based">Role-based</option>
            <option value="remote">Remote</option>
            <option value="leadership">Leadership</option>
          </select>
          <select className="input" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} aria-label="Filter by level">
            <option value="all-levels">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            className={favoritesOnly ? "btn ok" : "btn"}
            style={favoritesOnly ? { color: "var(--amber)", background: "var(--amber-bg)", borderColor: "#fde68a" } : undefined}
            aria-pressed={favoritesOnly}
            aria-label="Show favorites only"
          >
            <span style={{ color: "#f59e0b" }}><HvIcon name="star" /></span>
            Favorites
          </button>
        </div>
      </section>

      {loadingList ? (
        <div className="empty"><HvIcon name="clock" />Loading templates…</div>
      ) : null}

      {filteredTemplates.length === 0 && !loadingList ? (
        <div className="empty">
          <HvIcon name="file" />
          {apiTemplates.length === 0
            ? "No onboarding templates yet. Create one or import JSON."
            : "No templates match your filters."}
        </div>
      ) : (
        <div className={css.tplGrid}>
          {filteredTemplates.map((t) => (
            <TemplateCard
              key={t.id}
              item={t}
              onPreview={openPreview}
              onUseTemplate={handleUseTemplate}
              isFavorite={favoriteIds.has(t.id)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OnboardingTemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="hv" data-page="onboarding">
          <div className="empty"><HvIcon name="clock" />Loading templates…</div>
        </div>
      }
    >
      <OnboardingTemplatesContent />
    </Suspense>
  );
}
