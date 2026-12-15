'use strict'
const assert=require('node:assert/strict')
const {sampleDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json').filter(row=>row.folder==='atlas'&&(!process.argv[2]||row.id.startsWith(process.argv[2])))
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b)
for(const {id,folder} of entries){
 const source=read(id,folder)
 for(let i=0;i<=20;i++){
  const {observations:{objects:o,values:v},svg}=sampleDrawing(source,i/40)
  const p=k=>o[k].points[0],x=k=>p(k)[0],y=k=>p(k)[1]
  const d=(a,b)=>Math.hypot(x(a)-x(b),y(a)-y(b))
  switch(id){
   case 'C01-A': {
    assert(x("L")<=4&&x("R")>=4)
    near(x("P"),Math.floor((v.lo+v.hi)/2))
    break
   }
   case 'C01-B': {
    const numbers=[1,2,4,6,8,13]
    near(numbers[x("P")]+numbers[x("Q")],[14,9,10,12,12,12][x("U")])
    break
   }
   case 'C01-C': {
    near(x("R")-x("L"),3)
    near(x("P")-x("L"),2)
    break
   }
   case 'C02-A': {
    near(d("D","P"),.36)
    assert.deepEqual(v.order.filter(k=>k!==3),[0,1,2])
    near(x("D"),v.order.indexOf(3))
    break
   }
   case 'C02-B': {
    assert(v.data.slice(0,v.lo).every(a=>a<4))
    assert(v.data.slice(v.lo,v.scan).every(a=>a===4))
    assert(v.data.slice(v.hi+1).every(a=>a>4))
    break
   }
   case 'C02-C': {
    assert.deepEqual(v.data,[[9,7,5,2],[2,7,5,9],[7,2,5,9]][Math.floor(i/10)])
    near(x('P'),x(['Slot_3','Slot_0','Slot_1'][Math.floor(i/10)]))
    break
   }
   case 'C03-A': {
    near(d("O","P"),1)
    near(d("O","Q"),1)
    break
   }
   case 'C03-B': {
    near(x("P"),x("R"))
    near(x("L"),Math.min(x("R"),3-x("R")))
    break
   }
   case 'C03-C': {
    for(let j=0;j<4;j++)assert.equal(v.links[j],j<x("P")?j-1:j===3?-1:j+1)
    near(x('Q'),x('P')-1)
    break
   }
   case 'C04-A': {
    assert(x("A")<x("B")&&x("B")<x("C"))
    near(y("P"),Math.max(y("A"),y("B"))+.34)
    break
   }
   case 'C04-B': {
    near(d("P","D"),.4)
    break
   }
   case 'C04-C': {
    near(x("P"),1.4*(Math.floor(i/10)-1))
    near(y("B"),i>=10?1.3:0)
    assert(x("A")<x("B")&&x("B")<x("C"))
    break
   }
   case 'C05-A': {
    near(d("A","B"),d("B","D"))
    near(x("P"),Math.floor(i/10))
    break
   }
   case 'C05-B': {
    const w=Math.round((x("P")-1.43)/.09)
    near(y("Q")===1?w+1:4,Math.min(w+1,4))
    break
   }
   case 'C05-C': {
    near(d("A","B"),d("A","C"))
    assert.deepEqual(v.chosen,[1,2,99,4,99].map(k=>+(k<=v.k)))
    near(d("Q","L"),v.keep?0:d("L","R"))
    break
   }
   case 'C06-B': {
    near(x("P"),x("H"))
    break
   }
   case 'C06-C': {
    near(d("H","J"),1.6*(x("P")-.3))
    break
   }
   case 'C07-A': {
    near(y("P"),Math.max(y("D"),y("E"))+.38)
    near(y("Q"),1)
    break
   }
   case 'C07-B': {
    near(x("P"),Math.floor(i/10)-1)
    break
   }
   case 'C07-C': {
    near(x("Q"),Math.abs(x("P")-.6)<.775?.15:-1.55)
    break
   }
   case 'C08-A': {
    near(y("Y"),y("P")+1)
    near(x("P"),2)
    break
   }
   case 'C08-B': {
    near(3*(y("A")===1)+5*(y("B")===1),[0,3,5,5,8][x("P")-1])
    break
   }
   case 'C08-C': {
    assert.deepEqual(v.match,[1,-1,2,3])
    for(let j=0;j<4;j++)near(y('V_'+j),j<=x('P')&&v.match[j]>=0?-.64:.64)
    break
   }
   case 'C10-C': {
    near(x("P"),p("P")[2])
    near(p("F")[2]-x("P"),p("P")[2])
    // At azimuth -90 the scan coordinates increase to the right.
    // On either side of I the larger z wins until the other sheet ends.
    if(i>0&&i<20){
     const [,cx,cy]=svg.match(/<circle data-object="P" cx="([.\d]+)" cy="([.\d]+)"/)
     const distanceToMark=point=>{const [u,w]=point.split(' ');return Math.hypot(u-cx,w-cy)}
     const paths=[...svg.matchAll(/<path data-object="Inline([12])" data-depth="(front|rear)" d="([^"]+)"/g)]
     for(const line of ['1','2'])for(const side of ['front','rear']){
      const sign=(line==='1')===(side==='front')?1:-1
      const runs=paths.filter(m=>m[1]===line&&m[2]===side).flatMap(m=>m[3].split('M').slice(1))
      assert(runs.some(run=>{
       const points=run.split('L')
       const [at,other]=sign>0?[points[0],points.at(-1)]:[points.at(-1),points[0]]
       return distanceToMark(at)<.02&&sign*(Number(other.split(' ')[0])-Number(cx))>0
      }),[i,line,side].join(' '))
     }
    }
    break
   }
   case 'C11-A': {
    near(x("P"),2*x("H"))
    break
   }
   case 'C11-B': {
    near(v.ac+v.ad+v.bc+v.bd,2+2*Number(v.c===v.d))
    break
   }
   case 'C11-C': {
    near(y("P"),(y("C")+y("D"))/2)
    near(d("C","D"),2)
    break
   }
   case 'C12-A': {
    near(x("Q")-1,x("P")%3)
    near(Math.abs(x("P")-x("H")),3)
    break
   }
   case 'C12-B': {
    near(x("P")-x("D"),1+Math.floor(i/20))
    break
   }
   case 'C12-C': {
    near(d("O","P"),1)
    near(x("P"),Math.cos(Math.floor(15*i/20)*Math.PI/8))
    break
   }
   case 'C13-A': {
    for(let j=0;j<6;j++)near(y("ABCDEF"[j]),Math.floor(j/x("P"))%3)
    break
   }
   case "C13-B": {
    near(v.a,v.requests[v.k-1])
    near(v.b,[-1,1,2,1,3,3,2][v.k-1])
    near(v.evicted,[-1,-1,-1,2,1,-1,3][v.k-1])
    break
   }
   case 'C13-C': {
    near(x("D")-x("C"),2)
    assert(d("A","B")>1)
    break
   }
   case 'C14-A': {
    near(d("P","H"),2)
    near(x("P")+x("H"),2)
    break
   }
   case 'C14-B': {
    near(v.result,v.start+1+Number(x("P")>x("B")))
    near(x("Q")-x("P"),2)
    break
   }
   case 'C14-C': {
    near(x("T")-x("P"),1)
    break
   }
   case 'C15-C': {
    near(x("D"),2*x("P"))
    break
   }
   case 'C16-A': {
    assert(Math.abs(o.K.radius-o.S.points.map(a=>Math.hypot(a[0]-x("P"),a[1])).sort((a,b)=>a-b)[2])<1e-7)
    break
   }
   case 'C16-B': {
    near(o.P.members.length+o.Q.members.length,8)
    if(i===20)for(const k of ["P","Q"])for(const j of [0,1])near(p(k)[j],o[k].members.reduce((s,v)=>s+v[j],0)/o[k].members.length)
    break
   }
   case 'M02-A': {
    near(2-x("P"),2/2**Math.floor(i/4))
    break
   }
   case 'M02-C': {
    near(x("P")-1,-.5*(x("Q")-1))
    break
   }
   case 'M07-A': {
    near(y("P"),-y("Q"))
    near(d("P","B"),Math.sqrt(3))
    break
   }
   case 'M07-B': {
    near(d("A","P"),Math.sqrt(3))
    near(x("A")+x("B")+x("P"),0)
    break
   }
   case 'M07-C': {
    near(d("P","ABCADED"[Math.floor(i*6/20)]),0)
    break
   }
   case 'M08-A': {
    near(v.cuts.reduce((sum,s)=>sum+s*s,0),v.w*v.h)
    near(d("T","C_"+Math.floor(i/5)),0)
    break
   }
   case 'M08-B': {
    near(x("P"),+(i===20))
    break
   }
   case 'M08-C': {
    near(x("P")*(2+Math.floor(i/10)),3)
    break
   }
   case 'M09-C': {
    near(d("O","A")*d("O","P"),3)
    near(d("O","B")*d("O","Q"),3)
    break
   }
   case 'M10-C': {
    for(const l of o.C.lines)for(const [a,b,c] of l)near(c,.5+a*(p("P")[2]-.5))
    break
   }
   case 'M11-C': {
    near(p("P")[2],x("P")**2-y("P")**2)
    break
   }
   case 'M12-A': {
    near(Math.hypot(...p("P")),2)
    near(Math.hypot(...p("P").map((a,j)=>a-p("Q")[j])),1)
    near(p("Q")[2],-Math.cos(i*Math.PI/20))
    break
   }
   case 'M12-B': {
    assert(1.45-d("H","P")>.65)
    near(d("H","P"),.02+.66*i/20)
    break
   }
   case 'M12-C': {
    near((Math.hypot(x("P"),y("P"))-2)**2+p("P")[2]**2,.49)
    break
   }
   case 'M14-B': {
    near(Math.abs(x("A")-x("B"))+1,6-Math.abs(2*x("P")-7))
    break
   }
   case 'M15-C': {
    near(y("Q"),.2*(1+x("P")))
    break
   }
   case 'M16-A': {
    near(y("A")+y("B")+y("C"),0)
    near(y("H")*2,y("A")+y("D"))
    near(y("J")*2,y("C")+y("P"))
    break
   }
   case 'M16-B': {
    near(d("L","R"),1.8)
    assert.equal(x("L")*x("R")<=0,[true,true,false,true,false][y("P")])
    break
   }
   case 'M17-A': {
    for(const [a,b] of o.F.lines[0])near(b,y("P")*Math.exp(-a))
    break
   }
   case 'M18-A': {
    near(2*x("P"),x("A")+x("B"))
    assert(x("A")**2<2&&x("B")**2>2)
    break
   }
   case 'M18-C': {
    near(y("P"),1-x("P"))
    near(o.G.lines[0].at(-1)[1],(1-x("P"))**(2/x("P")))
    break
   }
   case 'M19-B': {
    near(x("P")*x("Q")+y("P")*y("Q"),o.K.value)
    break
   }
   case 'M20-A': {
    near(d("P","A"),1)
    near(d("B","P"),1)
    near(x("B"),x("P"))
    break
   }
   case 'M20-B': {
    near(d("B","Q"),2*y("P"))
    break
   }
   case 'M20-C': {
    near(d("L","B")+d("C","R"),Math.SQRT2*x("P"))
    break
   }
   case 'I08-C': {
    assert(Math.abs(y("Q")-[1,1.5,3.5/3,5.5/4,1.3][4-x("P")])<1e-6)
    break
   }
   case 'I09-A': {
    for(const [a,b] of o.F.lines[0])near(b,(1+(y("P")-1)*Math.cos(a))*Math.cos(12*a))
    break
   }
   case 'I09-B': {
    near(d("P","Q"),Math.min(...[..."ABCD"].map(k=>d("P",k))))
    break
   }
   case 'I09-C': {
    near([0,1,2].reduce((s,j)=>s+2**j*(y("Q"+j)+2),0),x("P")+1)
    break
   }
   case 'I10-A': {
    near(y("A")+y("B"),y("S")+2*y("C"))
    break
   }
   case 'I10-B': {
    near(y("Q"),x("P")<2&&x("P")+2>2?0:-1)
    break
   }
   case 'I10-C': {
    near(2*x("H"),x("P")+1)
    break
   }
   case 'I11-A': {
    near(2*d("P","B")*y("B"),2.25)
    break
   }
   case 'I11-B': {
    near(y("R")+.3,y("Q")+.3/y("P")**2)
    break
   }
   case 'I11-C': {
    near(o.F.lines[0].at(-1)[1],0)
    break
   }
   case 'I12-C': {
    near(y("A"),o.U.lines[0][0][1])
    near(o.U.lines[0].at(-1)[1]-3,Math.abs(o.V.lines[0].at(-1)[1]-o.V.lines[0][0][1])*(-1))
    break
   }
   case 'I13-A': {
    near(d("P","Q"),Math.abs(x("P")-1))
    break
   }
   case 'I14-A': {
    near(x("P"),x("Q"))
    near(y("P"),1.5)
    near(y("Q"),-3)
    break
   }
   case 'I14-B': {
    near(y("B")-y("C"),1.5+Math.sqrt(Math.max(0,1-x("P")**2)))
    break
   }
   case 'I14-C': {
    near(d("C","D"),.15+6.1*i/20)
    near(Math.cos(d("C","D")),x("P"))
    break
   }
   case 'I01-B': {
    near(o.F.force[1]+o.G.force[1],8)
    near(o.G.force[1]*6,x("P")*8)
    break
   }
   case 'I02-A': {
    near(d("O","P"),.5)
    near(d("L","P"),1)
    const len=k=>o[k].lines[0].slice(1).reduce((s,p,j)=>s+Math.hypot(p[0]-o[k].lines[0][j][0],p[1]-o[k].lines[0][j][1]),0)
    assert(len("T")>len("M")&&len("M")>len("B"))
    break
   }
   case 'I02-B': {
    near(((x("P")-4)/.4)**2+y("P")**2,1)
    near(o.W.lines[0].at(-1)[1],y("P"))
    break
   }
   case 'I02-C': {
    near(y("B"),2*y("P")*(x("P")+2.4)/.75**2)
    near(d("B","C"),2)
    break
   }
   case 'I03-A': {
    near(x("P"),2*((x("Q")-3)/2)**2-1)
    near(d("A","P"),1)
    near(d("B","Q"),2)
    break
   }
   case 'I03-B': {
    near(x("Y"),.1+2.8*i/20)
    near(y("P"),-Math.cos(x("Y")))
    break
   }
   case 'I03-C': {
    near(d("O","P"),.52)
    near(y("Q"),1+y("P"))
    break
   }
   case 'I04-B': {
    near(x("E")-x("B"),2*d("A","P"))
    break
   }
   case 'I04-C': {
    near(d("O","R")*.5,d("O","L")*y("P"))
    break
   }
   case 'I05-A': {
    near(d("H","D")/4,y("P")/d("A","O"))
    break
   }
   case 'I05-B': {
    near(y("P"),2*(1-Math.exp(-Math.min(3,x("P"))))*Math.exp(-Math.max(x("P")-3,0)))
    break
   }
   case 'I05-C': {
    near(y("Q"),2)
    near(y("P"),4/(1+(4-y("P"))/y("P")))
    break
   }
   case 'I06-A': {
    near(y("Q")+2.3,Math.abs(y("P")))
    break
   }
   case "I06-C": {
    near(Math.abs(y("P")),1)
    assert(x("P")*y("P")>=-1)
    break
   }
   case 'I07-B': {
    near(x("P")-x("Q"),x("P")/4)
    break
   }
   case 'I07-C': {
    for(let j=0;j<7;j++)near(y("M"+j),x("P")**j)
    break
   }
   case 'F01-A': {
    near(y("P"),2)
    near(d("O","P")**2,4+x("P")**2)
    break
   }
   case 'F02-A': {
    near(2*(x("A")-x("G"))+x("P")-x("G"),0)
    break
   }
   case 'F03-B': {
    near(y("L"),y("R"))
    near(d("P","R"),.2+.7*i/20)
    break
   }
   case "F04-A": {
    assert(d("P","Q")>=.72)
    near(Math.min(d("A","P"),d("A","Q")),0)
    break
   }
   case 'F04-B': {
    near(x("G")-x("A"),4*d("P","B")*(x("B")-x("G")))
    break
   }
   case 'F05-B': {
    near(d("O","C"),x("P"))
    near(x("P")**2*Math.atan2(y("C"),x("C")),1)
    break
   }
   case 'F06-C': {
    near(d("S","P")**2,1+y("P")**2)
    for(const [a,b] of o.F.lines[0])near(Math.hypot(a+1,b)+(y("P")**2-1)*(a+1),y("P")**2)
    break
   }
   case 'F11-A': {
    near(d("O","P"),1)
    near(d("A","P"),1)
    break
   }
   case 'F11-B': {
    near(d("A","P"),2)
    near(d("B","C"),2*Math.abs(x("P")))
    break
   }
   case 'F11-C': {
    near(y("P"),.6)
    near(x("G"),x("P"))
    break
   }
   case 'F01-C': {
    near(y("Q"),2.5*x("P")/((2.5*x("P"))**2-1))
    near(o.F.lines[0].at(-1)[1],y("Q"))
    break
   }
   case 'F07-C': {
    for(const [a,b] of [["O","A"],["A","B"],["O","C"],["C","D"]])near(d(a,b),1)
    for(const s of [o.U,o.V])for(const [a,b,v,w] of s.states)assert(Math.abs(v*v+w*w/2+v*w*Math.cos(a-b)-9.81*(2*Math.cos(a)+Math.cos(b)-2*Math.cos(s.states[0][0])-Math.cos(.3)))<.0001)
    break
   }
   case 'F13-B': {
    near(y("P"),2.4)
    near(d("A","B")*d("A","D"),3.6)
    break
   }
   case 'F06-A': {
    const a=Math.atan2(y("P")/Math.sqrt(3),x("P")/2),b=Math.atan2(y("Q")/Math.sqrt(3),-x("Q")/2)
    near(a-.5*Math.sin(a),b+.5*Math.sin(b))
    const areas=Object.values(o).filter(l=>l.faces).map(l=>{
     const f=l.faces[0]
     return Math.abs(f.reduce((s,[x,y],j)=>s+x*f[(j+1)%f.length][1]-y*f[(j+1)%f.length][0],0))/2
    })
    assert.equal(areas.length,2)
    for(const area of areas)assert(Math.abs(area/(2*Math.sqrt(3)*v.elapsed)-1)<.00025)
    break
   }
   case 'F09-B': {
    for(const [k,n] of [["R",1.5],["V",1.56]]){near(d("A",k)+d(k,"C"),3)
    near(y("P")/.65,n*(x(k)*y("P")-y(k)*x("P"))/(d("O",k)*.65))}
    break
   }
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
    assert(Math.abs(y('A')-y('B'))<v.eps)
    assert(v.n===1||4/(v.n-1)+4/v.n>=v.eps)
    near(y('E')-y('G'),v.eps)
    assert(x('C')>=x('A')&&x('D')>=x('A'))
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
