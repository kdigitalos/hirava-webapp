"use client";
import { useEffect, useState } from "react";
import { Mic, Video } from "lucide-react";
import { HvIcon } from "@/features/hv/HvIcon";
import d from "./draft.module.css";
import v from "./voice-panel.module.css";

export type AiInterviewMode = "video" | "audio";
type Session = {live_transcript:{id:string;role:string;text:string}[];live_error:string|null;id:string;status:string;expires_at:string;created_at:string;minutes:number;consent_at:string|null;questions:string[];answers:{question:string;answer:string;followup:boolean}[];summary:{overview:string;follow_up:string[]}|null};
async function request(path:string,method="GET",body?:unknown){
 const r=await fetch(`/api/voice-interview/${path}`,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const data=await r.json();if(!r.ok)throw new Error(typeof data.detail==="string"?data.detail:"Unable to complete the request.");return data;
}
/** Candidate link for an AI interview: video interviews turn the camera on and are recorded. */
export const aiInterviewLink=(origin:string,token:string,mode:AiInterviewMode)=>`${origin}/voice-interview${mode==="video"?"?mode=video":""}#${token}`;

/** Inline player for a session's camera recording; renders nothing when no recording was uploaded. */
function SessionRecording({sessionId}:{sessionId:string}){
 const [bytes,setBytes]=useState<number|null>(null);
 useEffect(()=>{let active=true;fetch(`/api/voice-interview/sessions/${encodeURIComponent(sessionId)}/recording/status`).then(r=>r.ok?r.json():null).then((r:{available?:boolean;bytes?:number}|null)=>{if(active&&r?.available)setBytes(Number(r.bytes)||0);}).catch(()=>{});return()=>{active=false;};},[sessionId]);
 if(bytes===null)return null;
 return <div className={v.recording}><video controls preload="metadata" src={`/api/voice-interview/sessions/${encodeURIComponent(sessionId)}/recording`} aria-label="AI interview recording"/><p><Video size={12}/>Camera recording{bytes?` · ${(bytes/1024/1024).toFixed(1)} MB`:""} · staff only</p></div>;
}

export function VoiceInterviewPanel({interviewId,defaultOpen=false,mode:initialMode="audio",title="AI interview"}:{interviewId:number;defaultOpen?:boolean;mode?:AiInterviewMode;title?:string}){
 const [ready,setReady]=useState(false),[maxMinutes,setMaxMinutes]=useState(5),[sessions,setSessions]=useState<Session[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[link,setLink]=useState("");
 const [mode,setMode]=useState<AiInterviewMode>(initialMode);
 const [questions,setQuestions]=useState("Tell me about a project where you used skills relevant to this role.\nWhat technical challenge did you encounter, and how did you resolve it?\nHow did you test your work and check that it met the requirements?"),[minutes,setMinutes]=useState(5),[allow,setAllow]=useState(false),[followups,setFollowups]=useState(true);
 async function load(){const r=await request(`interviews/${interviewId}`);setReady(r.ready);setMaxMinutes(r.live_max_minutes||5);setSessions(r.data);}
 useEffect(()=>{let active=true;request(`interviews/${interviewId}`).then(r=>{if(active){setReady(r.ready);setMaxMinutes(r.live_max_minutes||5);setSessions(r.data);}}).catch(e=>{if(active)setError(String(e));});return()=>{active=false;};},[interviewId]);
 async function action(run:()=>Promise<void>){setBusy(true);setError("");setNotice("");try{await run();await load();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 const createLink=()=>void action(async()=>{const r=await request(`interviews/${interviewId}`,"POST",{questions:questions.split("\n").map(q=>q.trim()).filter(Boolean),minutes,allow_followups:followups,allow_provider_processing:allow});setLink(aiInterviewLink(window.location.origin,r.token,mode));setNotice(`${mode==="video"?"Video":"Audio"} interview link created. Copy it now; it is shown only here. No invitation was sent.`);});
 const copy=(text:string,done:string)=>void navigator.clipboard.writeText(text).then(()=>setNotice(done),()=>setError("Copy failed. Select and copy the text manually."));
 // Minimal layout (prototype language): setup rail on the left, link + sessions on the right.
 return <details className={`card ${v.panel}`} open={defaultOpen}>
  <summary>
   <span className={d.mark} aria-hidden="true">{mode==="video"?<Video size={17}/>:<Mic size={17}/>}</span>
   <div className={d.headText}><h3>{title}</h3><p>Live AI conversation with spoken questions and replies. Review the transcript{mode==="video"?" and recording":""} before deciding.</p></div>
   <span className={`chip ${mode==="video"?"":"grey"}`}>{mode==="video"?"Video · recorded":"Audio only"}</span>
   <span className={v.chev} aria-hidden="true"><HvIcon name="down"/></span>
  </summary>
  <div className={v.body}>
   {!ready&&<div role="status" className="info amber" style={{marginBottom:16}}><HvIcon name="alert"/>Setup required: enable voice interviews and configure OpenAI speech access in the backend.</div>}
   <div className={v.layout}>
    <div className={d.rail}>
     <fieldset disabled={busy}>
      <div><span className={d.label} id={`ai-mode-${interviewId}`}>Interview mode</span>
       <div className={v.seg} role="group" aria-labelledby={`ai-mode-${interviewId}`}>
        <button type="button" aria-pressed={mode==="video"} onClick={()=>{setMode("video");setLink("");}}><Video/>Video</button>
        <button type="button" aria-pressed={mode==="audio"} onClick={()=>{setMode("audio");setLink("");}}><Mic/>Audio</button>
       </div></div>
      <div><span className={d.label} id={`ai-min-${interviewId}`}>Session limit</span>
       <div className={v.seg} role="group" aria-labelledby={`ai-min-${interviewId}`}>
        {[5,10,15].map(n=><button key={n} type="button" disabled={n>maxMinutes} aria-pressed={minutes===n} onClick={()=>setMinutes(n)}>{n} min</button>)}
       </div></div>
      <div><label className={d.label} htmlFor={`ai-q-${interviewId}`}>Questions</label>
       <textarea id={`ai-q-${interviewId}`} data-ui="field" className={v.questions} rows={5} value={questions} onChange={e=>setQuestions(e.target.value)} maxLength={2600}/>
       <p className={d.foot} style={{marginTop:6}}>One per line, up to five. Paste from the question draft if you like.</p></div>
      <label className={d.consent}><input data-ui="field" type="checkbox" checked={followups} onChange={e=>setFollowups(e.target.checked)}/>Allow one AI clarification per question (uses credits).</label>
      <label className={d.consent}><input data-ui="field" type="checkbox" checked={allow} onChange={e=>setAllow(e.target.checked)}/>I reviewed these job-related questions and approve AI processing.</label>
     </fieldset>
     <button data-ui="button" type="button" disabled={busy||!ready||!allow} className={`btn primary ${d.go}`} onClick={createLink}><HvIcon name="link"/>Create interview link</button>
     <p className={d.foot}>Calls are capped at {maxMinutes} minutes and links expire in 3 days. A new link withdraws any unfinished one.{mode==="video"?" The candidate consents before the camera starts; the recording is private to staff.":""}</p>
    </div>

    <div className={v.main} aria-live="polite">
     {error&&<div role="alert" className="info red"><HvIcon name="alert"/>{error}</div>}
     {notice&&<div role="status" className="info green"><HvIcon name="check"/>{notice}</div>}
     {link&&<div className={v.linkBox}><span className={d.label} style={{margin:0}}>Candidate link</span><div className={v.linkRow}><input readOnly value={link} onFocus={e=>e.target.select()} aria-label="Candidate link"/><button data-ui="button" type="button" className="btn sm primary" onClick={()=>copy(link,"Link copied.")}><HvIcon name="copy"/>Copy</button></div></div>}
     <div className={v.sessionsHead}><h4>Sessions{sessions.length?` · ${sessions.length}`:""}</h4><button data-ui="button" type="button" className="btn sm" disabled={busy} onClick={()=>void action(load)}><HvIcon name="refresh"/>{busy?"Working…":"Refresh"}</button></div>
     {!sessions.length?<div className={d.placeholder}><Mic/>No AI interview links yet. Create one to invite the candidate.</div>
     :<div className={v.sessions}>{sessions.map(s=>{
       const entries=s.live_transcript?.length||s.answers.length;
       const tone=s.status==="completed"?"green":s.status==="revoked"||s.status==="expired"?"grey":s.status==="invited"?"blue":"amber";
       return <details key={s.id} className={v.session}>
        <summary><span className={`chip dot ${tone}`}>{s.status.replaceAll("_"," ").replace(/^./,c=>c.toUpperCase())}</span>
         <span className={v.meta}><HvIcon name="msg"/>{entries} {entries===1?"entry":"entries"}</span><span className={v.meta}><HvIcon name="clock"/>{s.minutes} min</span>
         {s.summary&&<span className={v.meta}><HvIcon name="file"/>Summary</span>}
         <span className={v.date}>{new Date(s.created_at).toLocaleDateString()}</span></summary>
        <div className={v.sessionBody}>
         {s.live_error&&<div className="info red"><HvIcon name="alert"/>{s.live_error}</div>}
         <SessionRecording sessionId={s.id}/>
         {s.summary&&<div className={v.summary}><b>Draft for recruiter review</b>{s.summary.overview}{!!s.summary.follow_up.length&&<ul>{s.summary.follow_up.map((item,i)=><li key={i}>{item}</li>)}</ul>}</div>}
         {s.live_transcript?.length?<div className={v.chat}>{s.live_transcript.map(m=><div key={m.id} className={`${v.msg} ${m.role==="candidate"?v.me:""}`}><small>{m.role==="candidate"?"Candidate":"AI interviewer"}</small>{m.text}</div>)}</div>
          :s.answers.length?<div className={v.qa}>{s.answers.map((a,i)=><div key={i}><b>{i+1}. {a.question}</b><p>{a.answer}</p>{a.followup&&<small>AI follow-up</small>}</div>)}</div>
          :<div className={v.qa}>{s.questions.map((q,i)=><div key={i}><b>{i+1}. {q}</b></div>)}<p className={d.note}>No answers yet.</p></div>}
         <div className={v.acts}>
          {entries>0&&!s.summary&&s.status!=="revoked"&&<button data-ui="button" type="button" className="btn sm" disabled={busy} onClick={()=>void action(async()=>{await request(`sessions/${s.id}/summary`,"POST",{});})}><HvIcon name="spark"/>Generate summary</button>}
          {s.status!=="revoked"&&<button data-ui="button" type="button" className="btn sm" disabled={busy} onClick={()=>void action(async()=>{await request(`sessions/${s.id}`,"DELETE");setLink("");})}><HvIcon name="x"/>Withdraw link</button>}
         </div>
        </div>
       </details>;})}</div>}
    </div>
   </div>
  </div>
 </details>;
}
