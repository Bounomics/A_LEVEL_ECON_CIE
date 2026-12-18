// Run against the local prototype; creates fictional demo attempts only.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const base=process.env.TEST_URL||'http://127.0.0.1:8080';
const root=process.env.BANK_ROOT||new URL('../',import.meta.url).pathname;
const bank=JSON.parse((await readFile(path.join(root,'question-bank/data.js'),'utf8')).trim().replace(/^const bank\s*=\s*/,'').replace(/;$/,''));
const keys=new Map(bank.map(q=>[q.id,q.answer]));
let cookie='';
async function call(p,body,expected=200,session=true){
 const r=await fetch(base+'/api/'+p,{method:body===undefined?'GET':'POST',headers:{...(session&&cookie?{cookie}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 if(session&&r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
 const data=await r.json();assert.equal(r.status,expected,JSON.stringify(data));return data
}
const config=await call('config');assert.equal(config.total,930);assert.equal(config.scored,924);assert.equal(config.units.length,29);assert.equal(config.archive,6);
assert.equal((await call('pool',{units:['2.4']})).count,bank.filter(q=>q.level==='AS'&&q.unit==='2.4'&&q.answer).length);
const f={units:['2.4'],count:3,mode:'exam'};
const exam=await call('start',f,201);assert.equal(exam.questions.length,3);assert.ok(exam.questions.every(q=>q.unit==='2.4'&&!('answer'in q)));assert.ok(exam.deadline>Date.now());
await call('attempt/'+exam.id,undefined,404,false);
await call('attempt/'+exam.id+'/pick',{id:exam.questions[0].id,pick:keys.get(exam.questions[0].id)});
await call('attempt/'+exam.id+'/check',{id:exam.questions[0].id},400);
const before=await call('attempt/'+exam.id);assert.equal(before.result,null);assert.deepEqual(before.checked,{});
const result=await call('attempt/'+exam.id+'/submit',{});assert.equal(result.score,1);assert.equal(result.total,3);assert.equal((await call('attempt/'+exam.id+'/submit',{})).id,result.id);
const retry=await call('pool',{units:['2.4'],retry:true});assert.equal(retry.count,2);
const revision=await call('start',{units:['2.4'],count:2,mode:'revision',retry:true},201);
const id=revision.questions[0].id;await call('attempt/'+revision.id+'/pick',{id,pick:keys.get(id)});const check=await call('attempt/'+revision.id+'/check',{id});assert.equal(check.correct,true);await call('attempt/'+revision.id+'/pick',{id,pick:'A'},400);
await call('attempt/'+revision.id+'/submit',{});const progress=await call('progress');assert.ok(progress.tests>=2);assert.ok(progress.attempted>=5);const teacher=await call('teacher');assert.ok(teacher.students.some(s=>s.student==='Demo A'&&s.tests>=2));assert.ok(teacher.questions.length>=3);
await call('profile',{student:'Real Name'},400);await call('profile',{student:'Demo B'});assert.equal((await call('progress')).tests,0);
const frontend=await fetch(base+'/');assert.equal(frontend.status,200);assert.ok((await frontend.text()).includes('BOUNOMICS'));assert.equal((await fetch(base+'/question-bank/data.js')).status,404);
console.log('PASS: 930 references, 924 scorable, 29 units; syllabus filtering, server-side grading, exam feedback lock, cross-session access denial, revision feedback, retry, progress and teacher rollups.');
