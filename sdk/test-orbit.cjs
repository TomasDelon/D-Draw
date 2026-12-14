const assert=require('node:assert/strict');
const {generateDiagram}=require('./index.cjs');
const {readStudy}=require('./studies.cjs');
const draw=s=>generateDiagram(s,{theme:'dark',format:'static-svg'}).svg;
const forms=['sphere(1)','torus(2,.7)',readStudy('twisted-band').replace('.translucent','')];
for(const source of forms){
 for(const mat of ['translucent','shaded','wireframe']){
  let first;
  for(const angle of [0,45,90,135,180,225,270,315,360]){
   const svg=draw(source+'.'+mat+'.view(25,'+angle+')');
   assert.doesNotMatch(svg,/NaN|Infinity|<script/);
   assert.match(svg,/data-mesh="true"/);
   if(mat!=='wireframe')assert.ok(svg.includes('data-material="'+mat+'"'));
   else assert.doesNotMatch(svg,/data-material=/);
   const coords=[...svg.matchAll(/ (x[12]|y[12])="([^"]+)"/g)].map(([,k,v])=>Number(v)-(k[0]==='x'?260:150));
   assert.ok(coords.length&&coords.every(v=>Math.abs(v)<=132.001));
   coords.sort((a,b)=>a-b);
   if(angle===0)first=coords;
   if(angle===360)assert.ok(first.every((v,i)=>Math.abs(v-coords[i])<.002));
  }
  console.log('PASS',source.slice(0,13),mat);
 }
}
// At a crossing the strand closer to the camera must paint last.
// Two orthogonal chords at z = +1 and -1 viewed from both poles.
for(const sign of [-1,1]){
 const s='S=surface(0,-2,2).wireframe.view(-90,'+(sign*90)+');A=point(-1,0,1);B=point(1,0,1);C=point(0,-1,-1);D=point(0,1,-1);show(S,chord(A,B),chord(C,D))';
 const lines=draw(s).match(/<line [^>]*stroke="#528ebc"[^>]+>/g);
 assert.equal(lines.length,2);
 const x=lines.at(-1).match(/x1="([^"]+)" x2="([^"]+)"/);
 assert.equal(x[1]!==x[2],sign===1);
}
console.log('PASS crossing reverses from above and below');
