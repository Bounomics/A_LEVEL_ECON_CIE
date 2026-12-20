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
 if(worked[k])assert(q.answer&&worked[k].trim().length>30,k);
 if(optionNotes[k])assert(worked[k]&&optionNotes[k].length===4&&optionNotes[k].every(x=>x.trim()),k);
 if(q.answer&&(/^(1\.|2\.3$|7\.[13]$|1[01]\.1$)/.test(q.unit)))assert(worked[k],q.id);
 rows.push([q.id,q.level,q.unit,q.answer||'Unscored',...([worked[k],optionNotes[k]].map(x=>x?'Yes':q.answer?'Pending':'N/A'))].join(','));
}
for(const key of [...Object.keys(worked),...Object.keys(optionNotes)])assert(seen.has(key),key);
fs.writeFileSync(__dirname+'/coverage.csv',rows.join('\n')+'\n');
console.log(Object.keys(worked).length,'worked of',scored,'scored,',Object.keys(optionNotes).length,'with option notes');
