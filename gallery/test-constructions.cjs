'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b)
for(const id of ['curvature','mirror','robot','convolution']){
 const source=read(id,'constructions')
 for(let i=0;i<=40;i++){
  const obj=sampleDrawing(source,i/80).observations.objects
  const p=k=>obj[k].points[0],x=k=>p(k)[0],y=k=>p(k)[1]
  const distance=(a,b)=>Math.hypot(x(a)-x(b),y(a)-y(b))
  if(id==='curvature'){
   near((x('P')/1.5)**2+(y('P')/2)**2,1)
   const r=distance('P','C')
   near(r,(4*(x('P')/1.5)**2+2.25*(y('P')/2)**2)**1.5/3)
   near((x('A')-x('B'))*(x('P')-x('C'))+(y('A')-y('B'))*(y('P')-y('C')),0)
   for(const [a,b] of obj.K.lines[0])near(Math.hypot(a-x('C'),b-y('C')),r)
  }
  if(id==='mirror'){
   near(x('V'),-x('S'));near(y('V'),y('S'))
   for(const [a,b] of ['AP','BQ']){
    near(x(a),0)
    near((y(a)-y('S'))/(x(a)-x('S')),(y(b)-y(a))/(x(a)-x(b)))
   }
  }
  if(id==='robot'){
   for(const joint of ['A','B'])for(const end of ['O','P'])near(distance(joint,end),2)
   if(i===40)near(distance('A','B'),0)
  }
  if(id==='convolution'){
   const width=Math.min(1,x('B')+1)-Math.max(-1,x('B')-1)
   near(x('P'),x('B'));near(y('P')-y('C'),.6*width)
   const faces=Object.values(obj).filter(o=>o.faces?.length)
   assert.equal(faces.length,width===0?2:3)
   if(width)near(faces[2].faces[0][1][0]-faces[2].faces[0][0][0],width)
  }
 }
 console.log(id,'41 samples passed')
}
