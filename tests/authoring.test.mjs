import test from 'node:test'
import assert from 'node:assert/strict'
import {Plot2D,Between,DirectedGraph,SurfacePlot,checkLabels,MathLabel,Figure2D,svg,group,Row} from '../index.mjs'
const near=(x,y)=>assert(Math.abs(x-y)<1e-8)
test('Between follows two nonlinear functions and closes in reverse',()=>{
  const b=Between(t=>t*t,t=>t*t-1,[0,1],p=>p,undefined,2)
  assert.equal(b.attrs.d,'M0 0 L0.5 0.25 L1 1 L1 0 L0.5 -0.75 L0 -1 Z')
  assert.equal(b.attrs['fill-rule'],'evenodd')
})
test('Between rejects a pole, reversed bounds and oversized sampling',()=>{
  for(const [f,d,n] of [[x=>1/x,[-1,1],2],[x=>x,[2,2],4],[x=>x,[0,2],16385]])
    assert.throws(()=>Between(f,x=>x,d,p=>p,{},n),RangeError)
})
test('Automatic coordinates use math boxes and avoid axes',()=>{
  const pic=Plot2D({},g=>[g.curve(x=>-x),g.mark([0,0]),g.mark([1,-1]),g.mark([-1,1])])
  const marks=pic.children.filter(n=>n.kind==='math'&&n.tex.startsWith('('))
  assert.equal(marks.length,3)
  assert.deepEqual(checkLabels(pic),{checked:5,skipped:0,issues:[]})
  assert(marks[0].x<250||marks[0].x>270)
  assert((marks[0].x-260)*(marks[0].y-165)<0)
  assert.equal(svg(pic),svg(pic))
})
test('Explicit mark offsets take priority',()=>{
  const pic=Plot2D({},g=>[g.mark([0,0],'O',{dx:0,dy:24})])
  const m=pic.children.at(-1)
  near(m.x,260);near(m.y,189)
})
test('Check detects real label bounds and skips transformed groups',()=>{
  const pic=Figure2D({},()=>[MathLabel('a',10,19),MathLabel('b',10,19),MathLabel('a',520,10),
    group([MathLabel('x',0,0)],{transform:'translate(3 4)'})])
  const {checked,skipped,issues}=checkLabels(pic)
  assert.equal(checked,3);assert.equal(skipped,1)
  assert.deepEqual(issues.map(e=>e.kind),['overlap','overflow'])
})
const graph=()=>DirectedGraph({},({state,edge,loop})=>{
  const a=state('u',[140,170],{r:26,initial:true})
  const b=state('v',[375,170],{r:30,final:true})
  edge(a,b,'a');edge(b,a,'b');loop(a,'d');loop(b,'e',{side:'bottom'})
})
test('Arrows meet state boundaries with a marker allowance and separate reciprocal labels',()=>{
  const g=graph(),curves=g.children.filter(n=>n.tag==='path')
  assert.equal(curves.length,4)
  assert(curves.every(n=>n.attrs['marker-end']))
  const [u,v]=curves.map(n=>n.attrs.d.match(/-?\d+(?:\.\d+)?/g).map(Number))
  assert(u[3]<170&&v[3]>170)
  near(Math.hypot(u[0]-140,u[1]-170),27)
  near(Math.hypot(u[4]-375,u[5]-170),32)
  assert.equal(g.children.filter(n=>n.tag==='circle').length,3)
  assert.deepEqual(checkLabels(g).issues,[])
})
test('Rejects ambiguous states, bad handles and unknown loop sides',()=>{
  assert.throws(()=>DirectedGraph({},({state})=>{state('a',[120,120]);state('b',[122,125])}),/Overlapping/)
  assert.throws(()=>DirectedGraph({},({state,edge})=>edge(state('a',[83,98]),{},'x')),/handles/)
  assert.throws(()=>DirectedGraph({},({state,loop})=>loop(state('a',[150,150]),'a',{side:'north'})),/top/)
})
test('Two graphs keep disjoint marker IDs in Row',()=>{
  const xml=svg(Row([graph(),graph()]))
  const ids=[...xml.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const m of xml.matchAll(/url\(#([^)]+)\)/g))assert(ids.includes(m[1]))
})
const opts={u:[-1,1],v:[-1,1],axes:'xyz',mesh:{nu:12,nv:8}}
const saddle=(x,y)=>[x,y,x*y]
test('Intrinsic curves remain on their surface at every sample',()=>{
  let lines
  const pic=SurfacePlot(opts,saddle,({trace,scene})=>{
    trace(t=>[t,t*t],[-1,1],{segments:48});lines=scene.segments
  })
  assert.equal(lines.length,48)
  for(const line of lines)for(const [x,y,z] of [line.a,line.b]){near(y,x*x);near(z,x*y)}
  assert.deepEqual(checkLabels(pic),{checked:3,skipped:0,issues:[]})
})
test('Rejects invalid domains, geometry and out-of-range traces',()=>{
  assert.throws(()=>SurfacePlot({...opts,v:[1,0]},saddle),/interval/)
  assert.throws(()=>SurfacePlot(opts,()=>[1,2]),/coordinates/)
  assert.throws(()=>SurfacePlot(opts,saddle,({trace})=>trace(t=>[t,1.01])),/outside/)
  assert.throws(()=>SurfacePlot({...opts,axes:'invalid'},saddle),/axes/)
})
test('Surface overlay shares the projection, depth bias does not change the sample',()=>{
  let pt,drawn
  SurfacePlot({...opts,overlay:({project})=>{drawn=project(pt);return []}},saddle,({at,trace,scene})=>{
    pt=at(1,-1);trace(t=>[t,-1],[-1,1],{bias:0})
    assert.deepEqual(scene.segments.at(-1).b,pt)
  })
  assert(drawn.every(Number.isFinite))
})
test('Parametric paths close in math coordinates and reject malformed points',()=>{
  const f=Plot2D({},g=>[g.parametric(t=>[t,t*t],[0,1],{},2,true)])
  assert.match(svg(f),/M260 165 L296 151.875 L332 112.5 Z/)
  assert.throws(()=>Plot2D({},g=>[g.parametric(t=>[t,NaN],[0,1])]),/finite/)
})
test('Return arcs keep the entire label inside the frame unless explicitly fixed',()=>{
  function graph(fit){
    return DirectedGraph({},({state,edge})=>{
      const a=state('s',[95,168]),b=state('t',[424,168]);edge(b,a,'p',{bend:122,fit})
    })
  }
  assert.equal(checkLabels(graph(false)).issues[0].kind,'overflow')
  assert.deepEqual(checkLabels(graph(true)).issues,[])
})
test('Full coordinate axes reserve space for a z label above the rim',()=>{
  let rim
  const f=SurfacePlot({u:[0,Math.PI*2],v:[-1,1],axes:'xyz',formula:'F=0',overlay:({project})=>{
    rim=Math.min(...Array.from({length:200},(_,i)=>project([Math.cos(i),Math.sin(i),1])[1]))
    return []
  }},(t,h)=>[Math.cos(t),Math.sin(t),h])
  assert(rim-f.children.find(n=>n.tex==='z').y>14)
  assert.throws(()=>SurfacePlot({...opts,viewport:[0,0,0,0]},saddle),/viewport/)
})
