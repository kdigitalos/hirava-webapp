"use client";
// Recruitment operations. Markup follows the approved prototype (new screens/operations.html); the page renders this inside
// `<div className="hv" data-page="operations">`. Requests, tabs (kept in ?tab=), decisions and confirmations are unchanged.
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HvIcon } from "@/features/hv/HvIcon";
import { initialsOf } from "@/lib/initials";
type Person = {id:number;job_id:number;name:string;email:string;skills:string;status:string};
type Pair = {left:Person;right:Person;reasons:string[];fingerprint:string;decision:string;version:number};
type Metric = {recorded_hires:number;application_to_hired_days:number|null;recorded_costs:Record<string,number>;days:number;as_of:string;applications_received:number;open_jobs_now:number;overdue_feedback_now:number;unassessed_over_7_days_now:number;current_stages_of_cohort:Record<string,number>;recorded_transitions:{from:string;to:string;count:number}[];recruiter_activity:{user_id:string;name:string;actions:Record<string,number>}[];limitations:string[]};
type Report = {id:string;title:string;created_at:string;sections:{title:string;text:string}[];metrics:Metric};
type Pool = {id:string;name:string;description:string;members:{id:string;candidate:Person;contact_preference:string;review_at:string;review_due:boolean}[]};
type Signal = {id:string;version:number;kind:string;message:string;href:string;status:string};
type Role = {job_id:number;title:string;matched:string[];missing:string[]};
async function request(path:string, method="GET", body?:unknown) {
  const response=await fetch(`/api/recruitment-operations/${path}`,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
  const result=await response.json();
  if(!response.ok) throw new Error(typeof result.detail==="string"?result.detail:"Unable to complete this request. Refresh and check your access.");
  return result;
}
const muted = { fontSize: 12, color: "var(--muted)" } as const;
function ErrorNote({ children }: { children: ReactNode }) { return <div role="alert" className="info red"><HvIcon name="alert" />{children}</div>; }
function PersonLink({person}:{person:Person}) { return <Link className="more" style={{ fontSize: 13 }} href={`/RMS/candidates/${person.job_id}/${person.id}`}>{person.name || "Unnamed candidate"}</Link>; }
const initials = (name: string) => initialsOf(name);
const tabs = [{name:"Work queue",icon:"list",description:"Prioritise follow-ups and keep recruitment moving."},{name:"Reports & activity",icon:"chart",description:"Understand hiring activity with recorded data."},{name:"Duplicate review",icon:"copy",description:"Compare related applications before linking candidate identities."},{name:"Talent pools",icon:"users",description:"Organise existing candidates for future opportunities."},{name:"Other matching roles",icon:"brief",description:"Explore published roles using saved candidate experience."}];
export function RecruitmentOperations() {
  const router=useRouter(), pathname=usePathname(), params=useSearchParams();
  const requestedTab=params.get("tab");
  const tab=tabs.some(item=>item.name===requestedTab)?requestedTab!:"Work queue";
  function setTab(name:string){
    if(name===tab)return;
    const query=new URLSearchParams(params.toString());
    query.set("tab",name);
    router.push(`${pathname}?${query.toString()}`,{scroll:false});
  }
  return <>
    <div className="ph"><div><span className="eyebrow">HIRAVA / RECRUITMENT</span><h1>Operations</h1><p>{tabs.find(item=>item.name===tab)?.description}</p></div><span className="chip" style={{ padding: "6px 12px" }}><HvIcon name="spark" />Recruiter workspace</span></div>
    <nav className="tabs" aria-label="Recruitment tools">{tabs.map(({name,icon})=><button key={name} type="button" className={tab===name?"on":""} style={tab===name?{background:"#fff",boxShadow:"0 2px 6px #33265b14"}:undefined} aria-pressed={tab===name} onClick={()=>setTab(name)}><HvIcon name={icon}/>{name}</button>)}</nav>
    {tab==="Work queue"?<WorkQueue/>:tab==="Reports & activity"?<Reports/>:tab==="Duplicate review"?<Duplicates/>:tab==="Talent pools"?<Pools/>:<Matching/>}
  </>;
}
function WorkQueue(){
 const [data,setData]=useState<Signal[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function load(scan=false){setBusy(true);setError("");try{if(scan)await request("signals/scan","POST");setData((await request("signals")).data);}catch(e){setError(String(e));}finally{setBusy(false);}}
 useEffect(()=>{request("signals").then(r=>setData(r.data)).catch(e=>setError(String(e)));},[]);
 return <section className="card">
  <div className="ch"><h3>Work needing attention</h3><p>Checks overdue feedback, failed screenings and applications still Unassessed after seven days. Opening an item does not change candidate stages or trigger a paid retry.</p><div className="r"><button type="button" disabled={busy} className="btn sm primary" onClick={()=>void load(true)}><HvIcon name="refresh"/>Check current work</button></div></div>
  {error&&<ErrorNote>{error}</ErrorNote>}
  {busy&&<div role="status" className="empty"><HvIcon name="clock"/>Checking work...</div>}
  {!busy&&!error&&!data.length&&<div className="empty"><HvIcon name="check"/>No saved work items. Run a check to inspect current records.</div>}
  {data.map(item=><div className="wi" key={item.id}>
   <span className={`sq ${item.kind.includes("feedback")?"ic-amber":""}`}><HvIcon name={item.kind.includes("feedback")?"clock":"users"}/></span>
   <div className="t"><b style={{ textTransform: "capitalize" }}>{item.kind.replaceAll("_"," ")} - {item.status}</b><small>{item.message}</small></div>
   <Link className="btn sm" href={item.href}>Open record</Link>
   {item.status==="open"&&<button type="button" disabled={busy} className="btn sm" onClick={async()=>{setBusy(true);try{await request(`signals/${item.id}`,"PATCH",{version:item.version,status:"dismissed"});await load();}catch(e){setError(String(e));}finally{setBusy(false);}}}><HvIcon name="x"/>Dismiss work item</button>}
  </div>)}
 </section>;
}
function Reports(){
 const [days,setDays]=useState(30),[metrics,setMetrics]=useState<Metric|null>(null),[reports,setReports]=useState<Report[]>([]),[ai,setAi]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function load(){setBusy(true);setError("");try{const [m,r]=await Promise.all([request(`metrics?days=${days}`),request("reports")]);setMetrics(m);setReports(r.data);}catch(e){setError(String(e));}finally{setBusy(false);}}
 useEffect(()=>{let cancelled=false;Promise.all([request(`metrics?days=${days}`),request("reports")]).then(([m,r])=>{if(!cancelled){setMetrics(m);setReports(r.data);setError("");}}).catch(e=>{if(!cancelled)setError(String(e));});return()=>{cancelled=true;};},[days]);
 async function generate(){setBusy(true);setError("");try{await request("reports","POST",{days,use_ai:ai,allow_provider_processing:ai});await load();}catch(e){setError(String(e));}finally{setBusy(false);}}
 const stages=metrics?Object.entries(metrics.current_stages_of_cohort):[];
 const stageMax=Math.max(1,...stages.map(([,v])=>v));
 return <div className="col">
  <section className="card">
   <div className="ch"><h3>Hiring reports and recruiter activity</h3><div className="r">
    <label style={{ ...muted, fontWeight: 600, display: "flex", gap: 8, alignItems: "center" }}>Reporting window<select className="input" style={{ height: 34 }} value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90,365].map(n=><option key={n} value={n}>Last {n} days</option>)}</select></label>
    <button type="button" className="btn sm" disabled={busy} onClick={()=>void load()}><HvIcon name="refresh"/>Refresh figures</button>
   </div></div>
   {error&&<ErrorNote>{error}</ErrorNote>}
   {metrics&&<div className="mini">{([["Applications received",metrics.applications_received],["Published jobs now",metrics.open_jobs_now],["Overdue feedback now",metrics.overdue_feedback_now],["Unassessed over 7 days",metrics.unassessed_over_7_days_now]] as [string,number][]).map(([label,value])=><div key={label}><b>{value}</b><small>{label}</small></div>)}</div>}
  </section>
  {metrics&&<div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))" }}>
   <section className="card"><div className="ch"><h3>Current stages of applications received in this window</h3></div>
    {stages.length?stages.map(([label,value])=><div className="hbar" key={label}><span>{label}</span><span className="track"><i style={{ width: `${(value/stageMax)*100}%` }}/></span><b>{value}</b></div>):<div className="empty"><HvIcon name="chart"/>No applications in this window.</div>}
   </section>
   <section className="card"><div className="ch"><h3>Recorded stage transitions</h3></div>
    {metrics.recorded_transitions.length?<div className="list">{metrics.recorded_transitions.map((row,i)=><div className="li" key={i}><div className="t"><b>{row.from} - {row.to}</b></div><span className="chip">{row.count}</span></div>)}</div>:<div className="empty"><HvIcon name="trend"/>No recorded transitions in this window.</div>}
    <p style={{ fontSize: 12, color: "#475467", marginTop: 10 }}>Recorded hires: {metrics.recorded_hires}. Average application-to-hired time: {metrics.application_to_hired_days===null?"Not enough recorded history":`${metrics.application_to_hired_days} days`}.</p>
    <p style={{ fontSize: 12, color: "#475467" }}>Recorded expenses: {Object.entries(metrics.recorded_costs).map(([currency,value])=>`${currency} ${(value/100).toFixed(2)}`).join("; ")||"None entered"}</p>
   </section>
  </div>}
  <section className="card">
   {metrics&&<>
    <div className="ch"><h3>Recorded staff activity</h3><p>Counts start when activity tracking was enabled. They are not ratings or a leaderboard.</p></div>
    {metrics.recruiter_activity.length?<div className="list">{metrics.recruiter_activity.map(row=><div className="li" key={row.user_id}><div className="t"><b>{row.name}</b></div><div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>{Object.entries(row.actions).map(([action,count])=><span className="chip grey" key={action}>{action.replaceAll("_"," ")}: {count}</span>)}</div></div>)}</div>:<div className="empty"><HvIcon name="users"/>No recorded staff activity.</div>}
    {metrics.limitations.map(item=><p style={{ ...muted, marginTop: 8 }} key={item}>{item}</p>)}
   </>}
   <CostLedger onSaved={()=>void load()}/>
   <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
    <label style={{ display: "flex", gap: 8, fontSize: 12.5 }}><input type="checkbox" className="chk" checked={ai} onChange={e=>setAi(e.target.checked)}/>Use AI wording and allow aggregate metrics to be processed (uses credits).</label>
    <span style={{ flex: 1 }}/>
    <button type="button" className="btn sm primary" disabled={busy} onClick={()=>void generate()}>{busy?"Working...":"Create and save report"}</button>
   </div>
   <p style={{ ...muted, marginTop: 6 }}>Unchecked creates a factual report without an AI call. Saved reports retain their original dated snapshot.</p>
   {reports.map(report=><details className="exp" style={{ marginTop: 10 }} key={report.id}><summary>{report.title} - {new Date(report.created_at).toLocaleString()}</summary><div>{report.sections.map((section,i)=><div style={{ margin: "10px 0" }} key={i}><b>{section.title}</b><p style={{ whiteSpace: "pre-wrap" }}>{section.text}</p></div>)}<button type="button" className="btn sm" onClick={()=>void navigator.clipboard.writeText(report.sections.map(s=>`${s.title}
${s.text}`).join("\n\n")).catch(()=>setError("Unable to copy report."))}><HvIcon name="copy"/>Copy report</button></div></details>)}
  </section>
 </div>;
}
function Duplicates(){
 const [pairs,setPairs]=useState<Pair[]>([]),[notice,setNotice]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [filter,setFilter]=useState("unreviewed"),[query,setQuery]=useState("");
 async function load(){setBusy(true);setError("");try{const result=await request("duplicates");setPairs(result.data);setNotice(`${result.scanned} applications checked.${result.truncated?" Suggestion limit reached; this list is partial.":""}`);}catch(e){setError(String(e));}finally{setBusy(false);setLoading(false);}}
 useEffect(()=>{let cancelled=false;request("duplicates").then(r=>{if(!cancelled){setPairs(r.data);setNotice(`${r.scanned} applications checked.${r.truncated?" Suggestion limit reached; this list is partial.":""}`);}}).catch(e=>{if(!cancelled)setError(String(e));}).finally(()=>{if(!cancelled)setLoading(false);});return()=>{cancelled=true;};},[]);
 async function decide(pair:Pair,decision:string){setBusy(true);setError("");try{await request("duplicates","PUT",{left_id:pair.left.id,right_id:pair.right.id,fingerprint:pair.fingerprint,version:pair.version,decision});await load();}catch(e){setError(String(e));}finally{setBusy(false);}}
 const pending=pairs.filter(p=>p.decision==="unreviewed").length;
 const visible=pairs.filter(p=>(filter==="all"||p.decision===filter)&&`${p.left.name} ${p.right.name} ${p.left.email} ${p.right.email} ${p.left.id} ${p.right.id}`.toLowerCase().includes(query.toLowerCase()));
 return <div className="col" aria-busy={busy||loading}>
  <section className="card">
   <div className="ch"><h3>Duplicate review <span className="chip" style={{ marginLeft: 6 }}>{loading?"...":pairs.length}</span></h3><p>Review identity matches across applications.</p><div className="r"><button type="button" className="btn sm" disabled={busy||loading} onClick={()=>void load()}><HvIcon name="refresh"/>{busy?"Refreshing":"Refresh"}</button></div></div>
   <div className="mini"><div><b>{loading?"...":pending}</b><small>Needs review</small></div><div><b>{loading?"...":pairs.filter(p=>p.decision==="same_person").length}</b><small>Linked pairs</small></div><div><b>{loading?"...":pairs.filter(p=>p.decision==="different_people").length}</b><small>Different people</small></div></div>
   <div className="toolbar" style={{ padding: "14px 0 0" }}>
    <div className="tabs" aria-label="Filter review status">{[["unreviewed","Needs review"],["same_person","Linked"],["different_people","Different people"],["all","All"]].map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} className={filter===value?"on":""} style={filter===value?{background:"#fff",boxShadow:"0 2px 6px #33265b14"}:undefined} onClick={()=>setFilter(value)}>{label}</button>)}</div>
    <div className="in-ico" style={{ marginLeft: "auto" }}><HvIcon name="search"/><input className="input" aria-label="Search candidate pairs" placeholder="Search name, email or application" style={{ width: 260, maxWidth: "100%" }} value={query} onChange={e=>setQuery(e.target.value)}/></div>
   </div>
   <p style={{ ...muted, marginTop: 10 }}>{notice} {!loading&&`${visible.length} pairs shown`}</p>
  </section>
  {error&&<ErrorNote>{error}</ErrorNote>}
  {loading&&<div className="empty" role="status"><HvIcon name="refresh"/>Loading candidate matches</div>}
  {!loading&&!error&&!visible.length&&<div className="empty"><HvIcon name="check"/>{query?"No matching pairs":filter==="unreviewed"?"No pairs awaiting review":"No pairs in this view"}. Try another filter or refresh the suggestions.</div>}
  {visible.map(pair=><section key={`${pair.left.id}-${pair.right.id}`} className="card">
   <div className="pair">
    {[pair.left,pair.right].map((person,i)=><div key={person.id} style={{ display: "contents" }}>
     {i===1&&<div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}><HvIcon name="link"/>{pair.reasons.map(reason=><span className="chip amber" key={reason}>{reason}</span>)}</div>}
     <div className="p"><div className="who"><span className="avatar xs">{initials(person.name)}</span><PersonLink person={person}/></div><div style={{ marginTop: 6 }}>{person.email||"No email saved"} · Application #{person.id} · Job #{person.job_id} · {person.status||"Unassessed"}</div><div style={{ marginTop: 4, color: "var(--muted)" }}>{person.skills||"No saved skills"}</div></div>
    </div>)}
   </div>
   <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12, alignItems: "center", flexWrap: "wrap" }}>
    <span className={`chip ${pair.decision==="unreviewed"?"amber":pair.decision==="same_person"?"green":"grey"}`}>{pair.decision==="unreviewed"?"Needs review":pair.decision==="same_person"?"Linked":"Different people"}</span>
    <span style={{ fontSize: 11.5, color: "var(--muted)", marginRight: "auto" }}>Both applications are preserved</span>
    {pair.decision!=="unreviewed"&&<button type="button" disabled={busy} className="btn sm" onClick={()=>void decide(pair,"unreviewed")}>Undo decision</button>}
    <button type="button" disabled={busy||pair.decision==="different_people"} className="btn sm" onClick={()=>void decide(pair,"different_people")}>Different people</button>
    <button type="button" disabled={busy||pair.decision==="same_person"} className="btn sm primary" onClick={()=>void decide(pair,"same_person")}><HvIcon name="link"/>Link as same person</button>
   </div>
  </section>)}
  <details className="exp card" style={{ padding: 0 }}><summary style={{ padding: "14px 18px" }}>How are matches identified?</summary><div style={{ padding: "0 18px 14px" }}>Shared contact details or similar names suggest a possible match; they do not prove identity. Review both profiles before linking. Linking preserves every application, resume and feedback record.</div></details>
 </div>;
}
function Pools(){
 const [pools,setPools]=useState<Pool[]>([]),[people,setPeople]=useState<Person[]>([]),[name,setName]=useState(""),[selected,setSelected]=useState(""),[candidate,setCandidate]=useState(""),[preference,setPreference]=useState("unknown"),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function load(){try{const [a,b]=await Promise.all([request("pools"),request("candidates")]);setPools(a.data);setPeople(b.data);}catch(e){setError(String(e));}}
 useEffect(()=>{Promise.all([request("pools"),request("candidates")]).then(([a,b])=>{setPools(a.data);setPeople(b.data);}).catch(e=>setError(String(e)));},[]);
 async function mutate(path:string,method:string,body?:unknown){setBusy(true);setError("");try{await request(path,method,body);await load();}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <section className="card">
  <div className="ch"><h3>Talent pools</h3><p>Organise existing applicants without creating duplicate profiles. Contact preferences are recorded here; adding someone does not send a message.</p></div>
  <div className="form" style={{ gridTemplateColumns: "1fr auto", alignItems: "end" }}><div className="f"><label htmlFor="ops-pool-name">New pool name</label><input id="ops-pool-name" className="input" placeholder="e.g. Python developers" maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></div><button type="button" className="btn primary" disabled={busy||name.trim().length<2} onClick={()=>void mutate("pools","POST",{name})}>Create pool</button></div>
  <div className="form three" style={{ marginTop: 14 }}>
   <div className="f"><label htmlFor="ops-pool">Pool</label><select id="ops-pool" className="input" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose pool</option>{pools.map(pool=><option key={pool.id} value={pool.id}>{pool.name}</option>)}</select></div>
   <div className="f"><label htmlFor="ops-pool-cand">Candidate</label><select id="ops-pool-cand" className="input" value={candidate} onChange={e=>setCandidate(e.target.value)}><option value="">Choose candidate</option>{people.map(p=><option key={p.id} value={p.id}>{p.name} - application {p.id}</option>)}</select></div>
   <div className="f"><label htmlFor="ops-pool-pref">Contact preference</label><select id="ops-pool-pref" className="input" value={preference} onChange={e=>setPreference(e.target.value)}><option value="unknown">Unknown</option><option value="permitted">Permission confirmed</option><option value="do_not_contact">Do not contact</option></select></div>
  </div>
  <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12, flexWrap: "wrap" }}><button type="button" className="btn sm primary" disabled={busy||!selected||!candidate} onClick={()=>void mutate(`pools/${selected}/members`,"PUT",{candidate_id:Number(candidate),contact_preference:preference,review_in_days:90})}>Save membership / review</button><span style={muted}>Saving marks this membership reviewed and schedules the next review in 90 days.</span></div>
  {error&&<div style={{ marginTop: 12 }}><ErrorNote>{error}</ErrorNote></div>}
  {pools.length>0&&<div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", marginTop: 14 }}>{pools.map(pool=><div className="card" style={{ padding: 14 }} key={pool.id}><div className="ch"><h3>{pool.name} - {pool.members.length} members</h3></div>
   {pool.members.length?<div className="list">{pool.members.map(member=><div className="li" key={member.id}><span className="avatar xs">{initials(member.candidate.name)}</span><div className="t"><PersonLink person={member.candidate}/><small>{member.candidate.skills||"No saved skills"}</small><small style={{ textTransform: "capitalize" }}>{member.contact_preference.replaceAll("_"," ")} - {member.review_due?"Review due":"Review by"} {new Date(member.review_at).toLocaleDateString()}</small></div><button type="button" className="btn sm" disabled={busy} onClick={()=>void mutate(`pools/${pool.id}/members/${member.id}`,"DELETE")}>Remove from pool</button></div>)}</div>:<div className="empty"><HvIcon name="users"/>No members yet.</div>}
  </div>)}</div>}
 </section>;
}
function Matching(){
 const [people,setPeople]=useState<Person[]>([]),[selected,setSelected]=useState(""),[roles,setRoles]=useState<Role[]>([]),[notice,setNotice]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{request("candidates").then(r=>setPeople(r.data)).catch(e=>setError(String(e)));},[]);
 async function match(){setBusy(true);setError("");try{const r=await request(`candidates/${selected}/roles`);setRoles(r.data);setNotice(r.notice);}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <section className="card">
  <div className="ch"><h3>Other matching roles</h3></div>
  <div className="form" style={{ gridTemplateColumns: "1fr auto", alignItems: "end" }}><div className="f"><label htmlFor="ops-match-cand">Candidate</label><select id="ops-match-cand" className="input" value={selected} onChange={e=>{setSelected(e.target.value);setRoles([]);setNotice("");}}><option value="">Choose candidate</option>{people.map(p=><option key={p.id} value={p.id}>{p.name} - application {p.id}</option>)}</select></div><button type="button" className="btn primary" disabled={!selected||busy} onClick={()=>void match()}>Find roles from saved skills</button></div>
  {notice&&<p style={{ ...muted, marginTop: 10 }}>{notice}</p>}
  {error&&<div style={{ marginTop: 10 }}><ErrorNote>{error}</ErrorNote></div>}
  {notice&&!roles.length&&<div className="empty" style={{ marginTop: 10 }}><HvIcon name="brief"/>No other published role has overlapping saved skills.</div>}
  {roles.length>0&&<div className="list" style={{ marginTop: 14 }}>{roles.map(role=><div className="li" key={role.job_id}><span className="sq"><HvIcon name="brief"/></span><div className="t"><Link className="more" href={`/RMS/job-openings/${role.job_id}`}>{role.title}</Link><small>Evidence found: {role.matched.join(", ")} · Not found in saved skills: {role.missing.join(", ")||"None"}</small></div></div>)}</div>}
  {selected&&<RoleAnalysis key={selected} candidateId={Number(selected)}/>}
 </section>;
}

function RoleAnalysis({candidateId}:{candidateId:number}) {
 const [jobs,setJobs]=useState<{id:number;title:string}[]>([]),[selected,setSelected]=useState<number[]>([]),[allow,setAllow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [sections,setSections]=useState<{title:string;text:string;source_ids:string[]}[]>([]),[sources,setSources]=useState<Record<string,string>>({});
 useEffect(()=>{request("jobs").then(r=>setJobs(r.data)).catch(e=>setError(String(e)));},[]);
 async function analyse(){setBusy(true);setError("");try{const r=await request(`candidates/${candidateId}/role-analysis`,"POST",{job_ids:selected,allow_provider_processing:allow});setSections(r.sections);setSources(r.sources);}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <details className="exp" style={{ marginTop: 12 }}><summary>Compare full saved experience with AI</summary><div>
  <p style={{ marginBottom: 8 }}>Choose up to five published jobs. AI compares saved skills, work experience and education, including transferable experience. Review the explanation; it is not a hiring score. Each generation uses credits.</p>
  <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0 }}>
   <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: "2px 12px" }}>{jobs.map(job=><label style={{ display: "flex", gap: 8, fontSize: 12.5, margin: "6px 0" }} key={job.id}><input type="checkbox" className="chk" checked={selected.includes(job.id)} disabled={selected.length>=5&&!selected.includes(job.id)} onChange={e=>{setSelected(e.target.checked?[...selected,job.id]:selected.filter(id=>id!==job.id));setSections([]);}}/>{job.title}</label>)}</div>
   <label style={{ display: "flex", gap: 8, fontSize: 12.5, margin: "10px 0" }}><input type="checkbox" className="chk" checked={allow} onChange={e=>setAllow(e.target.checked)}/>Allow this saved profile and selected jobs to be processed by AI.</label>
   <button type="button" className="btn sm primary" disabled={!allow||!selected.length} onClick={()=>void analyse()}>{busy?"Analysing roles...":"Generate role comparison"}</button>
  </fieldset>
  {error&&<div style={{ marginTop: 10 }}><ErrorNote>{error}</ErrorNote></div>}
  {sections.map((section,i)=><div style={{ marginTop: 10 }} key={i}><p style={{ fontSize: 12.5 }}><b>{section.title}</b></p><p style={{ whiteSpace: "pre-wrap" }}>{section.text}</p><details className="exp" style={{ marginTop: 6 }}><summary>Source evidence</summary><div>{section.source_ids.map(id=><p style={{ whiteSpace: "pre-wrap" }} key={id}>{sources[id]}</p>)}</div></details></div>)}
 </div></details>;
}

function CostLedger({onSaved}:{onSaved:()=>void}){
 const [jobs,setJobs]=useState<{id:number;title:string}[]>([]),[entries,setEntries]=useState<{id:string;job_title:string;currency:string;amount_minor:number;note:string;voided:boolean}[]>([]),[job,setJob]=useState(""),[amount,setAmount]=useState(""),[currency,setCurrency]=useState("INR"),[note,setNote]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{Promise.all([request("jobs"),request("costs")]).then(([a,b])=>{setJobs(a.data);setEntries(b.data);}).catch(e=>setError(String(e)));},[]);
 async function save(id?:string){setBusy(true);setError("");try{if(id)await request(`costs/${id}`,"DELETE");else{if(!/^\d+(\.\d{1,2})?$/.test(amount))throw new Error("Enter a positive amount with up to two decimal places.");const [whole,fraction=""]=amount.split(".");await request("costs","POST",{job_id:Number(job),amount_minor:Number(whole)*100+Number(fraction.padEnd(2,"0")),currency,category:"other",note});}setEntries((await request("costs")).data);onSaved();}catch(e){setError(String(e));}finally{setBusy(false);}}
 return <details className="exp" style={{ marginTop: 12 }}><summary>Record recruitment expenses</summary><div>
  <p style={{ marginBottom: 8 }}>Enter actual expenses with a reference. Budgets and salaries are not treated as recruitment spending. Amounts in different currencies remain separate.</p>
  <div className="form" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))" }}>
   <div className="f"><label htmlFor="ops-cost-job">Job</label><select id="ops-cost-job" className="input" value={job} onChange={e=>setJob(e.target.value)}><option value="">Choose published job</option>{jobs.map(j=><option value={j.id} key={j.id}>{j.title}</option>)}</select></div>
   <div className="f"><label htmlFor="ops-cost-amount">Amount</label><input id="ops-cost-amount" className="input" value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal"/></div>
   <div className="f"><label htmlFor="ops-cost-cur">Currency</label><select id="ops-cost-cur" className="input" value={currency} onChange={e=>setCurrency(e.target.value)}>{["INR","USD","EUR","GBP"].map(c=><option key={c}>{c}</option>)}</select></div>
   <div className="f"><label htmlFor="ops-cost-note">Expense description / reference</label><input id="ops-cost-note" className="input" maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></div>
  </div>
  <div style={{ marginTop: 10 }}><button type="button" className="btn sm primary" disabled={busy||!job||!amount||note.trim().length<5} onClick={()=>void save()}>Record expense</button></div>
  {error&&<div style={{ marginTop: 10 }}><ErrorNote>{error}</ErrorNote></div>}
  {entries.length>0&&<div className="list" style={{ marginTop: 10 }}>{entries.map(entry=><div className="li" key={entry.id}><div className="t"><b>{entry.job_title}: {entry.currency} {(entry.amount_minor/100).toFixed(2)} {entry.voided?"(voided)":""}</b><small>{entry.note}</small></div>{!entry.voided&&<button type="button" disabled={busy} className="btn sm" onClick={()=>void save(entry.id)}>Void incorrect entry</button>}</div>)}</div>}
 </div></details>;
}
