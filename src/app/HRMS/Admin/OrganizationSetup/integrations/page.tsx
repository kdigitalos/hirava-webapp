"use client";

// Integrations: the company's own AI provider key and email delivery, managed in the app (administrators only).
// Without them, the AI and email included with Hirava are used. Keys are stored encrypted and never shown again.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

type Source = "company" | "platform" | "none";
type Common = { kind: "ai" | "email"; source: Source; status?: "untested" | "ok" | "failed"; status_message?: string | null; tested_at?: string | null; updated_at?: string | null };
type Ai = Common & { kind: "ai"; provider?: "openai" | "groq"; model?: string; key_hint?: string | null; voice_key_hint?: string | null;
  platform: { ready: boolean; provider: string | null; voice_ready: boolean } };
type Email = Common & { kind: "email"; mode?: "sendgrid" | "smtp"; host?: string | null; port?: number | null; username?: string | null; from_address?: string | null;
  key_hint?: string | null; password_set?: boolean; platform: { ready: boolean; mode: string | null } };

const when = (iso?: string | null) => iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(`/api/v1/integrations${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof data.detail === "string" ? data.detail : Array.isArray(data.detail) ? data.detail[0]?.msg ?? "Check the form." : `Request failed (${r.status})`);
  return data as T;
}

export default function IntegrationsPage() {
  const [items, setItems] = useState<(Ai | Email)[] | null>(null), [error, setError] = useState("");
  const load = useCallback(() => api<{ integrations: (Ai | Email)[] }>("").then(v => { setItems(v.integrations); setError(""); })
    .catch(e => setError(e instanceof Error ? e.message : "Could not load integrations.")), []);
  useEffect(() => { void load(); }, [load]);
  const ai = items?.find(i => i.kind === "ai") as Ai | undefined, email = items?.find(i => i.kind === "email") as Email | undefined;
  return <>
    <div className="ph"><div><h1>Integrations</h1><p>Use your company&apos;s own AI provider key and email delivery. Leave them unset to use the AI and email included with Hirava.</p></div></div>
    <div className="info"><HvIcon name="lock" /><span>Keys and passwords are stored encrypted and are never shown again, only their last four characters. Changes take effect within a minute, with no restart. Every change and test is recorded in the audit log.</span></div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {!items ? !error && <section className="card"><div className="empty"><HvIcon name="clock" />Loading…</div></section>
      : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,460px),1fr))", gap: 16, alignItems: "stretch" }}>
        {ai && <AiCard item={ai} onChanged={load} />}
        {email && <EmailCard item={email} onChanged={load} />}
      </div>}
  </>;
}

function Status({ item, included }: { item: Common; included: string }) {
  if (item.source !== "company") return <span className={`chip ${item.source === "platform" ? "blue" : "grey"}`}>{item.source === "platform" ? included : "Not set up"}</span>;
  return <span className={`chip ${item.status === "ok" ? "green" : item.status === "failed" ? "red" : "amber"}`}>{item.status === "ok" ? "Your key · working" : item.status === "failed" ? "Your key · test failed" : "Your key · not tested"}</span>;
}

function useActions(kind: "ai" | "email", onChanged: () => void) {
  const [busy, setBusy] = useState(""), [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  async function run(label: string, fn: () => Promise<{ message?: string; ok?: boolean } | unknown>, done: string) {
    setBusy(label); setMessage(null);
    try { const r = await fn() as { message?: string; ok?: boolean }; setMessage({ ok: r?.ok !== false, text: r?.message || done }); onChanged(); }
    catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "That did not work." }); }
    finally { setBusy(""); }
  }
  return {
    busy, message, run,
    test: () => run("test", () => api(`/${kind}/test`, "POST"), "Tested."),
    remove: () => { if (window.confirm("Remove your settings and use what is included with Hirava?")) void run("remove", () => api(`/${kind}`, "DELETE"), "Removed. Hirava's included service is used again."); },
  };
}

function Card({ title, icon, item, included, text, children, actions, footer }: { title: string; icon: string; item: Common; included: string; text: string;
  children: React.ReactNode; actions: ReturnType<typeof useActions>; footer: React.ReactNode }) {
  return <section className="card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
      <span className="k-ico" style={{ width: 40, height: 40, borderRadius: 12, display: "grid", placeItems: "center", background: "var(--violet-50,#f5f3ff)" }}><HvIcon name={icon} /></span>
      <div style={{ flex: 1 }}><h3 style={{ margin: 0 }}>{title}</h3><p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>{text}</p></div>
      <Status item={item} included={included} />
    </div>
    {item.source === "company" && item.status_message && <div className={`info ${item.status === "ok" ? "green" : item.status === "failed" ? "red" : ""}`}><HvIcon name={item.status === "ok" ? "check" : "alert"} />{item.status_message}{item.tested_at ? ` · ${when(item.tested_at)}` : ""}</div>}
    {children}
    {actions.message && <div role={actions.message.ok ? "status" : "alert"} className={`info ${actions.message.ok ? "green" : "red"}`}><HvIcon name={actions.message.ok ? "check" : "alert"} />{actions.message.text}</div>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>{footer}
      {item.source === "company" && <>
        <button type="button" data-ui="button" className="btn" disabled={!!actions.busy} onClick={() => void actions.test()}><HvIcon name="check" />{actions.busy === "test" ? "Testing…" : "Test connection"}</button>
        <button type="button" data-ui="button" className="btn no" disabled={!!actions.busy} onClick={actions.remove}><HvIcon name="trash" />Use Hirava&apos;s included</button></>}
    </div>
  </section>;
}

function AiCard({ item, onChanged }: { item: Ai; onChanged: () => void }) {
  const actions = useActions("ai", onChanged);
  const [provider, setProvider] = useState<"openai" | "groq">(item.provider ?? "openai");
  const [key, setKey] = useState(""), [model, setModel] = useState(item.model ?? ""), [voiceKey, setVoiceKey] = useState("");
  const keep = item.source === "company" && item.provider === provider;
  function save(e: FormEvent) {
    e.preventDefault();
    void actions.run("save", async () => { await api("/ai", "PUT", { provider, api_key: key || null, model: model || null, voice_openai_key: voiceKey || null });
      setKey(""); setVoiceKey(""); return api("/ai/test", "POST"); }, "Saved.");
  }
  return <Card title="AI provider" icon="spark" item={item} included={`Included with Hirava${item.platform.provider ? ` (${item.platform.provider === "openai" ? "OpenAI" : "Groq"})` : ""}`} actions={actions}
    text="Résumé screening, recruiter AI tools and interview summaries. Live voice and video interviews always use OpenAI."
    footer={<button type="submit" form="ai-form" data-ui="button" className="btn primary" disabled={!!actions.busy || (!key && !keep)}><HvIcon name="check" />{actions.busy === "save" ? "Saving and testing…" : "Save and test"}</button>}>
    <form id="ai-form" onSubmit={save} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <div className="f"><label htmlFor="ai-provider">Provider</label><select id="ai-provider" data-ui="field" className="input" value={provider} onChange={e => setProvider(e.target.value as "openai" | "groq")}>
        <option value="openai">OpenAI</option><option value="groq">Groq</option></select></div>
      <div className="f"><label htmlFor="ai-model">Model (optional)</label><input id="ai-model" data-ui="field" className="input" value={model} placeholder={provider === "openai" ? "gpt-4o-mini" : "llama-3.3-70b-versatile"} onChange={e => setModel(e.target.value)} /></div>
      <div className="f" style={{ gridColumn: "1 / -1" }}><label htmlFor="ai-key">{provider === "openai" ? "OpenAI" : "Groq"} API key{keep && item.key_hint ? ` (saved: ${item.key_hint}; leave blank to keep)` : ""}</label>
        <input id="ai-key" data-ui="field" className="input" type="password" autoComplete="off" value={key} placeholder={provider === "openai" ? "sk-…" : "gsk_…"} onChange={e => setKey(e.target.value)} /></div>
      {provider === "groq" && <div className="f" style={{ gridColumn: "1 / -1" }}><label htmlFor="ai-voice">OpenAI key for live voice and video interviews (optional){item.voice_key_hint ? ` (saved: ${item.voice_key_hint})` : ""}</label>
        <input id="ai-voice" data-ui="field" className="input" type="password" autoComplete="off" value={voiceKey} placeholder="sk-…" onChange={e => setVoiceKey(e.target.value)} /></div>}
    </form>
  </Card>;
}

function EmailCard({ item, onChanged }: { item: Email; onChanged: () => void }) {
  const actions = useActions("email", onChanged);
  const [mode, setMode] = useState<"sendgrid" | "smtp">(item.mode ?? "smtp");
  const [from, setFrom] = useState(item.from_address ?? ""), [host, setHost] = useState(item.host ?? ""), [port, setPort] = useState(String(item.port ?? 587));
  const [user, setUser] = useState(item.username ?? ""), [secret, setSecret] = useState("");
  const keep = item.source === "company" && item.mode === mode;
  function save(e: FormEvent) {
    e.preventDefault();
    void actions.run("save", async () => { await api("/email", "PUT", mode === "sendgrid" ? { mode, from_address: from, api_key: secret || null }
      : { mode, from_address: from, host, port: Number(port) || 587, username: user, password: secret || null }); setSecret(""); return api("/email/test", "POST"); }, "Saved.");
  }
  return <Card title="Email delivery" icon="mail" item={item} included={`Included with Hirava${item.platform.mode ? ` (${item.platform.mode === "sendgrid" ? "SendGrid" : "SMTP"})` : ""}`} actions={actions}
    text="Interview invitations, offer letters, onboarding and notifications are sent from your own address and mail service."
    footer={<button type="submit" form="email-form" data-ui="button" className="btn primary" disabled={!!actions.busy || !from || (!secret && !keep)}><HvIcon name="check" />{actions.busy === "save" ? "Saving and testing…" : "Save and test"}</button>}>
    <form id="email-form" onSubmit={save} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <div className="f"><label htmlFor="mail-mode">Send through</label><select id="mail-mode" data-ui="field" className="input" value={mode} onChange={e => setMode(e.target.value as "sendgrid" | "smtp")}>
        <option value="smtp">Your mail server (SMTP: Google Workspace, Microsoft 365…)</option><option value="sendgrid">Your SendGrid account</option></select></div>
      <div className="f"><label htmlFor="mail-from">From address</label><input id="mail-from" data-ui="field" className="input" type="email" value={from} placeholder="hr@yourcompany.com" onChange={e => setFrom(e.target.value)} /></div>
      {mode === "smtp" ? <>
        <div className="f"><label htmlFor="mail-host">Mail server</label><input id="mail-host" data-ui="field" className="input" value={host} placeholder="smtp.office365.com" onChange={e => setHost(e.target.value)} /></div>
        <div className="f"><label htmlFor="mail-port">Port</label><input id="mail-port" data-ui="field" className="input" type="number" value={port} onChange={e => setPort(e.target.value)} /></div>
        <div className="f"><label htmlFor="mail-user">User name</label><input id="mail-user" data-ui="field" className="input" value={user} autoComplete="off" onChange={e => setUser(e.target.value)} /></div>
        <div className="f"><label htmlFor="mail-pass">Password or app password{keep && item.password_set ? " (saved; leave blank to keep)" : ""}</label>
          <input id="mail-pass" data-ui="field" className="input" type="password" autoComplete="new-password" value={secret} onChange={e => setSecret(e.target.value)} /></div>
      </> : <div className="f" style={{ gridColumn: "1 / -1" }}><label htmlFor="mail-key">SendGrid API key{keep && item.key_hint ? ` (saved: ${item.key_hint}; leave blank to keep)` : ""}</label>
        <input id="mail-key" data-ui="field" className="input" type="password" autoComplete="off" value={secret} placeholder="SG.…" onChange={e => setSecret(e.target.value)} /></div>}
    </form>
  </Card>;
}
