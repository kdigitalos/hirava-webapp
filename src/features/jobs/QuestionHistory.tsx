"use client";
import { useEffect, useRef, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import s from "./draft.module.css";

type Saved = { id: string; round: string; text: string; created_at: string };
export function QuestionHistory({ interviewId, text, round, busy }: {
  interviewId: number; text: string; round: string; busy: boolean;
}) {
  const [rows, setRows] = useState<Saved[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const active = useRef(false);
  const path = `/api/recruiter-ai/interviews/${interviewId}/questions`;
  useEffect(() => {
    const controller = new AbortController();
    fetch(path, { signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Unable to load saved questions.");
      setRows(data.data); setLoading(false);
    }).catch(e => { if (!controller.signal.aborted) { setError(e.message); setLoading(false); } });
    return () => controller.abort();
  }, [path, revision]);
  async function save() {
    if (active.current) return;
    active.current = true; setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, round }) });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Unable to save questions.");
      setNotice("Questions saved. They remain available after reloading."); setRevision(value => value + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save questions."); }
    finally { active.current = false; setSaving(false); }
  }
  // Saved versions, in the same minimal style as the draft above.
  return <section className={s.history}>
    <div className={s.historyHead}>
      <h4>Saved questions</h4>
      {text.trim() && <button data-ui="button" type="button" className="btn sm primary" disabled={busy || saving} onClick={() => void save()}><HvIcon name="check" />{saving ? "Saving…" : `Save ${round} questions`}</button>}
      <button data-ui="button" type="button" className="btn sm" onClick={() => { setError(""); setLoading(true); setRevision(value => value + 1); }}><HvIcon name="refresh" />Refresh</button>
    </div>
    <p className={s.note}>Save a version after reviewing the draft. Saving and history use no AI credits; the latest 50 versions are shown.</p>
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {loading ? <p role="status" className={s.note}>Loading saved questions…</p>
      : !rows.length && !error ? <div className="empty"><HvIcon name="file" />No question versions saved yet.</div>
      : <div className={s.versions}>
        {rows.map(row => <details className={s.version} key={row.id}>
          <summary><HvIcon name="file" /><b>{row.round} round</b><small>{new Date(row.created_at).toLocaleString()}</small></summary>
          <div className={s.versionBody}>
            <p>{row.text}</p>
            <button data-ui="button" type="button" className="btn sm" onClick={() => { void navigator.clipboard.writeText(row.text).then(() => setNotice("Saved questions copied."), () => setError("Copy failed. Select and copy the text manually.")); }}><HvIcon name="copy" />Copy</button>
          </div>
        </details>)}
      </div>}
  </section>;
}
