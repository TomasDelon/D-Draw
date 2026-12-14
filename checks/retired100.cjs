const assert=require('node:assert/strict'),path=require('node:path');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const counts=new Map();
for(const arm of ['candidate','reference'])for(const model of ['sol','terra']){
 const grades=require('../output/speed/grading/'+arm+'/'+model+'/assessment.json');
 for(const [id,row] of Object.entries(grades))if(row.math==='fail'){
  const key=id.split('-')[0];
  counts.set(key,(counts.get(key)||0)+1);
 }
}
const top=[...counts].sort(([a,x],[b,y])=>y-x||a.localeCompare(b)).slice(0,10);
const near=(x,y)=>Math.abs(x-y)<1e-6;
const checks={
 GC04:s=>[-3,5].every((x,i)=>near(sdk.sampleDrawing(s.replace('slide(L,R,.5)','slide(L,R,'+i+')'),0).observations.points.Q[0],x)),
 GC06:(s,p)=>near(Math.atan2(p.P[1],p.P[0]-3),5*Math.PI/6),
 GC08:(s,p)=>near(p.Q[1],4.4)&&near(p.T[1],3.8),
 GC10:(s,p)=>near(p.Q[0],4)&&near(sdk.sampleDrawing(s,1).observations.points.Q[0],-2),
 GC12:s=>near(sdk.sampleDrawing(s,.25).observations.area,4*Math.PI),
 GC14:(s,p)=>s.includes('F=(3,2,1)')&&p.F[0]===3,
 GC16:s=>s.includes('P=point(2,0,0)')&&s.includes('A=chord(O,P)'),
 GC17:(s,p)=>near(p.X0[0],3)&&p.B[0]===2,
 GC19:s=>s.includes('symbol(M,60,above)')&&!s.includes('drag('),
 GC20:s=>s.includes('T=surface(0,-2,2)')&&s.includes('J=curve3(1,0,-tan(t)')
};
for(const [key,n] of top){
 const {source}=require('../output/speed/trials/candidate/sol/'+key+'-first.json');
 const o=sdk.sampleDrawing(source,.5).observations;
 assert.ok(checks[key](source,o.points),key+' changed, reassess the historical failure');
 console.log(key,n,'historical failure reproduced');
}
