const assert=require('node:assert/strict');
const {sampleDrawing,checkDrawing,createRevision,recoverRevision,shareRevision}=require('./index.cjs');
const source='A=(1,1);B=on(A,4,0);C=local(A,B,1,.5);D=local(A,B,0,.5);M=mid(A,C);polygon(A,B,C,D);spin(B);time(4);fit()';
const points=(s,t)=>sampleDrawing(s,t).observations.points;
function close(p,q){assert.equal(p.length,q.length);p.forEach((v,i)=>assert.ok(Math.abs(v-q[i])<1e-8,JSON.stringify(p)))}
for(const [t,C,D,M] of [[0,[5,3],[1,3],[3,2]],[.25,[-1,5],[-1,1],[0,3]],[.5,[-3,-1],[1,-1],[-1,0]],[.75,[3,-3],[3,1],[2,-1]]]){
 const p=points(source,t);close(p.C,C);close(p.D,D);close(p.M,M);
}
const moving='A=drag(2,1);B=drag(2,3);P=local(A,B,.5,-1);segment(A,P);move(A,3,2);move(B,1,2)';
close(points(moving,0).P,[4,2]);
close(points(moving,.5).P,[2,4]);
assert.throws(()=>points('A=(0,0);P=local(A,X,0,1)',0),/Unknown point X/);
for(const s of [source,moving])for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=createRevision(s,{format});
 assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).manifest.revisionId,r.manifest.revisionId);
 if(format==='animated-svg')assert.doesNotMatch(r.artifact,/<script/);
}
const contract=[{distance:['A','B',4,4]},{signedArea:[['A','B','C','D'],8]},{at:['M',.25,[0,3]]}];
assert.ok(checkDrawing(source,contract,{samples:18}).ok);
assert.equal(checkDrawing(source,contract,{samples:18}).samples,19);
const reverse=source.replace('spin(B)','spin(B,-1)');
assert.ok(checkDrawing(reverse,contract.slice(0,2)).ok);
const bad=checkDrawing(reverse,contract,{samples:18});
assert.equal(bad.failure.op,'at');
assert.equal(bad.failure.phase,.25);
close(bad.failure.actual,[2,-1]);
assert.equal(checkDrawing(source.replace('spin(B);time(4);',''),contract).ok,false);
assert.equal(checkDrawing(source,[{signedArea:[['A','D','C','B'],8]}]).failure.actual,-8);
assert.throws(()=>checkDrawing(source,[{at:['M',1.01,[1,1]]}]),/phase/);
assert.throws(()=>checkDrawing(source,[{at:['M',.5,[1,1,1]]}]),/Dimension/);
assert.throws(()=>checkDrawing(source,[{signedArea:[['A','B'],0]}]),/signedArea/);
assert.throws(()=>checkDrawing(source,[{signedArea:[['A','B','Z'],0]}]),/Unknown/);
const section='cut(sphere(5),plane(2,1,2,9)).linked.sweep(-3,2)';
const sectionCheck=checkDrawing(section,[{at:['height',0,3]},{at:['center',.5,[0,0,0]]},{at:['center',1,[-2,-1,-2]]}]);
assert.equal(sectionCheck.samples,3);
assert.ok(sectionCheck.ok);
assert.equal(checkDrawing(section,[{at:['height',1,3]}]).failure.actual,-3);
const collapse='A=(0,0);B=drag(1,0);C=local(A,B,.5,.5);triangle(A,B,C);move(B,0,0)';
close(points(collapse,.5).C,[0,0]);
assert.ok(checkDrawing(collapse,[{at:['C',.5,[0,0]]}]).ok);
console.log('PASS local frames, exact phase claims, oriented areas and spatial sections');
const {generateDiagram}=require('./index.cjs');
const rectangle=require('node:fs').readFileSync(__dirname+'/examples/verification/rectangle.dd','utf8').trim();
const warnings=input=>generateDiagram(input,{format:'static-svg'}).geometryWarnings;
assert.deepEqual(warnings(rectangle),[]);
assert.ok(warnings(rectangle.replace('-5.3,5.3','-4.9,4.9')).some(w=>w.includes('for B ')));
