// Retrospective replay only. Never count repaired sources as independent attempts.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const dir=path.resolve('output/150/qualification')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)
for(const name of ['terra','luna'])for(const edit of [false,true]){
 const phase=edit?'edit':'first'
 const sources=require(path.join(dir,name,phase+'.json'))
 for(const [i,raw] of sources.entries()){
  const format=['static','interactive','animated','animated','static','interactive'][i]+'-svg'
  const source=raw.replace(/read\(-?1,/,'read(x,').replace('1,staged,','1,0,')
    .replace('H=foot(P,(-2,0),(2,0));','H=foot(P,(-2,0),(2,0));segment(A,P);segment(P,H);')
  const revision=sdk.createRevision(source,{format})
  sdk.rebuildRevision(revision.manifest)
  const svg=sdk.shareRevision(revision.manifest,revision.artifact)
  assert.equal(sdk.recoverRevision(svg).manifest.source.input,source)
  const at=t=>sdk.sampleDrawing(source,t).observations
  const p=at(0)
  switch(i){
   case 0:{
    const contacts=Object.keys(p.intersections).map(k=>p.points[k])
    assert.equal(contacts.length,2)
    assert.ok(contacts[0][1]*contacts[1][1]<0)
    for(const [x,y] of contacts){near(Math.hypot(x,y),2);near(x*(edit?5:4),4)}
    break
   }
   case 1:near(p.slopes.P,edit?-1:1);near(p.points.P[1],.5);break
   case 2:
    near(p.angle,(edit?55:40)*Math.PI/180);near(p.velocity,0)
    near(at(1).time,8*Math.PI/Math.sqrt(9.81))
    for(let k=1;k<=20;k++)near(at(k/20).energy,p.energy,.0001)
    break
   case 3:
    assert.ok(svg.includes('dur="'+(edit?8:6)+'s"'))
    for(let k=0;k<=24;k++){
     const {P,H}=at(k/24).points
     near(P[0],2*Math.cos(k*Math.PI/12));near(P[1],2*Math.sin(k*Math.PI/12));near(H[0],P[0]);near(H[1],0)
    }
    break
   case 4:{const b=edit?1.5:1;near(p.secantSlopes[1],(Math.cos(b)-Math.cos(-1))/(b+1));break}
   case 5:
    for(let k=0;k<=8;k++){
     const t=k/8,q=at(t)
     near(q.value,Math.sin(2*Math.PI*t)+.5*Math.sin(4*Math.PI*t+(edit?Math.PI:Math.PI/2)))
     assert.ok(q.spectrumVisible)
    }
  }
  fs.mkdirSync(path.join(dir,name,'repaired'),{recursive:true})
  fs.writeFileSync(path.join(dir,name,'repaired',phase+(i+1)+'.svg'),svg)
 }
 console.log(name,phase,'6 repaired controls passed')
}
