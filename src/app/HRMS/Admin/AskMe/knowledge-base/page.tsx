"use client";

// Knowledge base - prototype new screens/ask-me.html language: ph + action, search/category card paired with
// popular articles, FAQ accordion and article list as cards, editors as `.modal` (HvDialog).
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import type { KnowledgeBaseArticleTag } from "@/generated/prisma/client";
import { isEmployeeAskMePortal } from "@/lib/ask-me-base";

import s from "../_components/ask-me.module.css";

type Article = {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  tag: KnowledgeBaseArticleTag;
  category?: string;
  tags?: string[];
  views: number;
  helpful: number;
  updated: string;
  readTimeMinutes: number;
  isPublished?: boolean;
};

type Faq = {
  id: string;
  question: string;
  answer: string;
  isPublished: boolean;
  sortOrder: number;
};

type FaqForm = {
  question: string;
  answer: string;
  isPublished: boolean;
  sortOrder: number;
};

function emptyFaqForm(): FaqForm {
  return { question: "", answer: "", isPublished: true, sortOrder: 0 };
}

type ArticleForm = {
  title: string;
  excerpt: string;
  content: string;
  tag: KnowledgeBaseArticleTag;
  category: string;
  tags: string;
  readTimeMinutes: number;
  isPublished: boolean;
};

const CATEGORIES: { label: string; sub: string; tag: KnowledgeBaseArticleTag; icon: string; tone: string }[] = [
  { label: "HR Queries", sub: "Policies & procedures", tag: "HR", icon: "users", tone: "" },
  { label: "Payroll", sub: "Salary & reimbursements", tag: "PAYROLL", icon: "wallet", tone: "ic-green" },
  { label: "Leave Management", sub: "Apply & track leaves", tag: "LEAVE", icon: "cal", tone: "ic-blue" },
  { label: "IT Support", sub: "Technical assistance", tag: "IT", icon: "grid", tone: "ic-amber" },
];

/** Prototype chip tone per article tag. */
const TAG_STYLES: Record<KnowledgeBaseArticleTag, string> = {
  HR: "",
  PAYROLL: "green",
  LEAVE: "teal",
  IT: "amber",
  POLICY: "red",
  FINANCE: "blue",
  GENERAL: "grey",
};

const ALL_TAGS: KnowledgeBaseArticleTag[] = ["HR", "PAYROLL", "IT", "LEAVE", "POLICY", "FINANCE", "GENERAL"];

function tagLabel(tag: KnowledgeBaseArticleTag): string {
  if (tag === "IT") return "IT";
  return tag.charAt(0) + tag.slice(1).toLowerCase();
}

function emptyForm(): ArticleForm {
  return { title: "", excerpt: "", content: "", tag: "GENERAL", category: "", tags: "", readTimeMinutes: 3, isPublished: true };
}

export default function AskMeKnowledgeBasePage() {
  const pathname = usePathname();
  const isEmployeePortal = isEmployeeAskMePortal(pathname);

  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<KnowledgeBaseArticleTag | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Article | null>(null);
  const [form, setForm] = useState<ArticleForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [showComposer, setShowComposer] = useState(false);

  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [showFaqEditor, setShowFaqEditor] = useState(false);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);
  const [faqForm, setFaqForm] = useState<FaqForm>(emptyFaqForm);
  const [savingFaq, setSavingFaq] = useState(false);

  const reloadFaqs = useCallback(() => {
    const url = isEmployeePortal
      ? "/api/ask-me/faqs"
      : "/api/ask-me/faqs?includeDraft=1";
    return fetch(url, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json() as Promise<{ faqs: Faq[] }>;
      })
      .then((data) => setFaqs(data.faqs ?? []))
      .catch(() => setFaqs([]));
  }, [isEmployeePortal]);

  useEffect(() => {
    void reloadFaqs();
  }, [reloadFaqs]);

  const reload = useCallback(() => {
    const params = new URLSearchParams({ limit: "200", includeDraft: "1", includeContent: "1" });
    if (search.trim()) params.set("search", search.trim());
    if (activeTag) params.set("tag", activeTag);

    return fetch(`/api/ask-me/knowledge-base?${params.toString()}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json() as Promise<{ articles: Article[] }>;
      })
      .then((data) => {
        setArticles(data.articles ?? []);
        setLoadError(null);
      })
      .catch(() => {
        setArticles([]);
        setLoadError("Could not load knowledge base articles.");
      });
  }, [search, activeTag]);

  useEffect(() => {
    let cancelled = false;
    void reload().then(() => {
      if (cancelled) return;
    });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const popularArticles = useMemo(() => articles.slice().sort((a, b) => b.views - a.views).slice(0, 3), [articles]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowComposer(true);
  };

  const openEdit = (article: Article) => {
    setEditing(article);
    setForm({
      title: article.title,
      excerpt: article.excerpt,
      content: article.content ?? article.excerpt,
      tag: article.tag,
      category: article.category ?? "",
      tags: (article.tags ?? []).join(", "),
      readTimeMinutes: article.readTimeMinutes,
      isPublished: Boolean(article.isPublished),
    });
    setShowComposer(true);
  };

  const closeComposer = () => {
    if (saving) return;
    setShowComposer(false);
  };

  const submitComposer = async () => {
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        tag: form.tag,
        category: form.category.trim(),
        tags: form.tags,
        readTimeMinutes: form.readTimeMinutes,
        isPublished: form.isPublished,
      };
      const url = editing ? `/api/ask-me/knowledge-base/${encodeURIComponent(editing.id)}` : "/api/ask-me/knowledge-base";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? "Failed to save article");
      }
      setShowComposer(false);
      await reload();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save article";
      window.alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const openCreateFaq = () => {
    setEditingFaq(null);
    setFaqForm({ ...emptyFaqForm(), sortOrder: faqs.length });
    setShowFaqEditor(true);
  };

  const openEditFaq = (faq: Faq) => {
    setEditingFaq(faq);
    setFaqForm({
      question: faq.question,
      answer: faq.answer,
      isPublished: faq.isPublished,
      sortOrder: faq.sortOrder,
    });
    setShowFaqEditor(true);
  };

  const closeFaqEditor = () => {
    if (savingFaq) return;
    setShowFaqEditor(false);
  };

  const submitFaq = async () => {
    if (!faqForm.question.trim() || !faqForm.answer.trim()) {
      window.alert("Question and answer are required.");
      return;
    }
    setSavingFaq(true);
    try {
      const payload = {
        question: faqForm.question.trim(),
        answer: faqForm.answer.trim(),
        isPublished: faqForm.isPublished,
        sortOrder: faqForm.sortOrder,
      };
      const url = editingFaq
        ? `/api/ask-me/faqs/${encodeURIComponent(editingFaq.id)}`
        : "/api/ask-me/faqs";
      const method = editingFaq ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? "Failed to save FAQ");
      }
      setShowFaqEditor(false);
      await reloadFaqs();
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Failed to save FAQ");
    } finally {
      setSavingFaq(false);
    }
  };

  const removeFaq = async (faq: Faq) => {
    if (!window.confirm(`Delete FAQ "${faq.question}"?`)) return;
    const res = await fetch(`/api/ask-me/faqs/${encodeURIComponent(faq.id)}`, { method: "DELETE" });
    if (res.status !== 204) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      window.alert(j?.error ?? "Failed to delete FAQ");
      return;
    }
    if (openFaqId === faq.id) setOpenFaqId(null);
    await reloadFaqs();
  };

  const removeArticle = async (article: Article) => {
    if (!window.confirm(`Delete "${article.title}"?`)) return;
    const res = await fetch(`/api/ask-me/knowledge-base/${encodeURIComponent(article.id)}`, { method: "DELETE" });
    if (res.status !== 204) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      window.alert(j?.error ?? "Failed to delete article");
      return;
    }
    await reload();
  };

  return (
    <>
      {!isEmployeePortal ? (
        <div className="ph">
          <div>
            <h1>Knowledge Base</h1>
            <p>Find answers to your questions</p>
          </div>
          <div className="actions">
            <button type="button" className="btn primary" onClick={openCreate}>
              <HvIcon name="plus" />New Article
            </button>
          </div>
        </div>
      ) : (
        <h1 className="sr-only">FAQ&apos;s</h1>
      )}

      <div className="grid g12">
        <section className="card s8">
          <div className="ch"><h3>How can we help you?</h3></div>
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              type="text"
              placeholder="Search for articles, FAQs, policies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <p className="qa-h" style={{ margin: "18px 0 10px" }}>Browse by Category</p>
          <div className={s.cats}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.label}
                type="button"
                onClick={() => setActiveTag(activeTag === cat.tag ? null : cat.tag)}
                className={activeTag === cat.tag ? `${s.cat} ${s.on}` : s.cat}
                aria-pressed={activeTag === cat.tag}
              >
                <span className={`sq ${cat.tone}`.trim()}><HvIcon name={cat.icon} /></span>
                <span style={{ minWidth: 0 }}>
                  <b>{cat.label}</b>
                  <small>{cat.sub}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="card s4">
          <div className="ch"><h3>Popular Articles</h3></div>
          {popularArticles.length === 0 ? <div className="empty"><HvIcon name="file" />No articles yet.</div> : null}
          <div className="list">
            {popularArticles.map((a, i) => (
              <div key={a.id} className="li">
                <span className={s.rank}>{i + 1}</span>
                <div className="t">
                  <b>{a.title}</b>
                  <small>{a.views.toLocaleString()} views</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {loadError ? <div className="info amber"><HvIcon name="alert" />{loadError}</div> : null}

      <section className="card flush">
        <div className="ch" style={{ paddingBottom: 14, marginBottom: 0, borderBottom: "1px solid var(--line)" }}>
          <h3>Frequently Asked Questions</h3>
          {!isEmployeePortal ? (
            <div className="r">
              <button type="button" className="btn sm primary" onClick={openCreateFaq}>
                + Add FAQ
              </button>
            </div>
          ) : null}
        </div>
        {faqs.length === 0 ? (
          <div style={{ padding: "14px 20px 20px" }}>
            <div className="empty">
              <HvIcon name="help" />
              {isEmployeePortal
                ? "No FAQs available yet."
                : "No FAQs yet. Click “+ Add FAQ” to create one."}
            </div>
          </div>
        ) : (
          <div>
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className={s.faq}>
                  <button
                    type="button"
                    className={s.faqQ}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                  >
                    {faq.question}
                    {!faq.isPublished ? <span className="chip amber">Draft</span> : null}
                    <HvIcon name="down" />
                  </button>
                  {isOpen ? (
                    <div className={s.faqA}>
                      <p>{faq.answer}</p>
                      {!isEmployeePortal ? (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="btn sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditFaq(faq);
                            }}
                          >
                            <HvIcon name="edit" />Edit
                          </button>
                          <button
                            type="button"
                            className="btn sm no"
                            onClick={(e) => {
                              e.stopPropagation();
                              void removeFaq(faq);
                            }}
                          >
                            <HvIcon name="trash" />Delete
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card flush">
        <div className="ch" style={{ paddingBottom: 14, marginBottom: 0, borderBottom: "1px solid var(--line)" }}>
          <h3>All Articles</h3>
          {activeTag ? (
            <div className="r">
              <button type="button" className="btn link" onClick={() => setActiveTag(null)}>Clear filter ×</button>
            </div>
          ) : null}
        </div>

        {articles.length === 0 ? (
          <div style={{ padding: "14px 20px 20px" }}>
            <div className="empty"><HvIcon name="file" />No articles match your search.</div>
          </div>
        ) : (
          <div className="list" style={{ padding: "6px 14px 10px" }}>
            {articles.map((article) => (
              <div key={article.id} className="li" style={{ alignItems: "flex-start" }}>
                <span className="sq"><HvIcon name="file" /></span>
                <div className="t">
                  <b style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {article.title}
                    {article.isPublished === false ? <span className="chip amber">Draft</span> : null}
                  </b>
                  <small style={{ whiteSpace: "normal" }}>{article.excerpt}</small>
                  <span className={s.meta} style={{ marginTop: 6 }}>
                    <span>{article.views.toLocaleString()} views</span>
                    <span>{article.helpful.toLocaleString()} helpful</span>
                    <span>Updated {article.updated}</span>
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "none" }}>
                  <span className={`chip ${TAG_STYLES[article.tag]}`}>{tagLabel(article.tag)}</span>
                  {!isEmployeePortal ? (
                    <>
                      <button type="button" className="btn sm" onClick={() => openEdit(article)}>Edit</button>
                      <button type="button" className="btn sm no" onClick={() => void removeArticle(article)}>Delete</button>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {!isEmployeePortal && showFaqEditor ? (
        <HvDialog
          page="ask-me"
          icon="help"
          titleId="faq-editor-title"
          title={editingFaq ? "Edit FAQ" : "New FAQ"}
          onClose={closeFaqEditor}
          footer={
            <>
              <button type="button" className="btn" onClick={closeFaqEditor}>
                Cancel
              </button>
              <button type="button" className="btn primary" disabled={savingFaq} onClick={() => void submitFaq()}>
                {savingFaq ? "Saving..." : editingFaq ? "Save Changes" : "Create FAQ"}
              </button>
            </>
          }
        >
          <div className="form">
            <div className="f full">
              <input
                className="input"
                aria-label="Question"
                value={faqForm.question}
                onChange={(e) => setFaqForm((f) => ({ ...f, question: e.target.value }))}
                placeholder="Question"
              />
            </div>
            <div className="f full">
              <textarea
                aria-label="Answer"
                value={faqForm.answer}
                onChange={(e) => setFaqForm((f) => ({ ...f, answer: e.target.value }))}
                placeholder="Answer"
                rows={5}
              />
            </div>
            <div className="f">
              <input
                className="input"
                aria-label="Sort order"
                type="number"
                min={0}
                value={faqForm.sortOrder}
                onChange={(e) => setFaqForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                placeholder="Sort order"
              />
            </div>
            <label className="f" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                className="chk"
                checked={faqForm.isPublished}
                onChange={(e) => setFaqForm((f) => ({ ...f, isPublished: e.target.checked }))}
              />
              <span style={{ fontSize: 12.5 }}>Published</span>
            </label>
          </div>
        </HvDialog>
      ) : null}

      {!isEmployeePortal && showComposer ? (
        <HvDialog
          page="ask-me"
          icon="file"
          wide
          titleId="article-composer-title"
          title={editing ? "Edit Article" : "New Article"}
          onClose={closeComposer}
          footer={
            <>
              <button type="button" className="btn" onClick={closeComposer}>Cancel</button>
              <button type="button" className="btn primary" disabled={saving} onClick={() => void submitComposer()}>
                {saving ? "Saving..." : editing ? "Save Changes" : "Create Article"}
              </button>
            </>
          }
        >
          <div className="form three">
            <div className="f full">
              <input className="input" aria-label="Title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Title" />
            </div>
            <div className="f full">
              <textarea aria-label="Excerpt" value={form.excerpt} onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))} placeholder="Excerpt" rows={2} />
            </div>
            <div className="f full">
              <textarea aria-label="Full content" value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} placeholder="Full content" rows={6} />
            </div>
            <div className="f">
              <input className="input" aria-label="Category" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Category (e.g. IT - Network)" />
            </div>
            <div className="f" style={{ gridColumn: "span 2" }}>
              <input className="input" aria-label="Tags" value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} placeholder="Tags (comma separated, e.g. VPN, Network)" />
            </div>
            <div className="f">
              <select className="input" aria-label="Tag" value={form.tag} onChange={(e) => setForm((f) => ({ ...f, tag: e.target.value as KnowledgeBaseArticleTag }))}>
                {ALL_TAGS.map((tag) => <option key={tag} value={tag}>{tagLabel(tag)}</option>)}
              </select>
            </div>
            <div className="f">
              <input className="input" aria-label="Read time (mins)" type="number" min={1} max={120} value={form.readTimeMinutes} onChange={(e) => setForm((f) => ({ ...f, readTimeMinutes: Number(e.target.value) }))} placeholder="Read time (mins)" />
            </div>
            <label className="f" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <input type="checkbox" className="chk" checked={form.isPublished} onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))} />
              <span style={{ fontSize: 12.5 }}>Published</span>
            </label>
          </div>
        </HvDialog>
      ) : null}
    </>
  );
}
