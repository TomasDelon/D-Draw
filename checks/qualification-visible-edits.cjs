// A change in the captured drawing is necessary for many edits. A change to
// a drag constraint can leave the initial view unchanged. Never assign grades here.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve('output/speed/grading');
function compare(dir,id,phase,mode){
 const files=['365','720','-image'];
 if(mode==='animated')for(const q of [0,.25,.5,.75,1])files.push('-t'+q);
 let changed=false;
 for(const theme of ['light','dark'])for(const size of files){
  const read=p=>fs.readFileSync(path.join(dir,id+'-'+p,theme+size+'.png'));
  if(!read(phase).equals(read('edit')))changed=true;
 }
 return changed;
}
for(const arm of ['reference','candidate']){
 const summary={arm};
 for(const model of ['sol','terra']){
  const dir=path.join(root,arm,model);
  const {records}=JSON.parse(fs.readFileSync(path.join(dir,'evidence.json')));
  const firsts=records.filter(r=>r.phase==='first');
  assert.equal(firsts.length,30);
  for(const first of firsts){
   const {id,mode}=first;
   const byPhase=p=>records.find(r=>r.id===id&&r.phase===p);
   const parent=byPhase('fix')||first,edit=byPhase('edit');
   const row=summary[id.slice(0,2)]??={total:0,missingPair:0,sameSource:0,sameCaptures:0,changedCaptures:0};
   row.total++;
   if(!parent.rendered||!edit.rendered)row.missingPair++;
   else if(parent.source===edit.source)row.sameSource++;
   else if(compare(dir,id,parent.phase,mode))row.changedCaptures++;
   else row.sameCaptures++;
  }
 }
 console.log(JSON.stringify(summary));
}
