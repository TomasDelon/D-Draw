// Fixed first attempts. Count drawing-language tokens, independent of model tokenizer.
const assert=require('node:assert/strict'),sdk=require(require('node:path').resolve(process.argv[2]||'sdk'));
const base='A=(0,0);B=(6,0);C=drag(2,4,-3,9,-3,6);';
const initial=['mid(B,C)','mix(B,C,.25)','foot(C,A,B)','centroid(A,B,C)','sum(B,C)','diff(B,C)','shift(C,1,1)','rotate(C,60,A)','mid(mid(A,B),C)','mid(foot(C,A,B),C)'];
const tokens=s=>s.match(/[A-Za-z_]\w*|\d*\.\d+|\d+|\S/g).length;
let correct=0;
for(const expr of initial){
 const forms=['segment(A,'+expr+')','M='+expr+'.hide;segment(A,M)'];
 const edits=[';segment(B,'+expr+')',';segment(B,M)'];
 try{
  for(const edited of [false,true]){
   const pair=forms.map((form,i)=>base+form+(edited?edits[i]:'')+';move(C,7,3);view(-4,16,-6,9)');
   const frames=pair.map(s=>sdk.compileSampler(s));
   for(const phase of [0,.25,.5,.75,1]){
    const geometry=frames.map(f=>f(phase).svg.match(/<(?:line|path)\b[^>]+>/g));
    assert.ok(geometry[0]?.length);
    assert.deepEqual(geometry[0],geometry[1]);
   }
  }
  correct++;
  console.log(expr,forms.map(tokens),edits.map(tokens));
 }catch(e){console.error(expr,e.message.slice(0,120))}
}
console.log(correct,'of',initial.length,'pairs passed before and after the edit');
assert.equal(correct,initial.length);
