"use client";

import { useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import css from "./JobDistribution.module.css";

type Posting = { version:number; status:string; external_url:string|null; snapshot:Record<string,unknown>; updated_at:string };
type Destination = { id:string; name:string; connected:boolean; record:Posting|null; content_changed:boolean; closure_needed:boolean };
type Distribution = { job_status:string; careers:{status:string;path:string|null}; destinations:Destination[] };
const statusName:Record<string,string>={prepared:"Prepared · not sent",reported_live:"Live · reported by recruiter",reported_closed:"Closed · reported by recruiter"};

export function JobDistribution({jobId,canWrite}:{jobId:string;canWrite:boolean}) {
 const [data,setData]=useState<Distribution|null>(null),[selected,setSelected]=useState<string[]>([]),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const base=`/api/job-distribution/jobs/${jobId}`;
 async function request(path="",body?:unknown) {
  const response=await fetch(base+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store"});
  const value=await response.json();
  if(!response.ok)throw new Error(typeof value.detail==="string"?value.detail:"Could not save posting details. Check the listing URL and try again.");
  return value as Distribution;
 }
 useEffect(()=>{let cancelled=false;void request().then(value=>{if(!cancelled)setData(value);}).catch(e=>{if(!cancelled)setError(e.message);});return()=>{cancelled=true;};},[jobId]); // eslint-disable-line react-hooks/exhaustive-deps
 async function run(path:string,body?:unknown){setBusy(true);setError("");setMessage("");try{setData(await request(path,body));if(body)setMessage("Saved in Hirava. No external job board was changed.");}catch(e){setError(e instanceof Error?e.message:"Could not save.");}finally{setBusy(false);}}
 async function copy(row:Posting){
  const s=row.snapshot;
  const content=[s.title,s.company_name,[s.location,s.work_mode,s.job_type].filter(Boolean).join(" · "),s.description,
   s.salary_min!=null||s.salary_max!=null?`Salary: ${s.salary_min??"Not specified"} – ${s.salary_max??"Not specified"} ${s.currency??""}`:"",
   Array.isArray(s.required_skills)&&s.required_skills.length?`Required skills: ${s.required_skills.join(", ")}`:"",
   data?.careers.path&&window.location.protocol==="https:"?`Apply: ${window.location.origin}${data.careers.path}`:""].filter(Boolean).join("\n\n");
  try{await navigator.clipboard.writeText(content);setMessage("Posting copied. Review the destination’s requirements before posting.");}catch{setError("Clipboard unavailable. Expand Posting preview to select and copy the text.");}
 }
 // Prototype job-detail.html, "Distribution" tab: careers row, one .dest card per board, footer action.
 return <section className="card" aria-labelledby="distribution-title">
  <div className="ch"><div><h3 id="distribution-title">Job distribution</h3><p style={{margin:"2px 0 0"}}>Prepare once. Track where your job is listed.</p></div><div className="r"><button data-ui="button" type="button" className="btn sm" onClick={()=>void run("")} disabled={busy}><HvIcon name="refresh"/>Refresh</button></div></div>
  <div className="li" style={{border:"1px solid #f0edf7",borderRadius:14,padding:12,marginBottom:12}}><span className="sq"><HvIcon name="link"/></span><div className="t"><b>Hirava careers page</b><small>{data?.careers.path?"Published on your careers page":data?`Job is ${data.job_status}`:"Loading destinations…"}</small></div>{data?.careers.path&&<a className="more" href={data.careers.path} target="_blank" rel="noreferrer">View job <HvIcon name="chev"/></a>}</div>
  <div className="info" style={{marginBottom:12}}><HvIcon name="help"/><div><p>External boards are not connected yet. Prepare posting text, then record listings you publish on those websites. Automatic posting needs approved platform access.</p><p style={{marginTop:6}}>Use a publicly accessible HTTPS careers address for external applicants. Localhost links only work on this laptop and are omitted from copied postings.</p></div></div>
  {error&&<div role="alert" className="info red" style={{marginBottom:12}}><HvIcon name="alert"/>{error}</div>}{message&&<div role="status" className="info green" style={{marginBottom:12}}><HvIcon name="check"/>{message}</div>}
  <div className={css.grid}>{data?.destinations.map(destination=><article className="dest" key={destination.id}>
   <label style={{display:"flex",gap:8,alignItems:"center",fontWeight:600}}><input data-ui="field" type="checkbox" className="chk" aria-label={`Prepare ${destination.name}`} disabled={busy||!canWrite||!["approved","published"].includes(data.job_status)||destination.record?.status==="reported_live"} checked={selected.includes(destination.id)} onChange={e=>setSelected(values=>e.target.checked?[...values,destination.id]:values.filter(v=>v!==destination.id))}/>{destination.name}<span className="chip grey" style={{marginLeft:"auto"}}>Not connected</span></label>
   <p style={{fontSize:12,color:"var(--muted)",margin:"6px 0"}}>{destination.record?statusName[destination.record.status]:"No posting prepared"}</p>
   {destination.closure_needed&&<p className="warn">This job is closed in Hirava. Close the external listing, then record closure below.</p>}
   {destination.content_changed&&<p className="warn">Job content has changed since this posting was prepared.</p>}
   {destination.record&&<>
    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:8}}><button data-ui="button" type="button" className="btn sm" disabled={busy} onClick={()=>void copy(destination.record!)}><HvIcon name="copy"/>Copy posting</button>{destination.record.external_url&&<a className="btn sm" href={destination.record.external_url} target="_blank" rel="noreferrer">Open listing</a>}</div>
    <details className="exp" style={{marginTop:8}}><summary>Posting preview</summary><div className={css.preview}><strong>{String(destination.record.snapshot.title)}</strong><p>{String(destination.record.snapshot.description)}</p></div></details>
    {(canWrite&&destination.record.status!=="reported_closed"&&data.job_status==="published"||canWrite&&destination.record.status==="reported_live")&&<div style={{display:"flex",gap:8,marginTop:10,alignItems:"flex-end",flexWrap:"wrap"}}>
    {canWrite&&destination.record.status!=="reported_closed"&&data.job_status==="published"&&<form style={{display:"flex",gap:8,alignItems:"flex-end",flex:1,minWidth:260}} onSubmit={event=>{event.preventDefault();const url=new FormData(event.currentTarget).get("url");void run(`/${destination.id}/manual-status`,{expected_version:destination.record!.version,status:"reported_live",external_url:url});}}>
     <div className="f" style={{flex:1}}><label htmlFor={`listing-${destination.id}`}>Published listing URL <i>*</i></label><input id={`listing-${destination.id}`} data-ui="field" className="input" key={destination.record.external_url??"empty"} name="url" type="url" required placeholder="https://…" defaultValue={destination.record.external_url??""}/></div><button data-ui="button" className="btn sm" disabled={busy} type="submit">Record manual posting</button>
    </form>}
    {canWrite&&destination.record.status==="reported_live"&&<button data-ui="button" type="button" className="btn sm no" disabled={busy} onClick={()=>{if(window.confirm("Have you already closed this listing on the external website? This only records that closure in Hirava."))void run(`/${destination.id}/manual-status`,{expected_version:destination.record!.version,status:"reported_closed"});}}>Record manual closure</button>}
    </div>}
    <small style={{display:"block",fontSize:11,color:"var(--muted)",marginTop:10}}>Updated {new Date(destination.record.updated_at).toLocaleString()}. Board views and applications are not synced.</small>
   </>}
  </article>)}</div>
  {canWrite&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:14,gap:10,flexWrap:"wrap"}}><span style={{fontSize:11.5,color:"var(--muted)"}}>No AI credits used. Review and publish on each destination separately.</span><button data-ui="button" className="btn primary sm" type="button" disabled={busy||!selected.length||!data||!["approved","published"].includes(data.job_status)} onClick={()=>void run("/prepare",{destinations:selected})}>{busy?"Saving…":`Prepare selected${selected.length?` (${selected.length})`:""}`}</button></div>}
 </section>;
}
