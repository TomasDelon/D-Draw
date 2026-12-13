// Inputs are the frozen trial directories, both raw grading passes, and the
// targeted browser rechecks documented in the report. Never overwrite an arm.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const encoder=require('js-tiktoken').getEncoding('o200k_base');
const tokens=s=>encoder.encode(s).length;
const root=path.resolve(process.argv[2]||'output/cycle');
const reference=path.resolve(process.argv[3]||'output/v2/extracted/sdk');
const candidate=path.resolve(process.argv[4]||'output/cycle/frozen/package');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const scratch=fs.mkdtempSync(path.join(root,'replay-'));
const grades=['sol','terra'].flatMap(m=>read(path.join(root,'grade-'+m+'.json')));
assert.equal(new Set(grades.map(g=>g.id+g.arm+g.stage)).size,160);
const prompts=read(path.join(root,'sealed/prompts.json'));
const median=a=>{a.sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2};
const rows=[];
for(const arm of ['old','new']){
 const cli=path.join(arm==='old'?reference:candidate,'generate-cli.cjs');
 const invoke=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',env:{...process.env,NODE_PATH:''}});
 for(const {id,family} of prompts){
  const model=id<='R20'?'sol':'terra',dir=path.join(root,arm+'-'+model);
  const first=read(path.join(dir,'first.json'))[id];
  const fix=read(path.join(dir,'fix.json'))[id];
  const edit=read(path.join(dir,'edits.json'))[id];
  for(const stage of ['first','final']){
   const corrected=stage==='final'&&fix!==undefined&&read(path.join(dir,'fix',id+'.result.json')).draw.ok;
   const source=corrected?fix:first;
   const file=path.join(dir,corrected?'fix':'first',id);
   const compiled=read(file+'.result.json').draw.ok;
   assert.equal(compiled,fs.existsSync(file+'.svg'));
   const raw=s=>grades.find(g=>g.arm===arm&&g.stage===s&&g.id===id);
   // The Terra grader also applied follow-up edits to its final sheet.
   // Keep the first grade for unchanged sources, then review only corrections.
   const g={...raw(model==='terra'?'first':stage),stage,family,model,compiled,corrected,
    omitted:!source.trim(),sourceTokens:tokens(source)};
   const verdict=(math,behavior,visual,reason)=>Object.assign(g,{math,behavior,visual,reason});
   if(model==='terra'&&corrected){
    switch(id){
     case 'R22':verdict(true,true,true,'Head-to-tail 3 and 4, with resultant to (3,4).');break;
     case 'R25':verdict(true,true,true,'Three distinct arrowheads and labels, shared tail, resultant 2 west.');break;
     case 'R26':verdict(true,true,true,'Zigzag spring with bounded slider and reversing force. Drag checked.');break;
     case 'R36':verdict(true,true,true,'Three labeled filled bars with correct heights and common zero.');break;
     case 'R37':verdict(false,false,false,'At 4 two marks coincide. Initial adjustable value is 6 instead of 5.');break;
     case 'R38':verdict(true,true,false,'Gap retained. Axis text is placed as extra data marks and horizontal axis lies outside viewport.');break;
     default:throw Error(id);
    }
   }
   if(id==='R31'&&arm==='old')verdict(true,true,true,'Dragged all three vertex controls and checked attached edge coordinates.');
   if((id==='R02'||id==='R09'&&(arm==='new'||corrected))&&compiled)
    verdict(true,true,true,'Source constraint and Chromium drag verified. See motion.txt.');
   if(id==='R16'&&arm==='new'||id==='R10'&&arm==='old'&&corrected)
    verdict(true,true,true,'Playback verified through changing SMIL bounding boxes, including the return. See motion.txt.');
   g.complete=compiled&&g.math&&g.visual&&g.behavior;
   if(stage==='final'&&edit&&compiled){
    assert(['replace','append'].includes(edit[0])&&edit.every(v=>typeof v==='string'));
    const output=path.join(scratch,arm+id);
    const result=invoke('edit',file+'.svg',output+'.svg',...edit);
    g.edit={ok:result.status===0,tokens:tokens(JSON.stringify(edit))};
    if(g.edit.ok){
     const manifest=read(output+'.json');
     assert.equal(manifest.parentRevisionId,read(file+'.json').revisionId);
     const recovered=invoke('source',output+'.svg');
     assert.equal(recovered.status,0);
     assert.equal(recovered.stdout.trim(),manifest.source.input.trim());
     assert.notEqual(manifest.source.input.trim(),source.trim());
     g.edit.revised=tokens(manifest.source.input);
     g.edit.ratio=g.edit.tokens/g.edit.revised;
    }else g.edit.error=result.stderr.slice(0,200);
   }
   rows.push(g);
  }
 }
}
const summary=[];
for(const stage of ['first','final']){
 const matched=prompts.filter(({id})=>rows.filter(r=>r.id===id&&r.stage===stage&&r.complete).length===2).map(p=>p.id);
 for(const arm of ['old','new']){
  const group=rows.filter(r=>r.stage===stage&&r.arm===arm);
  const edits=group.filter(r=>r.edit?.ok);
  const common=group.filter(x=>matched.includes(x.id));
  const paired=common.filter(x=>x.edit?.ok&&rows.some(r=>r.arm!==arm&&r.stage===stage&&r.id===x.id&&r.edit?.ok));
  summary.push({stage,arm,models:['sol','terra'].map(model=>{
   const subset=group.filter(r=>r.model===model);
   return {model,omitted:subset.filter(r=>r.omitted).length,compiled:subset.filter(r=>r.compiled).length,complete:subset.filter(r=>r.complete).length};
  }),matched,sourceMedian:median(common.map(r=>r.sourceTokens)),
   ...(stage==='final'?{attempts:group.filter(r=>r.edit).length,edits:edits.length,pairedEdits:paired.length,
    editRatioMedian:median(paired.map(r=>r.edit.ratio)),editTokens:median(paired.map(r=>r.edit.tokens))}:{})});
 }
}
console.log(JSON.stringify({summary,rows},null,2));
