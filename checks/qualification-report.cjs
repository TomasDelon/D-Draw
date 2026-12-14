// Aggregate only finished, immutable submissions. Rendering is an upper bound
// on full success. A pending human inspection cannot be marked as a pass.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(__dirname,process.env.DDRAW_TRIAL==='speed'?'../output/speed':'../output/finish');
const tasks=require(process.env.DDRAW_TRIAL==='speed'?'../output/speed/sealed/prompts.json':'../output/geometry/sealed/prompts.json');
assert.equal(tasks.length,60);
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const enc=require('js-tiktoken').getEncoding('o200k_base');
const tokens=s=>enc.encode(s,[],[]).length;
const median=a=>{a.sort((x,y)=>x-y);return a.length?(a[Math.ceil(a.length/2)-1]+a[Math.floor(a.length/2)])/2:null};
const delta=(a,b)=>{
 let l=0,r=0;
 while(l<a.length&&l<b.length&&a[l]===b[l])l++;
 while(r<a.length-l&&r<b.length-l&&a.at(-1-r)===b.at(-1-r))r++;
 return tokens(a.slice(l,a.length-r))+tokens(b.slice(l,b.length-r));
};
const rows=[],traffic={};
const solo=process.argv.includes('--candidate-only');
const arms=solo?['candidate']:['reference','candidate'];
for(const arm of arms){
 for(const model of ['sol','terra']){
  const dir=path.join(out,'grading',arm,model);
  const {costs,records}=read(path.join(dir,'evidence.json'));
  const {guide,commands,returned,submitted,turns}=costs;
  traffic[arm+'-'+model]={guide,commands,returned,submitted,turns,total:guide+commands+returned};
  assert.equal(records.filter(r=>r.phase==='first').length,30);
  const marks=fs.existsSync(path.join(dir,'assessment.json'))?read(path.join(dir,'assessment.json')):{};
  for(const r of records.filter(r=>r.compiled)){
   const a=marks[r.id+'-'+r.phase];
   assert.ok(a?.reason&&a.math&&a.behavior&&a.visual,'Missing assessment for '+arm+' '+r.id+' '+r.phase);
  }
  for(const first of records.filter(r=>r.phase==='first')){
   const {id}=first;
   const fix=records.find(r=>r.id===id&&r.phase==='fix');
   const edit=records.find(r=>r.id===id&&r.phase==='edit');
   const final=fix||first;
   assert.ok(edit&&(!fix||!first.compiled));
   for(const [stage,r] of Object.entries({first,final,edit})){
    const eligible=stage!=='edit'||final.rendered&&edit.source!==final.source;
    const evidence=marks[id+'-'+r.phase]||{};
    const math=r.rendered?evidence.math??'unchecked':'incomplete';
    const behavior=r.rendered?evidence.behavior??'unchecked':'incomplete';
    const visual=r.rendered?evidence.visual??'unchecked':'incomplete';
    const rendered=eligible&&r.rendered;
    // Keep SVG rendering separate from the supplemental GIF export.
    // Older evidence compared two thumbnails rasterized at the same wrong size.
    const gifSizeFailure=!!(r.rendered&&r.mode==='animated'&&
     fs.readFileSync(path.join(dir,id+'-'+r.phase,'movie.gif')).readUInt16LE(6)!==366);
    const complete=rendered&&!gifSizeFailure&&math==='pass'&&behavior==='pass'&&visual==='human-pass';
    rows.push({id,cohort:tasks.find(t=>t.id===id).cohort,arm,model,stage,correction:!!fix,omitted:!r.source,
     tokens:r.tokens,compiled:eligible&&r.compiled,rendered,gifSizeFailure,math,behavior,visual,complete,
     reason:r.error||r.failure||evidence.reason||'',...(stage==='edit'&&rendered?{editRatio:delta(final.source,r.source)/r.tokens}:{})});
   }
  }
 }
}
assert.equal(rows.length,180*arms.length);
const summary=[];
for(const cohort of ['core','transfer'])for(const stage of ['first','final','edit']){
 const set=rows.filter(r=>r.cohort===cohort&&r.stage===stage);
 const item={cohort,stage};
 for(const arm of arms){
  const group=set.filter(r=>r.arm===arm);
  assert.equal(group.length,cohort==='core'?40:20);
  assert.equal(new Set(group.map(r=>r.id)).size,group.length);
  const count=fn=>group.filter(fn).length;
  const reviewed=r=>r.rendered&&r.math==='pass'&&r.behavior==='pass'&&r.visual==='machine-pass';
  const parent=r=>rows.find(p=>p.arm===arm&&p.stage==='final'&&p.id===r.id);
  item[arm]={n:group.length,omitted:count(r=>r.omitted),compiled:count(r=>r.compiled),rendered:count(r=>r.rendered),gifSizeFailures:count(r=>r.gifSizeFailure),
   math:count(r=>r.math==='pass'),behavior:count(r=>r.behavior==='pass'),machineVisual:count(r=>r.visual==='machine-pass'),humanVisual:count(r=>r.visual==='human-pass'),
   mathAndBehavior:count(r=>r.rendered&&r.math==='pass'&&r.behavior==='pass'),
   allMachine:count(reviewed),uncheckedVisual:count(r=>r.visual==='unchecked'),
   allMachineWithParent:count(r=>reviewed(r)&&(stage!=='edit'||reviewed(parent(r)))),
   complete:count(r=>r.complete),medianSourceTokens:median(group.filter(r=>r.tokens).map(r=>r.tokens))};
 }
 if(solo){summary.push(item);continue}
 const changes=[],mathChanges=[],ratios=[];
 for(const a of set.filter(r=>r.arm==='reference')){
  const b=set.find(r=>r.arm==='candidate'&&r.id===a.id);
  mathChanges.push(Number(b.rendered&&b.math==='pass')-Number(a.rendered&&a.math==='pass'));
  changes.push(Number(b.rendered)-Number(a.rendered));
  if(a.editRatio!=null&&b.editRatio!=null)ratios.push([a.editRatio,b.editRatio]);
 }
 function paired(changes){
  const n=changes.length,mean=changes.reduce((x,y)=>x+y)/n;
  // Paired sample bootstrap over briefs. This excludes model rerun variability.
  let seed=217;
  const sample=()=>{seed=(1664525*seed+1013904223)>>>0;return changes[Math.floor(seed*n/4294967296)]};
  const intervals=Array.from({length:5000},()=>changes.reduce(x=>x+sample(),0)/n).sort((a,b)=>a-b);
  return {gained:changes.filter(x=>x>0).length,lost:changes.filter(x=>x<0).length,mean,interval:[intervals[124],intervals[4874]]};
 }
 item.pairedRender=paired(changes);
 item.pairedMath=paired(mathChanges);
 if(stage==='edit')item.matchedRenderedEdits={n:ratios.length,reference:median(ratios.map(a=>a[0])),candidate:median(ratios.map(a=>a[1]))};
 summary.push(item);
}
if(solo){
 fs.writeFileSync(path.join(out,'candidate-scores.json'),JSON.stringify({traffic,summary},null,2));
 for(const {cohort,stage,candidate:c} of summary)console.log(cohort,stage,c.n,c.rendered,c.math,c.behavior,c.machineVisual,c.uncheckedVisual,c.allMachine,c.allMachineWithParent);
 process.exit(0);
}
fs.writeFileSync(path.join(out,'qualification-private.json'),JSON.stringify(rows,null,2));
fs.writeFileSync(path.join(out,'qualification.json'),JSON.stringify({traffic,summary},null,2));
for(const r of summary)console.log(r.cohort,r.stage,r.reference.rendered,r.candidate.rendered,r.pairedRender);
