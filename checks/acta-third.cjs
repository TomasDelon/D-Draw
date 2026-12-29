'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {compileProgram}=require('../sdk')
function run(name,params={},time=0){
 const src=fs.readFileSync(__dirname+'/../sdk/examples/worlds/'+name+'.dd','utf8')
 return compileProgram(src)(time,params)
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,JSON.stringify([x,y]))
for(const q of [.5,.25,.125]){
 const r=run('foundations/domination',{q})
 near(r.bounded,q)
 near(r.concentrating,1)
}
const math=(f,p,t)=>run('foundations/'+f,p,t)
const mech=(f,t,p)=>run('dynamics/'+f,p,t)
const machine=(f,k)=>run('architecture/'+f,{k})
for(const a of [.025,.25,.5]){
 assert.deepEqual(math('norm-peak',{a}),{area:a,sup:1})
 const {input:[x,y],output:[u,v]}=math('eigenbasis',{a:a+.3})
 near(u,1.25*x+.75*y)
 near(v,.75*x+1.25*y)
}
for(const [cursor,inside,closure,fits] of [[313,1,1,1],[440,1,1,0],[452,0,1,0],[509,0,0,0]])
 assert.deepEqual(math('interior-closure',{cursor}),{inside,closure,fits})
for(const [offset,n] of [[151,1],[222,1],[235,2]])near(math('connected-disks',{offset}).components,n)
for(const t of [0,3,6,9,12]){
 const {root:[x,y],image:[u,v]}=math('square-lift',{},t)
 near((x*x-y*y)/110,u)
 near(2*x*y/110,v)
 if(t===6)near(x,-110)
}
for(const u of [-1,0,.4])near(math('pitchfork',{u}).count,u>0?3:1)
assert.deepEqual(math('conditional-mean',{v:6}),{left:3.75,right:2.5})
for(const [n,p] of [[1,.7],[4,.4],[9,.1],[12,0]])near(math('probability-limit',{n,e:.6}).tail,p)
const cable=mech('cable-catch',0)
near(cable.tension,0)
assert(cable.radius<1)
for(const t of [.5,1,2.4,4.7]){
 const r=mech('cable-catch',t)
 near(r.radius,1)
 assert(r.tension>0)
}
const {first,second,spin}=mech('rough-impact',3)
near(first[0]+second[0],1.65)
near(first[1]+second[1],.6)
near(first[1]+spin,second[1]-spin)
near(mech('rough-impact',1).spin,0)
near(mech('strain-grid',0,{a:0,b:.2}).areaRatio,1)
near(mech('strain-grid',0,{a:.25}).transverse,-.08)
for(const [k,q] of [0,1,0,0,1,3].entries()){
 const r=machine('tape-table',k)
 near(r.stateId,q)
 near(r.head,Math.min(k,4))
}
for(let k=0;k<4;k++){
 near(machine('datapath',k).result,k===3?8:0)
 assert.deepEqual(machine('regex-steps',k),{star:+(k===3),accepting:k<2?3:4})
}
assert.deepEqual(machine('mutex-pair',10),{unsafe:1,safe:2,owner:-1})
near(machine('mutex-pair',2).owner,0)
near(machine('mutex-pair',6).owner,1)
for(const [k,left,bottom] of [[1,0,7],[5,0,3],[7,5,1]])
 assert.deepEqual(machine('queue-route',k),{peak:k,left,bottom})
console.log('17 ACTA programs checked through compileProgram')
// Source edits change the execution without changing the drawing interpreter.
function variant(file,from,to,k){
 const src=fs.readFileSync(__dirname+'/../sdk/examples/worlds/architecture/'+file+'.dd','utf8')
 assert(src.includes(from))
 return compileProgram(src.replace(from,to))(0,{k})
}
near(variant('tape-table','1,1,0,1,2','1,0,0,1,2',5).stateId,2)
near(variant('datapath','memory(3,5,0)','memory(4,2,0)',3).result,6)
assert.deepEqual(machine('mutex-pair',9),{unsafe:1,safe:2,owner:1})
