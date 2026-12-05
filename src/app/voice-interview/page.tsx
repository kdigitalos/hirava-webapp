"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HvIcon } from "@/features/hv/HvIcon";
import styles from "./voice.module.css";

type Entry={id:string;role:string;text:string};
type State={status:string;title:string;minutes:number;deadline:string|null;live_used:boolean;live_error:string|null;live_transcript:Entry[]};
type Check="pending"|"ok"|"failed";
type Upload={state:"idle"|"uploading"|"done"|"failed";progress:number;message:string;retry?:boolean};

/** Matches MAX_RECORDING_BYTES in the backend and the API proxy cap. */
const MAX_RECORDING_BYTES=150*1024*1024;
const METER_BARS=12;
const UPLOAD_PATH="/api/voice-interview/public/recording";

/** The first recording format this browser supports, preferring WebM. */
function recordingMime():string|null{
 if(typeof MediaRecorder==="undefined")return null;
 for(const type of ["video/webm;codecs=vp8,opus","video/webm;codecs=vp9,opus","video/webm","video/mp4;codecs=avc1,mp4a.40.2","video/mp4"]){
  try{if(MediaRecorder.isTypeSupported(type))return type;}catch{/* try the next format */}
 }
 return null;
}

/** Keep the whole interview (plus a two-minute grace period) under the upload cap. */
function videoBitrate(minutes:number){
 const seconds=Math.max(5,minutes||15)*60+120;
 return Math.round(Math.min(1_500_000,Math.max(250_000,(MAX_RECORDING_BYTES*0.92*8)/seconds-64_000)));
}

export default function VoiceInterviewPage(){
 const token=useRef(""),peer=useRef<RTCPeerConnection|null>(null),stream=useRef<MediaStream|null>(null),speaker=useRef<HTMLAudioElement|null>(null),alive=useRef(false),connecting=useRef(false);
 const audioCtx=useRef<AudioContext|null>(null),analyser=useRef<AnalyserNode|null>(null),mixer=useRef<MediaStreamAudioDestinationNode|null>(null),remote=useRef<MediaStream|null>(null),remoteWired=useRef(false);
 const recorder=useRef<MediaRecorder|null>(null),chunks=useRef<Blob[]>([]),recordedBlob=useRef<Blob|null>(null),meterEl=useRef<HTMLDivElement|null>(null),meterFrame=useRef(0),ending=useRef(false);
 const [state,setState]=useState<State|null>(null),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[connected,setConnected]=useState(false),[muted,setMuted]=useState(false),[phase,setPhase]=useState("Ready when you are"),[error,setError]=useState(""),[now,setNow]=useState(0),[entries,setEntries]=useState<Entry[]>([]),[audioBlocked,setAudioBlocked]=useState(false);
 const [video,setVideo]=useState(false),[recordConsent,setRecordConsent]=useState(false),[step,setStep]=useState<"consent"|"check">("consent"),[media,setMedia]=useState<MediaStream|null>(null);
 const [camCheck,setCamCheck]=useState<Check>("pending"),[micCheck,setMicCheck]=useState<Check>("pending"),[deviceError,setDeviceError]=useState(""),[recording,setRecording]=useState(false);
 const [upload,setUpload]=useState<Upload>({state:"idle",progress:0,message:""});
 async function call(action:string,body:unknown={}):Promise<State&{sdp:string;deadline:string}>{
  const r=await fetch(`/api/voice-interview/public/${action}`,{method:"POST",headers:{"Content-Type":"application/json","x-interview-token":token.current},body:JSON.stringify(body),cache:"no-store"});
  const data=await r.json();if(!r.ok)throw new Error(typeof data.detail==="string"?data.detail:"Unable to continue the interview.");return data;
 }
 /** Stop every camera/microphone track, the peer connection and the audio graph. */
 function disconnect(){
  if(recorder.current&&recorder.current.state!=="inactive"){try{recorder.current.stop();}catch{/* already stopped */}}
  recorder.current=null;
  stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;
  if(peer.current){peer.current.onconnectionstatechange=null;peer.current.close();peer.current=null;}
  if(speaker.current)speaker.current.srcObject=null;
  cancelAnimationFrame(meterFrame.current);
  void audioCtx.current?.close().catch(()=>{});audioCtx.current=null;analyser.current=null;mixer.current=null;remote.current=null;remoteWired.current=false;
  setMedia(null);setRecording(false);
 }
 useEffect(()=>{
  alive.current=true;token.current=window.location.hash.slice(1);
  const isVideo=new URLSearchParams(window.location.search).get("mode")==="video";
  void Promise.resolve().then(async()=>{
   setVideo(isVideo);
   if(!/^[a-f0-9]{64}$/.test(token.current))throw new Error("Open the full private link supplied by your recruiter.");
   const s=await call("state");if(alive.current){setState(s);setEntries(s.live_transcript||[]);}
  }).catch(e=>{if(alive.current)setError(e.message);});
  const clock=setInterval(()=>setNow(Date.now()),1000);
  return()=>{alive.current=false;clearInterval(clock);disconnect();};
 },[]);
 // Warn before closing the tab while the camera is live or the recording is still uploading.
 useEffect(()=>{
  if(!connected&&upload.state!=="uploading")return;
  const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};
  window.addEventListener("beforeunload",warn);
  return()=>window.removeEventListener("beforeunload",warn);
 },[connected,upload.state]);

 /** Mic level meter: one animation loop drives whichever meter is on screen. */
 function runMeter(){
  cancelAnimationFrame(meterFrame.current);
  const samples=new Uint8Array(256);
  const tick=()=>{
   const node=analyser.current,el=meterEl.current;
   if(node&&el){
    node.getByteTimeDomainData(samples);
    let sum=0;for(const v of samples){const d=(v-128)/128;sum+=d*d;}
    const level=Math.min(1,Math.sqrt(sum/samples.length)*4);
    Array.from(el.children).forEach((bar,i)=>{(bar as HTMLElement).style.height=`${4+Math.max(0,level*24-i*1.4)}px`;});
    if(level>0.06)setMicCheck(c=>c==="pending"?"ok":c);
   }
   meterFrame.current=requestAnimationFrame(tick);
  };
  meterFrame.current=requestAnimationFrame(tick);
 }
 const attachVideo=useCallback((el:HTMLVideoElement|null)=>{
  if(el&&media&&el.srcObject!==media){el.srcObject=media;void el.play().catch(()=>{});}
 },[media]);

 /** Video mode: open camera + microphone once, preview them, and reuse them for the interview. */
 async function checkDevices(){
  // Create the audio context inside the click so browsers let it run.
  const ctx=new AudioContext();
  disconnect();
  audioCtx.current=ctx;
  setStep("check");setDeviceError("");setCamCheck("pending");setMicCheck("pending");
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error("Use HTTPS or localhost in a browser with camera and microphone support.");
   if(!recordingMime())throw new Error("This browser cannot record video. Use a current version of Chrome, Edge, Firefox or Safari.");
   const devices=await navigator.mediaDevices.getUserMedia({
    audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},
    video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:24,max:30},facingMode:"user"},
   });
   if(!alive.current||audioCtx.current!==ctx){devices.getTracks().forEach(t=>t.stop());return;}
   stream.current=devices;setMedia(devices);
   setCamCheck(devices.getVideoTracks().some(t=>t.readyState==="live")?"ok":"failed");
   if(!devices.getAudioTracks().length){setMicCheck("failed");throw new Error("No microphone was found.");}
   const node=ctx.createAnalyser();node.fftSize=256;
   ctx.createMediaStreamSource(new MediaStream(devices.getAudioTracks())).connect(node);
   analyser.current=node;
   await ctx.resume().catch(()=>{});
   runMeter();
  }catch(e){
   const denied=e instanceof DOMException&&(e.name==="NotAllowedError"||e.name==="SecurityError");
   setCamCheck(c=>c==="ok"?c:"failed");setMicCheck(c=>c==="ok"?c:"failed");
   setDeviceError(denied?"Camera or microphone access was blocked. Allow both in your browser's site settings, then try again.":e instanceof Error?e.message:"Could not open your camera and microphone.");
  }
 }

 /** Build the recording: camera video + a mix of the candidate's mic and the AI interviewer's voice. */
 function wireRemote(){
  const ctx=audioCtx.current,dest=mixer.current,incoming=remote.current;
  if(!ctx||!dest||!incoming||remoteWired.current||!incoming.getAudioTracks().length)return;
  try{ctx.createMediaStreamSource(incoming).connect(dest);remoteWired.current=true;}catch{/* recording keeps the candidate's audio */}
 }
 function startRecording(devices:MediaStream,minutes:number){
  const ctx=audioCtx.current,type=recordingMime();
  if(!ctx||!type)throw new Error("This browser cannot record video.");
  const dest=ctx.createMediaStreamDestination();mixer.current=dest;
  ctx.createMediaStreamSource(new MediaStream(devices.getAudioTracks())).connect(dest);
  wireRemote();
  const composed=new MediaStream([...devices.getVideoTracks(),...dest.stream.getAudioTracks()]);
  const rec=new MediaRecorder(composed,{mimeType:type,videoBitsPerSecond:videoBitrate(minutes),audioBitsPerSecond:64_000});
  chunks.current=[];recordedBlob.current=null;
  rec.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data);};
  rec.start(1000);
  recorder.current=rec;setRecording(true);
 }
 /** Stop the recorder and wait for its final chunk. */
 async function stopRecording():Promise<Blob|null>{
  const rec=recorder.current;recorder.current=null;setRecording(false);
  if(!rec)return null;
  const type=(rec.mimeType||recordingMime()||"video/webm").split(";")[0];
  if(rec.state!=="inactive")await new Promise<void>(resolve=>{
   const timeout=setTimeout(resolve,4000);
   rec.onstop=()=>{clearTimeout(timeout);resolve();};
   try{rec.stop();}catch{clearTimeout(timeout);resolve();}
  });
  const blob=new Blob(chunks.current,{type});chunks.current=[];
  return blob.size?blob:null;
 }
 function sendRecording(){
  const blob=recordedBlob.current;if(!blob)return;
  if(blob.size>MAX_RECORDING_BYTES){setUpload({state:"failed",progress:0,message:"The recording is larger than 150 MB and cannot be uploaded. Contact your recruiter.",retry:false});return;}
  setUpload({state:"uploading",progress:0,message:""});
  const xhr=new XMLHttpRequest();
  xhr.open("POST",UPLOAD_PATH);
  xhr.setRequestHeader("Content-Type",blob.type||"video/webm");
  xhr.setRequestHeader("x-interview-token",token.current);
  xhr.upload.onprogress=e=>{if(e.lengthComputable)setUpload({state:"uploading",progress:Math.min(99,Math.round(e.loaded/e.total*100)),message:""});};
  xhr.onload=()=>{
   if(xhr.status>=200&&xhr.status<300){setUpload({state:"done",progress:100,message:""});recordedBlob.current=null;return;}
   let message="The server did not accept the recording.";
   try{const data=JSON.parse(xhr.responseText);if(typeof data.detail==="string")message=data.detail;}catch{/* keep the generic message */}
   setUpload({state:"failed",progress:0,message,retry:true});
  };
  xhr.onerror=()=>setUpload({state:"failed",progress:0,message:"Network error while uploading.",retry:true});
  xhr.send(blob);
 }
 /** Wrap up after End, the deadline, a lost connection or the server ending the interview. */
 async function wrapUp(finish:boolean){
  if(ending.current)return;ending.current=true;
  setConnected(false);setBusy(true);setPhase(finish?"Ending interview...":"Interview ended");
  try{
   const blob=await stopRecording();
   disconnect();
   if(blob)recordedBlob.current=blob;
   if(finish){
    try{const s=await call("finish");setState(s);setEntries(s.live_transcript||[]);setPhase("Interview ended");}
    catch(e){setError(e instanceof Error?e.message:"Unable to confirm completion. Your microphone is off.");}
   }
   if(blob)sendRecording();
  }finally{ending.current=false;if(alive.current)setBusy(false);}
 }
 useEffect(()=>{
  if(!connected)return;
  let stopped=false;
  const timer=setInterval(()=>{void call("state").then(s=>{
   if(stopped)return;setState(s);setEntries(s.live_transcript||[]);
   if(s.status!=="active")void wrapUp(false);
   else if(s.deadline&&new Date(s.deadline).getTime()<=Date.now())void wrapUp(true);
  }).catch(()=>{if(!stopped){setError("Connection lost. Saved transcript entries remain available. Contact your recruiter.");void wrapUp(false);}});},2500);
  return()=>{stopped=true;clearInterval(timer);};
  // wrapUp only touches refs and state setters, so the poll does not need to restart.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[connected]);
 async function start(){
  if(connecting.current)return;connecting.current=true;setBusy(true);setError("");setPhase(video?"Connecting to your interviewer...":"Connecting your microphone...");
  let allocated=false;
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw new Error("Use HTTPS or localhost in a browser with microphone support.");
   let devices:MediaStream;
   if(video){
    const current=stream.current;
    if(!current||!current.getTracks().every(t=>t.readyState==="live")||!current.getVideoTracks().length)throw new Error("Your camera or microphone stopped. Run the device check again.");
    devices=current;
    await audioCtx.current?.resume().catch(()=>{});
   }else{
    devices=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    if(!alive.current){devices.getTracks().forEach(t=>t.stop());return;}
    stream.current=devices;
   }
   const pc=new RTCPeerConnection();peer.current=pc;
   pc.ontrack=e=>{
    if(speaker.current){speaker.current.srcObject=e.streams[0];void speaker.current.play().catch(()=>setAudioBlocked(true));}
    remote.current=e.streams[0]??new MediaStream([e.track]);wireRemote();
   };
   // Only the microphone goes to the AI interviewer; the camera stays local for the recording.
   const mic=new MediaStream(devices.getAudioTracks());
   for(const track of mic.getAudioTracks()){track.enabled=false;pc.addTrack(track,mic);}
   const events=pc.createDataChannel("oai-events");
   events.onmessage=e=>{
    let event;try{event=JSON.parse(e.data);}catch{return;}
    if(event.type==="input_audio_buffer.speech_started")setPhase("Listening to you");
    if(event.type==="input_audio_buffer.speech_stopped")setPhase("Thinking...");
    if(event.type==="output_audio_buffer.started")setPhase("Interviewer speaking");
    if(event.type==="output_audio_buffer.stopped")setPhase("Listening to you");
    if(event.type==="error")setError("The voice service reported a problem. End the interview if the conversation does not continue.");
   };
   const offer=await pc.createOffer();await pc.setLocalDescription(offer);
   setPhase("Connecting to your interviewer...");
   const result=await call("live",{sdp:offer.sdp,consent:consent&&(!video||recordConsent)});allocated=true;
   if(!alive.current){disconnect();await call("finish");return;}
   await pc.setRemoteDescription({type:"answer",sdp:result.sdp});
   await new Promise<void>((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error("The live connection timed out. Contact your recruiter.")),20000);
    pc.onconnectionstatechange=()=>{
     if(pc.connectionState==="connected"){clearTimeout(timeout);resolve();}
     if(pc.connectionState==="failed"||pc.connectionState==="closed"){clearTimeout(timeout);reject(new Error("The audio connection failed."));}
    };
    if(pc.connectionState==="connected"){clearTimeout(timeout);resolve();}
   });
   const s=await call("live-ready");devices.getAudioTracks().forEach(t=>{t.enabled=true;});
   if(video){
    try{startRecording(devices,s.minutes);}
    catch{setError("Recording could not start in this browser. The interview continues, but no video will be saved. Tell your recruiter.");}
   }
   setState(s);setConnected(true);setMuted(false);setPhase("Interviewer is joining...");
   pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed"){setError("Your audio connection was lost. Contact your recruiter for a new link.");void wrapUp(true);}};
  }catch(e){disconnect();if(allocated)await call("finish").catch(()=>{});setError(e instanceof Error?e.message:"Could not start the live interview.");setPhase("Not connected");setStep("consent");
   void call("state").then(s=>{if(alive.current)setState(s);}).catch(()=>{});
  }finally{connecting.current=false;if(alive.current)setBusy(false);}
 }
 const remaining=state?.deadline&&now?Math.max(0,Math.ceil((new Date(state.deadline).getTime()-now)/1000)):0;
 const failed=state?.status==="failed"||(state?.status==="completed"&&!!state.live_error&&entries.length===0);
 const done=state?.status==="completed"||failed;
 const interrupted=done&&!!state?.live_error&&!failed;
 const heading=failed?"Your interview could not start.":interrupted?"Your interview was interrupted.":done?"Thank you. Your interview has ended.":connected?muted?"Microphone muted":phase:video?"A video conversation about your experience":"A conversation about your experience";
 const meter=<div className="meter" ref={meterEl} aria-hidden="true">{Array.from({length:METER_BARS},(_,i)=><i key={i}/>)}</div>;
 const checkLabel=(c:Check,ok:string)=>c==="ok"?ok:c==="failed"?"Not working":"Checking...";
 const checkTone=(c:Check)=>c==="ok"?"green":c==="failed"?"red":"grey";
 const preStart=!done&&!connected&&state&&!state.live_used;
 const consentReady=consent&&(!video||recordConsent);
 const paneState=connected&&!muted?phase==="Interviewer speaking"?"speaking":phase==="Listening to you"?"listening":"":"";
 const aiPane=<section className={`ai-pane ${paneState}`} aria-label="AI interviewer"><div className="orb"/><div className="ai-name">AI interviewer</div><div className="ai-state">{state?.title||"Your interview"}</div><h2 data-ui="section-title" className="caption" role="status" style={{color:"inherit"}}>{heading}</h2></section>;
 const controls=connected&&<div className="card" style={{padding:14}}>
  <div className="bar"><span className="timer" role="status">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")} remaining</span><span style={{fontSize:12,color:"var(--muted)"}}>{muted?"Your microphone is off":"Speak naturally"}</span><span style={{flex:1}}/>
   <button data-ui="button" type="button" className="btn sm" onClick={()=>{const next=!muted;stream.current?.getAudioTracks().forEach(t=>{t.enabled=!next;});setMuted(next);}}><HvIcon name="phone"/>{muted?"Unmute":"Mute"}</button>
   <button data-ui="button" type="button" className="btn sm no" disabled={busy} onClick={()=>void wrapUp(true)}><HvIcon name="x"/>End interview</button></div>
  {audioBlocked&&<button data-ui="button" type="button" className="btn sm" style={{marginTop:12}} onClick={()=>void speaker.current?.play().then(()=>setAudioBlocked(false)).catch(()=>setError("Allow audio playback in your browser."))}><HvIcon name="bell"/>Enable speaker audio</button>}
 </div>;
 // Markup and classes follow the approved prototype (new screens/ai-interview.html); the interview, device check, recording and upload logic are unchanged.
 return <div className="hv" data-page="ai-interview">
  <div className="top"><Image src="/brand/hirava-reference.png" alt="" width={44} height={26}/><strong>HIRAVA</strong><span style={{fontSize:12,color:"var(--muted)"}}>Candidate interview</span><span className="chip" style={{marginLeft:"auto"}}>{video?"LIVE AI VIDEO INTERVIEW":"LIVE AI INTERVIEW"} · L1 SCREENING</span></div>
  <main className="col">
  <audio ref={speaker} autoPlay playsInline />
  {(state?.live_error||error)&&<div className="info red" role="alert"><HvIcon name="alert"/>{state?.live_error||error}</div>}
  {!state&&!error&&<div role="status" className="empty"><HvIcon name="clock"/>Loading your interview...</div>}

  {preStart&&step==="consent"&&<div className="intro">
   <div className="card"><span className="eyebrow">{video?"Live AI video interview":"Live AI interview"} · L1 screening</span><h1 data-ui="title" style={{fontSize:26,letterSpacing:"-.6px",marginTop:6}}>{state?.title||"Your interview"}</h1>
    <p style={{fontSize:13,fontWeight:600,marginTop:6}}>{heading}</p>
    <p className={styles.copy}>Start once and speak naturally. Your AI interviewer asks questions aloud, listens and responds automatically. You can interrupt, mute your microphone or end at any time.</p>
    <p className={styles.copy}>{video?"This is an AI-generated voice. Live audio is processed by our AI provider and automatically transcribed for the recruiter. Transcripts may contain recognition errors. A recruiter makes the hiring decision. Contact your recruiter if you prefer a human interview."
     :"This is an AI-generated voice. Live audio is processed by our AI provider and automatically transcribed for the recruiter. Transcripts may contain recognition errors. Hirava saves the text, not raw audio. A recruiter makes the hiring decision. Contact your recruiter if you prefer a human interview."}</p>
   </div>
   <div className="card" style={{display:"flex",flexDirection:"column"}}><div className="ch"><h3>Before you start</h3></div>
    {video?<>
     <label className="ck"><input data-ui="field" type="checkbox" className="chk" checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={busy}/>I agree to the live AI interview and the AI processing and transcription of my audio described above.</label>
     <p className={styles.copy}><strong>Video recording.</strong> This is a video interview. Your camera and microphone are recorded for the whole interview, together with the AI interviewer&apos;s voice. When the interview ends the recording is uploaded to Hirava and shared with the recruiting team reviewing your application. Only your microphone audio is sent to the AI provider; your camera video is not.</p>
     <label className="ck" style={{marginTop:10}}><input data-ui="field" type="checkbox" className="chk" checked={recordConsent} onChange={e=>setRecordConsent(e.target.checked)} disabled={busy}/>I agree that my camera and microphone are recorded during this interview and that the recording is stored for my recruiter to review.</label>
     <button data-ui="button" type="button" className="btn primary" style={{marginTop:"auto",justifyContent:"center"}} disabled={!consentReady||busy} onClick={()=>void checkDevices()}><HvIcon name="video"/>Check camera and microphone</button>
    </>:<>
     <label className="ck"><input data-ui="field" type="checkbox" className="chk" checked={consent} onChange={e=>setConsent(e.target.checked)} disabled={busy}/>I agree to the live AI interview and audio/transcript processing described above.</label>
     <button data-ui="button" type="button" className="btn primary" style={{marginTop:"auto",justifyContent:"center"}} disabled={!consent||busy} onClick={()=>void start()}><HvIcon name="phone"/>{busy?"Connecting...":"Start live interview"}</button>
    </>}
   </div>
  </div>}

  {preStart&&video&&step==="check"&&<div className="intro">
   <div className="cam">{media?<video ref={attachVideo} autoPlay muted playsInline />:<div className="ph"><HvIcon name="video"/>Camera preview appears here</div>}</div>
   <div className="card" style={{display:"flex",flexDirection:"column"}}><div className="ch"><h3>Device check</h3><p>Make sure we can see and hear you. Say a few words and watch the level meter move.</p></div>
    <div className="checks">
     <div className="ck"><HvIcon name="video"/>Camera<span className={`st chip ${checkTone(camCheck)}`}>{checkLabel(camCheck,"Working")}</span></div>
     <div className="ck"><HvIcon name="phone"/>Microphone<div style={{marginLeft:12}}>{meter}</div><span className={`st chip ${checkTone(micCheck)}`}>{checkLabel(micCheck,"Working")}</span></div>
    </div>
    {deviceError&&<div className="info red" role="alert" style={{marginTop:10}}><HvIcon name="alert"/>{deviceError}</div>}
    {micCheck==="pending"&&camCheck==="ok"&&<p style={{fontSize:11.5,color:"var(--muted)",marginTop:10}}>We have not heard you yet. You can still start if your microphone is working.</p>}
    <div style={{display:"flex",gap:8,marginTop:"auto",paddingTop:14,flexWrap:"wrap"}}>
     <button data-ui="button" type="button" className="btn primary" style={{flex:1,justifyContent:"center"}} disabled={busy||camCheck!=="ok"||micCheck==="failed"||!media} onClick={()=>void start()}><HvIcon name="phone"/>{busy?"Connecting...":"Start video interview"}</button>
     <button data-ui="button" type="button" className="btn" disabled={busy} onClick={()=>void checkDevices()}><HvIcon name="refresh"/>Check again</button>
    </div>
   </div>
  </div>}

  {connected&&(video?<div className="room">
   {aiPane}
   <div className="mepane">
    <section className="cam" aria-label="Your camera">
     <video ref={attachVideo} autoPlay muted playsInline />
     {recording&&<span className="rec" role="status">REC</span>}
     <span className={styles.selfLabel}>You{muted?" · muted":""}</span>
     <div className={styles.selfMeter}>{meter}</div>
    </section>
    {controls}
   </div>
  </div>:<>{aiPane}{controls}</>)}

  {!preStart&&!connected&&state&&<div className="card done">
   <div className="big" style={failed||interrupted?{background:"var(--red-bg)",color:"var(--red)"}:undefined}><HvIcon name={failed||interrupted?"alert":done?"check":"clock"}/></div>
   <h1 data-ui="title" style={{fontSize:24,letterSpacing:"-.5px"}}>{state.title||"Your interview"}</h1>
   <p style={{fontSize:14,fontWeight:600,marginTop:6}}>{heading}</p>
   {done&&<p className={styles.copy}>{entries.length===0?"No conversation transcript was saved. Your application status has not changed. Contact your recruiter for a new interview link.":"Your recruiter can review the saved transcript. Automatic transcription is a review aid and does not change your application status."}</p>}
  </div>}

  {upload.state!=="idle"&&<div className={`info ${upload.state==="failed"?"red":upload.state==="done"?"green":""}`} role="status">
   {upload.state==="uploading"&&<><HvIcon name="upload"/><div style={{flex:1}}><b>Uploading your recording… {upload.progress}%</b><p>Keep this page open until the upload finishes.</p><span className="track" style={{display:"block",marginTop:8,height:6}}><i style={{width:`${upload.progress}%`}}/></span></div></>}
   {upload.state==="done"&&<><HvIcon name="check"/><div><b>Uploaded</b><p>Your recording was saved for your recruiter. You can close this page.</p></div></>}
   {upload.state==="failed"&&<><HvIcon name="alert"/><div><b>Upload failed — retry</b><p>{upload.message}{upload.retry?" Keep this page open and try again.":""}</p>{upload.retry&&<button data-ui="button" type="button" className="btn sm" style={{marginTop:8}} onClick={()=>sendRecording()}><HvIcon name="refresh"/>Retry upload</button>}</div></>}
  </div>}
  {state?.live_used&&!connected&&!done&&!busy&&<div className="info amber" style={{alignItems:"center",flexWrap:"wrap"}}><HvIcon name="alert"/><span style={{flex:1,minWidth:200}}>This link has already started a live call. Return to the original tab or contact your recruiter for a new link.</span><button data-ui="button" type="button" className="btn sm" onClick={()=>void wrapUp(true)}>End the previous call</button></div>}
  {entries.length>0&&<details className="exp"><summary>Conversation transcript · automatic transcription</summary><div style={{display:"flex",flexDirection:"column",gap:10}}>{entries.map(t=><div key={t.id}><b>{t.role==="candidate"?"You":"AI interviewer"}</b><p style={{marginTop:2}}>{t.text}</p></div>)}</div></details>}
 </main></div>;
}
