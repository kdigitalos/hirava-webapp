"use client";

// Employee FAQ'S / knowledge base - prototype new screens/ask-me.html language: ph, kpis strip, articles card
// with search + category pill tabs in the toolbar and an auto-fit article grid, then a pair of ranked lists.
import { useEffect, useMemo, useState } from "react";

import { HvDialog, HvTabs } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import s from "@/app/Admin/AskMe/_components/ask-me.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────

type Article = {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  views: number;
  helpful: number;
  readTime: string;
};

type ApiArticle = {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  category?: string;
  tags?: string[];
  views: number;
  helpful: number;
  readTimeMinutes: number;
};

const ALL = "All categories";

// ── Article modal ─────────────────────────────────────────────────────────────

function ArticleModal({ article, onClose }: { article: Article; onClose: () => void }) {
  return (
    <HvDialog
      page="ask-me"
      icon="file"
      wide
      titleId="kb-article-title"
      title={article.title}
      sub={
        <span className={s.meta}>
          {article.category ? <span className="tag">{article.category}</span> : null}
          <span><HvIcon name="eye" />{article.views.toLocaleString()} views</span>
          <span><HvIcon name="check" />{article.helpful.toLocaleString()} helpful</span>
          <span>{article.readTime} read</span>
        </span>
      }
      onClose={onClose}
    >
      <p className={s.pre}>{article.content || article.excerpt}</p>
      {article.tags.length > 0 ? (
        <div className={s.tags} style={{ marginTop: 16 }}>
          {article.tags.map((t) => (
            <span key={t} className="tag">{t}</span>
          ))}
        </div>
      ) : null}
    </HvDialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function KnowledgeBasePage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [selected, setSelected] = useState<Article | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/ask-me/knowledge-base?limit=200", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json() as Promise<{ articles: ApiArticle[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        setArticles((data.articles ?? []).map((a) => ({
          id: a.id,
          title: a.title,
          excerpt: a.excerpt,
          content: a.content ?? a.excerpt,
          category: a.category ?? "",
          tags: a.tags ?? [],
          views: a.views,
          helpful: a.helpful,
          readTime: `${a.readTimeMinutes} min`,
        })));
        setLoadError(null);
      })
      .catch(() => {
        if (!cancelled) {
          setArticles([]);
          setLoadError("Could not load knowledge-base articles.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const a of articles) if (a.category) set.add(a.category);
    return [ALL, ...Array.from(set).sort()];
  }, [articles]);

  const stats = useMemo(() => {
    const totalViews = articles.reduce((sum, a) => sum + a.views, 0);
    const totalHelpful = articles.reduce((sum, a) => sum + a.helpful, 0);
    const distinctCategories = new Set(articles.map((a) => a.category).filter(Boolean)).size;
    return { count: articles.length, totalViews, totalHelpful, distinctCategories };
  }, [articles]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCategory = category === ALL || a.category === category;
      const matchSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q));
      return matchCategory && matchSearch;
    });
  }, [articles, category, search]);

  const mostPopular = useMemo(() => articles.slice().sort((a, b) => b.views - a.views).slice(0, 5), [articles]);
  const topRated = useMemo(() => articles.slice().sort((a, b) => b.helpful - a.helpful).slice(0, 5), [articles]);

  const STATS = [
    { label: "Articles", value: stats.count, icon: "file", tone: "" },
    { label: "Total Views", value: stats.totalViews, icon: "eye", tone: "ic-blue" },
    { label: "Helpful Votes", value: stats.totalHelpful, icon: "check", tone: "ic-green" },
    { label: "Categories", value: stats.distinctCategories, icon: "trend", tone: "ic-amber" },
  ];

  return (
    <>
      <div className="ph">
        <div>
          <h1>FAQ&apos;S</h1>
          <p>Find answers to common questions and learn how to solve issues</p>
        </div>
      </div>

      <div className="kpis">
        {STATS.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val"><CountUp value={k.value} inr /></div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 280px", minWidth: 0 }}>
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for articles, guides, or solutions ..."
            />
          </div>
          <HvTabs
            label="Article categories"
            items={categories.map((c) => [c, c] as const)}
            value={category}
            onChange={setCategory}
          />
        </div>
        <div style={{ padding: "0 20px 20px" }}>
          {loadError ? (
            <div className="info amber"><HvIcon name="alert" />{loadError}</div>
          ) : filtered.length === 0 ? (
            <div className="empty"><HvIcon name="file" />No articles found.</div>
          ) : (
            <div className={s.cards}>
              {filtered.map((a) => (
                <button key={a.id} type="button" className={s.art} onClick={() => setSelected(a)}>
                  <b>{a.title}</b>
                  <p>{a.content || a.excerpt}</p>
                  {a.tags.length > 0 ? (
                    <span className={s.tags}>
                      {a.tags.map((t) => (
                        <span key={t} className="tag">{t}</span>
                      ))}
                    </span>
                  ) : null}
                  <span className={s.meta}>
                    <span><HvIcon name="eye" />{a.views.toLocaleString()}</span>
                    <span><HvIcon name="check" />{a.helpful.toLocaleString()}</span>
                    {a.category ? <span style={{ color: "var(--purple)", fontWeight: 600 }}>{a.category}</span> : null}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid g12">
        <section className="card s6">
          <div className="ch"><span className="sq"><HvIcon name="trend" /></span><h3>Most Popular</h3></div>
          {mostPopular.length === 0 ? <div className="empty"><HvIcon name="file" />No articles found.</div> : (
            <div className="list">
              {mostPopular.map((a, i) => (
                <button key={a.id} type="button" className="li" style={{ textAlign: "left" }} onClick={() => setSelected(a)}>
                  <span className={s.rank}>{i + 1}</span>
                  <span className="t"><b>{a.title}</b><small>{a.views.toLocaleString()} views</small></span>
                  <HvIcon name="eye" />
                </button>
              ))}
            </div>
          )}
        </section>
        <section className="card s6">
          <div className="ch"><span className="sq"><HvIcon name="star" /></span><h3>Top Rated</h3></div>
          {topRated.length === 0 ? <div className="empty"><HvIcon name="file" />No articles found.</div> : (
            <div className="list">
              {topRated.map((a, i) => (
                <button key={a.id} type="button" className="li" style={{ textAlign: "left" }} onClick={() => setSelected(a)}>
                  <span className={s.rank}>{i + 1}</span>
                  <span className="t"><b>{a.title}</b><small>{a.helpful.toLocaleString()} Helpful</small></span>
                  <HvIcon name="check" />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {selected ? <ArticleModal article={selected} onClose={() => setSelected(null)} /> : null}
    </>
  );
}
