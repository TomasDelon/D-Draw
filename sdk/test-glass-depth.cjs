const assert=require('node:assert/strict')
const {createRevision}=require('./index.cjs')
for(const n of [4,12])for(const angle of [90,-90])for(const z of [-1.2,0,1.2]){
 const input=`box(-2,2,-2,2,-2,2,${n});S=sphere(1);A=dot(-1.5,.9,${z});B=dot(1.5,.9,${z});L=segment(A,B);show(S.glass,L.highlight);orbitCamera(0,0,${angle})`
 const svg=createRevision(input,{format:'static-svg'}).artifact
 const r=Number(svg.match(/<circle data-object="S"[^>]+ r="([^"]+)"/)[1])
 const rear=svg.match(/data-object="L" data-depth="rear" d="([^"]+)"/)?.[1]
 if(z*angle>0){assert.equal(rear,undefined);continue}
 const ys=rear.split(/[ML]/).filter(Boolean).map(pair=>Number(pair.split(' ')[1]))
 assert.ok(Math.abs(Math.max(...ys)-Math.min(...ys)-2*r*Math.sqrt(.19))<.011, rear)
}
