const fs=require('node:fs'),path=require('node:path');
async function main(){
 const tab=await(await fetch('http://127.0.0.1:9230/json/new?about:blank',{method:'PUT'})).json();
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let id=0;const pending=new Map();ws.onmessage=event=>{const msg=JSON.parse(event.data),task=pending.get(msg.id);if(task){pending.delete(msg.id);msg.error?task.reject(msg.error):task.resolve(msg.result)}};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});ws.send(JSON.stringify({id:key,method,params}))});
 const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.text);return result.result.value};
 const waitFor=async expression=>{for(let i=0;i<60;i++){if(await evaluate(expression))return;await new Promise(resolve=>setTimeout(resolve,100))}throw Error('Timed out: '+expression)};
 const results=[];await send('Page.enable');
 for(const width of [1440,390]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:width<500});
  await send('Page.navigate',{url:'file:///'+path.resolve('test-output/job-import/index.html').replaceAll('\\','/')});
  await waitFor(`!!document.querySelector('[name="title"]')&&![...document.querySelectorAll('button')].find(x=>x.textContent==='Save draft').disabled`);
  const initial=await evaluate(`({noPositionSetup:!document.body.textContent.includes('Add position')&&!document.querySelector('[name="position_id"]'),noLogo:!document.querySelector('[name="logo"]'),jobTypes:[...document.querySelector('[name="job_type"]').options].map(o=>o.value).filter(Boolean),workModes:[...document.querySelector('[name="work_mode"]').options].map(o=>o.value).filter(Boolean),experienceOptions:document.querySelector('[name="experience_years"]').options.length,countOptions:document.querySelector('[name="no_of_openings"]').options.length,overflow:document.documentElement.scrollWidth>innerWidth})`);
  await evaluate(`document.querySelector('[name="title"]').value='Keep my title';const transfer=new DataTransfer();transfer.items.add(new File(['synthetic'],'job.docx'));const input=document.querySelector('#job-document');input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));`);
  await waitFor(`![...document.querySelectorAll('button')].find(x=>x.textContent==='Fill fields').disabled`);
  const selectedStatus=await evaluate(`document.querySelector('.job-import').dataset.status==='selected'&&document.querySelector('.job-import-status').textContent.includes('File selected')`);
  await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Fill fields').click()`);
  await waitFor(`document.querySelector('.job-import').dataset.status==='reading'`);
  const readingStatus=await evaluate(`document.querySelector('.job-import').getAttribute('aria-busy')==='true'&&document.querySelector('.job-import-status').textContent.includes('Reading')`);
  await waitFor(`document.querySelector('[name="company_name"]').value==='Synthetic Co'`);
  const completedStatus=await evaluate(`document.querySelector('.job-import').dataset.status==='complete'&&document.querySelector('.job-import-status').textContent.includes('Processed')&&document.querySelector('.job-import-file-copy strong').textContent==='job.docx'`);
  const imported=await evaluate(`({title:document.querySelector('[name="title"]').value,description:document.querySelector('[name="description"]').value,positions:document.querySelector('[name="no_of_openings"]').value,skills:document.querySelector('[name="required_skills"]').value,overflow:document.documentElement.scrollWidth>innerWidth})`);
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync('test-output/job-import/form-'+width+'.png',Buffer.from(shot.data,'base64'));
  // Failed extraction must leave all values intact and allow retry/save.
  await evaluate(`window.failImport=true;[...document.querySelectorAll('button')].find(x=>x.textContent==='Fill fields').click()`);
  await waitFor(`document.body.textContent.includes('The document could not be read.')`);
  const preserved=await evaluate(`document.querySelector('[name="title"]').value==='Keep my title'&&document.querySelector('[name="no_of_openings"]').value==='3'&&document.querySelector('.job-import').dataset.status==='failed'`);
  await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Save draft').click()`);
  await waitFor(`!!window.savedBody`);
  const saved=await evaluate(`window.savedBody`);
  const passed=initial.noPositionSetup&&initial.noLogo&&initial.countOptions===100&&initial.experienceOptions===52&&initial.jobTypes.join('|')==='Full-Time|Contract|Free-lancing'&&initial.workModes.join('|')==='Work from Home|Hybrid|Work from Office'&&!initial.overflow&&!imported.overflow&&preserved&&imported.title==='Keep my title'&&imported.positions==='3'&&imported.skills==='Python, SQL'&&saved.title==='Keep my title'&&saved.job_details.no_of_openings===3&&saved.job_details.job_type==='Contract'&&saved.job_details.work_mode==='Work from Home'&&saved.job_details.currency==='INR'&&saved.job_details.experience_years===3&&saved.job_details.notice_period==='30 days'&&!('logo' in saved.job_details)&&saved.description===imported.description&&!('position_id' in saved);
  results.push({width,passed:passed&&selectedStatus&&readingStatus&&completedStatus,initial,imported,preserved,saved,selectedStatus,readingStatus,completedStatus});
 }
 await send('Page.navigate',{url:'file:///'+path.resolve('test-output/job-import/index.html').replaceAll('\\','/')+'?edit=true'});
 await waitFor(`document.querySelector('[name="title"]')?.value==='Existing role'`);
 const existing=await evaluate(`({type:document.querySelector('[name="job_type"]').value,mode:document.querySelector('[name="work_mode"]').value,experience:document.querySelector('[name="experience_years"]').value,currency:document.querySelector('[name="currency"]').value,noLogo:!document.querySelector('[name="logo"]')})`);
 await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Save draft').click()`);
 await waitFor(`!!window.savedBody`);
 const edited=await evaluate('window.savedBody');
 results.push({width:'edit-existing',passed:existing.type==='Full-Time'&&existing.mode==='Work from Office'&&existing.experience==='0'&&existing.currency==='SEK'&&existing.noLogo&&edited.job_details.logo==='google'&&edited.job_details.experience_years===0&&edited.job_details.currency==='SEK'&&edited.job_details.notice_period==='45 days'});
 fs.writeFileSync('test-output/job-import/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(({width,passed})=>({width,passed}))));
 await send('Browser.close');ws.close();if(results.some(result=>!result.passed))process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1});
