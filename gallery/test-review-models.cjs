'use strict'
const {read}=require('./language.cjs')
const sdk=require('../sdk')
const assert=require('node:assert/strict')
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' != '+y)
for(const id of ['M01-B','M06-B','M13-A','F10-A']){
 const sample=sdk.compileSampler(read(id))
 for(let i=0;i<=40;i++){
  const o=sample(i/80).observations.objects
  const p=k=>o[k].points[0],x=k=>p(k)[0],y=k=>p(k)[1]
  if(id==='M01-B'){
   assert(x('P')<0&&x('Q')>0)
   near(x('X'),x('P'));near(x('Y'),x('Q'))
   near(y('P')-.36*x('P'),y('A'))
   near(y('Q')-.36*x('Q'),y('B'))
   near(y('B')-y('A'),.7)
  }else if(id==='M06-B'){
   near(Math.hypot(...p('P')),1)
   near(x('Q'),1.7*x('P'));near(y('Q'),.5*y('P'))
   near(x('P')*y('Q')-y('P')*x('Q'),-1.2*x('P')*y('P'))
  }else if(id==='M13-A'){
   near(x('P')*x('Q')-y('P')*y('Q'),1)
   near(x('P')*y('Q')+y('P')*x('Q'),0)
  }else{
   for(const [charge,end] of [['A','Q'],['B','R']]){
    const dx=x('P')-x(charge),dy=y('P')-y(charge)
    const vx=x(end)-x('P'),vy=y(end)-y('P')
    near(vx*dy-vy*dx,0);assert(dx*vx+dy*vy>0)
    near(Math.hypot(vx,vy)*(dx*dx+dy*dy),.88)
   }
   for(const axis of [x,y])near(axis('S')-axis('P'),axis('Q')+axis('R')-2*axis('P'))
  }
 }
 console.log(id+' passed')
}
