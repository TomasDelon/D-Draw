const assert=require('node:assert/strict');
const {generateDiagram}=require('../sdk');
const {readStudy}=require('../sdk/studies.cjs');
const render=key=>generateDiagram(readStudy(key),{format:'static-svg'}).svg;
const failures=[];
for(const key of ['cycle-graph-estuary','cycle-graph-observatory']){
 const svg=render(key);
 if(/lengthAdjust="spacingAndGlyphs"/.test(svg))failures.push(key+' distorts glyphs');
 if(key.endsWith('observatory')){
  const label=svg.match(/<text x="([\d.]+)"[^>]*>1<\/text>/);
  if(!label||Math.abs(+label[1]-260)>15)failures.push('central weight at '+label?.[1]+' away from x=260');
 }
}
const circle=render('cycle-plane-line-circle');
for(const [,x,t] of circle.matchAll(/<text [^>]*translate\(([\d.]+) [^>]+>([LR])<\/text>/g)){
 if(Math.abs(x-(t==='L'?242.5:397.5))<10)failures.push(t+' overlaps circumference');
}
assert.deepEqual(failures,[]);
const {sampleDrawing}=require('../sdk/motion.cjs');
const source=readStudy('cycle-plane-line-circle');
for(const orientation of [source,source.replace('(-4,-4)','(-4,0)').replace('(-4,4)','(4,0)').replace('shift(H,1,0)','shift(H,0,1)')]){
 let prior;
 for(let i=0;i<=60;i++){
  const h=(i-30)/10;
  const {svg}=sampleDrawing(orientation.replace('slide(Start,Stop,.5)','slide(Start,Stop,'+((h+4)/8)+')'),0);
  const labels=[...svg.matchAll(/<text [^>]*translate\(([-.\d]+) ([-.\d]+)\)[^>]*>([LR])<\/text>/g)].map(m=>[+m[1],+m[2]]);
  assert.equal(labels.length,2);
  const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);
  for(const [j,label] of labels.entries()){
   assert(distance(label,[320,182])>77.5+9,'label crosses the arc at '+h);
   if(prior)assert(distance(label,prior[j])<24,'sudden label jump');
  }
  assert(distance(...labels)>18,'coincident labels');
  prior=labels;
 }
}
