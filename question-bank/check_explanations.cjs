// Run node check_explanations.cjs to refresh the per-question coverage report.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const load=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const {bank,worked,optionNotes}=vm.runInNewContext(['data','explanations','option-notes'].map(load).join('\n')+'\n;({bank,worked,optionNotes})');
const seen=new Set(),rows=['Reference,Level,Unit,Answer,Worked solution,All options'];
let scored=0;
for(const q of bank){
 const k=q.session+q.variant+String(q.n).padStart(2,'0');
 assert(!seen.has(k),k);
 seen.add(k);
 if(q.answer)scored++;
 if(q.answer){
  assert(typeof worked[k]==='string'&&worked[k].trim().length>30,'Missing explanation for '+q.id);
  assert(!/explanation pending|placeholder|TODO/i.test(worked[k]),q.id);
 }else assert(!worked[k],q.id);
 if(optionNotes[k])assert(worked[k]&&optionNotes[k].length===4&&optionNotes[k].every(x=>x.trim()),k);
 rows.push([q.id,q.level,q.unit,q.answer||'Unscored',...([worked[k],optionNotes[k]].map(x=>x?'Yes':q.answer?'Pending':'N/A'))].join(','));
}
for(const key of [...Object.keys(worked),...Object.keys(optionNotes)])assert(seen.has(key),key);
fs.writeFileSync(__dirname+'/coverage.csv',rows.join('\n')+'\n');
console.log(Object.keys(worked).length,'worked of',scored,'scored,',Object.keys(optionNotes).length,'with option notes');
