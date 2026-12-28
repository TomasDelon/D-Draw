'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const sdk=require('./index.cjs')
const file=id=>__dirname+'/examples/atelier/'+id+'.dd'
const read=id=>fs.readFileSync(file(id),'utf8')
const wheel='scene(400,400,1);a=drag(.5,0,1);u=2*pi*a;P=point(cos(u),sin(u));V=point(-sin(u),cos(u));observe(p,P);observe(v,V);observe(d,a);circle(200+100*P.x,200+100*P.y,5,#ffffff)'
test('one vector computation powers artwork, drag queries and a phase witness',()=>{
 const rules=[{perpendicular:['p','v']},{at:['d',.25,.25]},{distance:['p',[0,0],1,1]}]
 assert.ok(sdk.checkDrawing(wheel,rules,{sweep:'a',samples:9}).ok)
 assert.deepEqual(sdk.sampleDrawing(wheel,.3).observations.signals.p,[-1,0])
 const bad=sdk.checkDrawing(wheel.replace('-sin(u)','sin(u)'),rules,{sweep:'a',samples:9})
 assert.equal(bad.ok,false)
 assert.equal(bad.failure.inputs.a,.125)
 assert.equal(bad.failure.index,0)
 assert.throws(()=>sdk.checkDrawing(wheel,rules,{sweep:'b'}),/input/)
})
test('observations compare to other observations, and can be bounded independently',()=>{
 const source=read('dynamics/quantum-well')
 const r=[{equal:['mass',1]},{equal:['moment','mean']},{range:['rho',0,4]}]
 assert.ok(sdk.checkDrawing(source,r,{samples:67,inputs:{x:318}}).ok)
 const error=sdk.checkDrawing(source,[{range:['mass',0,.7]}])
 assert.equal(error.failure.op,'range')
 assert.ok(Math.abs(error.failure.error-.3)<1e-8)
 assert.throws(()=>sdk.checkDrawing(source,[{range:['mass',3,2]}]))
 assert.throws(()=>sdk.checkDrawing(source,[{equal:['missing',0]}]))
})
test('a clock and an input sweep are distinct independent variables',()=>{
 const src='program(4);a=input(1,0,3);observe(y,a*t);observe(x,a)'
 const ok=sdk.checkDrawing(src,[{conserved:'x'},{at:['y',.5,4]}],{inputs:{a:2}})
 assert.equal(ok.ok,true)
 assert.equal(sdk.checkDrawing(src,[{at:['y',.5,3]}],{time:2,sweep:'a'}).ok,true)
 assert.throws(()=>sdk.checkDrawing(src,[{conserved:'y'}],{time:2}),/sweep/)
 assert.throws(()=>sdk.checkDrawing(src,[{conserved:'y'}],{inputs:{a:2},sweep:'a'}))
})
test('a discrete input visits every configuration exactly once',()=>{
 const src=read('memory/branching-run')
 const opts={sweep:'j'}
 const result=sdk.checkDrawing(src,[{range:['reached',0,1]},{at:['prefix',1,7]}],opts)
 assert.equal(result.ok,true)
 assert.equal(result.samples,8)
 assert.throws(()=>sdk.checkDrawing(src,[{at:['prefix',.5,3]}],opts),/integer/)
})
test('the installed CLI exits nonzero and reports a reproducible failing input',()=>{
 const run=(file,rules,...args)=>JSON.parse(execFileSync(process.execPath,[__dirname+'/generate-cli.cjs','check',file,JSON.stringify(rules),...args],{encoding:'utf8',stdio:'pipe'}))
 const m=file('mechanics/pendulum-forces')
 assert.ok(run(m,[{equal:['residual',0]}],'41','--sweep','a').ok)
 assert.throws(()=>run(m,[{equal:['footX','bobX']}],'41','--sweep','a'),e=>e.status===1&&JSON.parse(e.stdout).failure.inputs.a===-1)
})
