'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json').filter(row=>row.folder==='atlas'&&(!process.argv[2]||row.id.startsWith(process.argv[2])))
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b)
for(const {id,folder} of entries){
 const source=read(id,folder)
 for(let i=0;i<=20;i++){
  const {objects:o}=sampleDrawing(source,i/40).observations
  const p=k=>o[k].points[0],x=k=>p(k)[0],y=k=>p(k)[1]
  const d=(a,b)=>Math.hypot(x(a)-x(b),y(a)-y(b))
  switch(id){
   case 'F01-B':
    near(d('O','B'),d('O','A'));near(d('P','R'),d('A','B')/1.6)
    near(x('B')*(x('Q')-x('B'))+y('B')*(y('Q')-y('B')),0);break
   case 'F02-B':
    near(x('L')+x('R'),0);near(y('L')+y('R')+y('G'),3*y('P'))
    near(x('L')*y('P'),x('A')*(y('P')-y('L')));break
   case 'F02-C':near(x('H'),x('M'));near(x('H')*y('P'),y('H')*x('P'));break
   case 'F03-A':near(x('P')-x('R'),x('C')-x('F'));near(y('M')*(x('P')-x('R')),x('N')*y('N'));break
   case 'F03-C':near(x('N')*x('P')+y('N')*y('P'),0);near(y('N'),y('C')-y('G'));break
   case 'F04-C':near(d('A','P')**2+d('B','Q')**2,d('L','A')**2)
    near(x('P')+x('Q')-x('B'),1.8);near(y('P')+y('Q')-y('B'),0);break
   case 'F07-B':near(d('O','R'),y('P'));near(y('R')*(1-x('P')**2)+x('R')*.3*x('P'),0);break
   case 'F10-B':near(d('A','B'),2);near(x('R')-x('A'),x('B')-x('L'));near(y('A')+y('B'),0);break
   case 'F10-C':near(d('O','P'),1.5);near(x('P')*(x('A')-x('B'))+y('P')*(y('A')-y('B')),0);break
   case 'F12-A':near(d('M','P'),d('B','T'));near(y('B')*2,y('M')-.8);break
   case 'F12-B':near(y('A')*d('L','P'),y('C')*d('R','Q'));break
   case 'F12-C':near(y('P')*(.52+.48*i/20),y('Q'));break
   case 'F13-A':near(x('Q'),x('P'));near(y('X'),y('Q'))
    if(i>0){const [a,b,c]=o.Area.faces[0];near((b[0]-a[0])*(c[1]-b[1]),1.7*(x('P')-.8))}
    break
   case 'F14-A':for(const [j,[t,f]] of o.F.lines[0].entries())near((f-1.4)**2,o.G.lines[0][j][1]+1.6);break
   case 'F14-B':near(x('P')*x('Q'),1);near(y('P')-1.32,y('Q')+1.22);break
   case 'F14-C':near(d('O','P'),d('P','Q'));near(d('O','P')*Math.sqrt(1-(i*.85/20)**2),d('A','B'));break
   case 'M01-C':
    near(x('P'),0);near(y('L'),.4);near(y('P'),.4+1.4*i/20)
    assert.deepEqual(o.F.endpoints,[true,false,false,true]);break
   case 'M02-B':
    near(x('B'),x('A')+1)
    for(const [j,v] of o.S.points)if(j>=x('A'))assert((v-y('A'))*(v-y('B'))<1e-8)
    break
   case 'M03-C':{
    const c=x('P')
    for(const [t,h] of o.T.lines[0])near(h,Math.sin(c)+Math.cos(c)*(t-c)-.5*Math.sin(c)*(t-c)**2)
    assert.deepEqual(o.S.faces[0],[...o.F.lines[0],...o.T.lines[0].slice().reverse()]);break
   }
   case 'M04-A':near(o.T.slope,y('P'));near(o.A.area,y('Q'));break
   case 'M04-B':
    assert(o.L.total<2.64&&o.U.total>2.64)
    near(o.U.total-o.L.total,3*1.89/o.U.faces.length);break
   case 'M04-C':near(y('Q'),o.A.signedArea);near(x('P'),x('Q'));break
   case 'M05-B':near(o.T.slope,.8*x('P')+.4*y('P'));near(d('P','O'),1);break
   case 'M05-C':assert(x('P')<=1.5);if(i===20)near(d('P','Q'),0);break
   case 'M06-A':near(d('A','B'),i/10);break
   case 'M09-A':
    for(const [a,b,c] of ['ABC','BCA','CAB'])
     near((x(a)-x(b))*(x(c)-x('H'))+(y(a)-y(b))*(y(c)-y('H')),0)
    break
   case 'M09-B':
    for(const [a,b,c] of ['ABD','BCE','CAF']){
     near(d('I',c),x('I'))
     near((x(a)-x(b))*(x(c)-x('I'))+(y(a)-y(b))*(y(c)-y('I')),0)
    }
    break
   case 'M14-A':near(2*x('J')-1,x('P'));near(2*x('A'),x('P'));break
   case 'M14-C':for(const [t,h] of o.G.lines[0])near(h*y('P')/2,2*Math.exp(-t));break
   case 'M16-C':
    for(const face of o.L.faces)for(const [t] of face)assert(t>=x('P')-1e-8)
    for(const face of o.R.faces)for(const [t] of face)assert(t<=x('P')+1e-8)
    break
   case 'M18-B':
    for(const [a,b] of ['PQ','QR'])near(x(b),x(a)-(x(a)**2-2)/(2*x(a)));break
   case 'M19-A':{
    const rate=(2-x('P'))/4
    for(const [j,[a,b]] of o.F.lines[0].entries()){
     near(a,2*(1-2*rate)**j);near(b,1.2*(1-6*rate)**j)
    }
    break
   }
   case 'M11-B':{
    const c=x('P')/2,s=y('P')/1.2
    near(c*c+s*s,1);near((x('C')-x('P'))*(-2*s)+(y('C')-y('P'))*1.2*c,0)
    near(d('P','C'),(4*s*s+1.44*c*c)**1.5/2.4);break
   }
   case 'M15-B':
    near(x('A')+x('B'),0)
    for(const obj of Object.values(o).filter(v=>v.grip)){
     const [a,b,c]=obj.faces[0]
     near((b[0]-a[0])*(c[1]-b[1]),x('A')**2)
    }
    break
   case 'M17-B':
    for(const [t,h] of o.F.lines[0])near((2/h-1)*Math.exp(t),2/y('P')-1)
    break
   case 'M17-C':
    near(x('P'),Math.exp(4*Math.PI*(-.09+.133*i/20)));near(y('P'),0);break
   case 'F05-A':
    near((x('P')-x('A'))*x('H')+y('P')*y('H'),0)
    near(d('O','H')*d('P','A'),3*y('P'));break
   case 'F05-C':
    near(d('A','B'),3.6);near(x('I'),x('A'));near(y('I'),y('B'))
    near(x('A')*(x('P')-x('A'))+y('B')*(y('Q')-y('B')),0);break
   case 'F09-C':
    near(x('H')*y('P')-y('H')*x('P'),0)
    near((x('A')-x('H'))*x('P')-y('H')*y('P'),0);break
   case 'F13-C':{
    const line=o.F.lines[0]
    const mean=line.slice(1).reduce((s,v,j)=>s+(v[1]+line[j][1])/2,0)/(line.length-1)
    near(mean,1.5);near(y('P'),1.5+Math.exp(-i/10)+.42*Math.exp(-9*i/10));break
   }
   case 'I01-C':
    near(y('E'),-1*x('C')**2*(15-x('C'))/150)
    near(o.G.lines[0].at(-1)[1],-1*x('C')**3/75);break
   case 'I07-A':
    near(x('A'),x('B'));near(y('A'),-y('B'));near(y('P')-1,Math.exp(Math.PI*x('A')))
    near(o.F.lines[0][0][1],0);break
   case 'I08-A':
    for(const [t,h] of [...o.S.points,p('P')]){
     near(h,Math.sin(2.1*t));near(h,-Math.sin((2*Math.PI/x('R')-2.1)*t))
    }
    break
   case 'I13-B':
    near(3*(y('B')-y('A')),2*(y('C')-y('A')));break
   case 'C10-A':{
    const areas=Object.values(o).filter(q=>q.faces).map(q=>{
     const [a,b,c]=q.faces[0]
     return Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2
    })
    assert.equal(areas.length,3);near(areas[0]+areas[1]+areas[2],6)
    near((areas[2]-areas[1])/3,x('P'));near(areas[0]/2,y('P'));break
   }
   case 'C15-A':
    assert(Number.isInteger(x('P')));near(x('W')-1,x('P'))
    near(o.Inline1.faces[0][1][0]-o.Inline1.faces[0][0][0],3);break
   case 'C15-B':
    near(y('B'),-x('P'));near(y('B')-y('C'),1.4);break
   case 'C16-C':
    for(const [a,b] of ['AE','BF','CG','DH']){
     near(x(b)*y('P')-y(b)*x('P'),0)
     near((x(a)-x(b))*x('P')+(y(a)-y(b))*y('P'),0)
    }
    break
   case 'M06-C':
    near(x('A')*x('T')+y('A')*y('T'),0)
    near(x('P')+x('T'),x('B'));near(y('P')+y('T'),y('B'));break
   case 'M10-B':
    near(d('P','A')-d('P','B'),2);near(d('H','K'),d('P','A'));near(d('H','J'),d('P','B'));break
   case 'M13-B':
    for(const k of ['A','B']){
     const a=x(k)-x('C'),b=y(k)
     near(a*a-b*b,x('Z')-x('O'));near(2*a*b,y('Z'))
    }
    near(d('A','B'),2);near(x('A')-x('C'),Math.cos(i*Math.PI/10));break
   case 'M13-C':
    near(y('B')-y('A'),2*Math.PI);near(x('R'),Math.exp(x('A')));near(x('Q'),-x('R'));break
   case 'F06-B':
    near(d('A','B'),3);near(y('P')/x('A'),.6);near(y('Q')/x('B'),.6);break
   case 'F07-A':{
    const c=i*.4,points=o.F.lines[0]
    near(points[0][1],2);near(points[30][1],y('P'))
    near(o.P.acceleration+c*o.P.velocity+4*y('P'),0)
    if(i===10)for(const [t,h] of points)near(h,2*(1+2*t)*Math.exp(-2*t))
    assert.equal(points.some(q=>q[1]<0),c<4);break
   }
   case 'F08-B':
    for(const [t,v] of o.W.lines[0]){
     const w=Math.PI/(2*x('P'))
     near(v,(Math.cos((9+w)*t)+Math.cos((9-w)*t))/2)
    }
    near(d('L','R'),2*x('P'));break
   case 'F08-C':
    near(d('L','M'),1+x('S')/4);near(d('N','R'),1-x('S')/4)
    for(const [j,key] of ['O','A','B','C'].entries())near(x(key),x('S')*j/4)
    break
   case 'I06-B':
    for(const [t,v] of o.G.lines[0])near(v,Math.min(1,Math.max(-1,y('P')*Math.sin(t))))
    break
   case 'I12-A':near((4-y('B'))/x('B'),3*y('B')/(6-x('B')));break
   case 'I12-B':near(4-y('B'),y('C'));near(y('B')-y('C'),i*.3*y('C')/3);break
   case 'I13-C':near(x('E')+2*x('P'),0);break
   case 'C09-A':
    for(const [j,key] of ['A','B','P'].entries()){
     near(d('O',key),d('O','P'))
     for(const [a,b] of o.V.lines[j])for(const other of ['A','B','P'])
      assert(Math.hypot(a-x(key),b-y(key))<=Math.hypot(a-x(other),b-y(other))+1e-7)
    }
    break
   case 'C09-B':assert.equal(o.H.lines[0].length,Math.abs(y('P'))>1?6:5);break
   case 'C09-C':
    assert.equal(o.T.lines.length,2)
    for(const tri of o.T.lines)for(const k of y('P')>1.35?['A','C']:['B','P'])
     assert(tri.some(([a,b])=>a===x(k)&&b===y(k)))
    break
   case 'C10-B':near(y('P')*x('A'),x('P')*y('A'));near(y('Q')*x('B'),x('Q')*y('B'));break
   default:throw Error('Missing invariant '+id)
  }
 }
 console.log(id,'passed')
}
assert.throws(()=>sampleDrawing('model();S=spring(1,2,1,1,0);F=displacement(S,0,1,4097);show(F)',0),/4096/)
const model=s=>sampleDrawing('model();'+s+';show(S)',0).observations.objects.S
assert.throws(()=>model('F=plot(1/x,-1,1);S=staircase(F,8,left)'),/continuous/)
assert.throws(()=>model('F=plot(x,0,1);G=plot(x,0,2);S=enclose(F,G)'),/same interval/)
assert.throws(()=>model('F=plot(sin(x),0,1);S=staircase(F,129,left)'),/128/)
near(model('F=plot(-x,0,2);S=staircase(F,4,right)').total,-2.5)
