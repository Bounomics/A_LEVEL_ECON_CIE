import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID, randomInt } from 'node:crypto';

const here=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(process.env.BANK_ROOT || path.join(here,'..'));
const raw=await readFile(path.join(repo,'question-bank/data.js'),'utf8');
const bank=JSON.parse(raw.trim().replace(/^const bank\s*=\s*/, '').replace(/;$/, ''));
const as=bank.filter(q=>q.level==='AS' && /^9708_[sw]\d{2}_qp_1\d_Q\d{2}$/.test(q.id));
const scored=as.filter(q=>/^[ABCD]$/.test(q.answer));
const byId=new Map(scored.map(q=>[q.id,q]));
if(!scored.length || byId.size!==scored.length) throw Error('Missing or duplicate AS question IDs');
const units=[...new Map(scored.filter(q=>/^\d\.\d$/.test(q.unit)).map(q=>[q.unit,q.topic]))].map(([id,title])=>({id,title,count:scored.filter(q=>q.unit===id).length}));
const students=['Demo A','Demo B','Demo C'];
const sessions=new Map(), attempts=new Map(), records=[];
const allowed=new Set(['A','B','C','D']);
const imagePath=q=>path.join(repo,'PAPER_1_MCQ_IMAGES',q.session.toUpperCase(),q.id+'.png');
const publicQ=q=>({id:q.id,unit:q.unit,topic:q.topic,image:'/image/'+q.id,ref:`${q.session[0]==='s'?'May/June':'Oct/Nov'} 20${q.session.slice(1)} · 9708/${q.variant} · Q${q.n}`});
const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))};
function fail(status,message){throw Object.assign(Error(message),{status})}
async function body(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>16000) fail(413,'Request too large')}try{return JSON.parse(raw||'{}')}catch{fail(400,'Invalid JSON')}}
function shuffle(rows){const a=[...rows];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function latest(student){const map=new Map();for(const r of records.filter(r=>r.student===student)) for(const q of r.items)map.set(q.id,q.correct);return map}
function pool(student,filter){const unitSet=new Set(Array.isArray(filter.units)?filter.units.filter(u=>units.some(x=>x.id===u)):[]);const mixed=filter.mixed===true;const missed=latest(student);return scored.filter(q=>(unitSet.has(q.unit)||(mixed&&q.unit==='Mixed revision'))&&(!filter.year||q.session.slice(1)===filter.year)&&(!filter.session||q.session[0]===filter.session)&&(!filter.retry||missed.get(q.id)===false))}
function stats(rows){const all=rows.flatMap(r=>r.items), groups=new Map();for(const q of all){const v=groups.get(q.unit)||{unit:q.unit,attempted:0,correct:0};v.attempted++;v.correct+=Number(q.correct);groups.set(q.unit,v)}return {tests:rows.length,attempted:all.length,correct:all.filter(q=>q.correct).length,topics:[...groups.values()].sort((a,b)=>a.correct/a.attempted-b.correct/b.attempted)}}
function finish(a){if(a.result)return a.result;const items=a.ids.map(id=>{const q=byId.get(id),pick=a.picks[id]||null;return {id,unit:q.unit,topic:q.topic,pick,answer:q.answer,correct:pick===q.answer,ref:publicQ(q).ref}});const result={id:a.id,student:a.student,mode:a.mode,started:a.start,finished:Date.now(),items,score:items.filter(q=>q.correct).length,total:items.length};a.result=result;records.push(result);return result}
function expire(a){if(a.deadline&&Date.now()>=a.deadline)finish(a)}
function view(a){expire(a);return {id:a.id,mode:a.mode,deadline:a.deadline,questions:a.ids.map(id=>publicQ(byId.get(id))),picks:a.picks,checked:a.mode==='revision'?Object.fromEntries([...a.checked].map(id=>[id,{answer:byId.get(id).answer,correct:a.picks[id]===byId.get(id).answer}])):{},result:a.result||null}}
function owned(id,sid){const a=attempts.get(id);if(!a||a.sid!==sid)fail(404,'Attempt not found');expire(a);return a}
async function handler(req,res){try{
 const url=new URL(req.url,'http://localhost'), p=url.pathname;
 // Local-only demo, not authentication. Never bind publicly or use real learner information.
 if(req.method==='POST' && req.headers['sec-fetch-site']==='cross-site')fail(403,'Cross-site request rejected');
 if(req.method==='POST' && !req.headers['content-type']?.startsWith('application/json'))fail(415,'JSON required');
 let sid=(req.headers.cookie||'').match(/(?:^|;\s*)bounomics_demo=([a-f0-9-]+)/)?.[1];
 if(!sid||!sessions.has(sid)){sid=randomUUID();sessions.set(sid,{student:students[0]});res.setHeader('Set-Cookie',`bounomics_demo=${sid}; HttpOnly; SameSite=Strict; Path=/`)}
 const session=sessions.get(sid);
 if(p==='/api/config'&&req.method==='GET')return json(res,200,{units,scored:scored.length,total:as.length,students,student:session.student,active:session.active&&attempts.get(session.active)&&!attempts.get(session.active).result?view(attempts.get(session.active)):null,mixed:scored.filter(q=>q.unit==='Mixed revision').length,supplement:scored.filter(q=>q.unit==='Supplement').length,archive:as.length-scored.length});
 if(p==='/api/profile'&&req.method==='POST'){const b=await body(req);if(!students.includes(b.student))fail(400,'Use a fictional demo profile');session.student=b.student;return json(res,200,{student:session.student})}
 if(p==='/api/pool'&&req.method==='POST'){const b=await body(req);return json(res,200,{count:pool(session.student,b).length})}
 if(p==='/api/start'&&req.method==='POST'){const b=await body(req);if(!['revision','exam'].includes(b.mode)||!Number.isInteger(b.count)||b.count<1||b.count>50)fail(400,'Choose 1–50 questions and a valid mode');const rows=pool(session.student,b);if(rows.length<b.count)fail(400,`Only ${rows.length} matching questions`);const id=randomUUID(),start=Date.now();const a={id,sid,student:session.student,mode:b.mode,ids:shuffle(rows).slice(0,b.count).map(q=>q.id),start,deadline:b.mode==='exam'?start+b.count*90*1000:null,picks:Object.create(null),checked:new Set()};attempts.set(id,a);session.active=id;return json(res,201,view(a))}
 const match=p.match(/^\/api\/attempt\/([a-f0-9-]+)(?:\/(pick|check|submit))?$/);
 if(match){const a=owned(match[1],sid),action=match[2];if(req.method==='GET'&&!action)return json(res,200,view(a));if(req.method!=='POST')fail(405,'Method not allowed');if(action==='submit')return json(res,200,finish(a));if(a.result)fail(409,'Attempt completed');const b=await body(req);if(!a.ids.includes(b.id))fail(400,'Question not in attempt');if(action==='pick'){if(!allowed.has(b.pick)||a.checked.has(b.id))fail(400,'Invalid or locked answer');a.picks[b.id]=b.pick;return json(res,200,{ok:true})}if(action==='check'){if(a.mode!=='revision'||!a.picks[b.id])fail(400,'Choose an answer in revision mode');a.checked.add(b.id);const answer=byId.get(b.id).answer;return json(res,200,{answer,correct:a.picks[b.id]===answer})}fail(404,'Not found')}
 if(p==='/api/progress'&&req.method==='GET'){for(const a of attempts.values())expire(a);const rows=records.filter(r=>r.student===session.student);return json(res,200,{student:session.student,...stats(rows),history:rows.map(({id,mode,finished,score,total})=>({id,mode,finished,score,total}))})}
 if(p==='/api/teacher'&&req.method==='GET'){for(const a of attempts.values())expire(a);return json(res,200,{...stats(records),students:students.map(student=>({student,...stats(records.filter(r=>r.student===student))})),questions:[...new Map(records.flatMap(r=>r.items).map(q=>[q.id,q])).values()].map(q=>{const list=records.flatMap(r=>r.items).filter(i=>i.id===q.id);return {id:q.id,unit:q.unit,ref:q.ref,attempted:list.length,correct:list.filter(i=>i.correct).length}})})}
 if(p.startsWith('/image/')&&req.method==='GET'){const q=byId.get(p.slice(7));if(!q)fail(404,'Image not found');const data=await readFile(imagePath(q));res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'});return res.end(data)}
 const assets={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8']};
 if(req.method==='GET'&&assets[p]){const [name,type]=assets[p];res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'});return res.end(await readFile(path.join(here,'public',name)))}
 fail(404,'Not found');
 }catch(e){if(!res.headersSent)json(res,e.status|| (e.code==='ENOENT'?404:500),{error:e.status?e.message:e.code==='ENOENT'?'File unavailable':'Unexpected server error'});else res.end();if(!e.status&&e.code!=='ENOENT')console.error(e.message)}}
const port=Number(process.env.PORT||8080);http.createServer(handler).listen(port,'127.0.0.1',()=>console.log(`Bounomics local prototype: http://127.0.0.1:${port} · ${scored.length} scorable AS questions`));
