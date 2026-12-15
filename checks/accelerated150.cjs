const fs=require('node:fs'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const source='curve3((2+cos(3*t))*cos(2*t),(2+cos(3*t))*sin(2*t),sin(3*t),0,2*pi).tube(.2).view(-40,58)'
const fast=sdk.createRevision(source,{format:'interactive-svg',theme:'dark'}).artifact
const normal=fast.replace('const update=render.prepare(root.querySelector("[data-original]"),initial);','const update=()=>false;')
assert.ok(normal!==fast)
fs.mkdirSync('output/150',{recursive:true})
for(const [name,svg] of Object.entries({fast,normal}))fs.writeFileSync('output/150/'+name+'.svg',svg)
const rows=[]
for(let trial=0;trial<3;trial++){
 const files=['150/normal.svg','150/fast.svg']
 if(trial===1)files.reverse()
 execFileSync(process.execPath,['checks/orbit-speed.cjs',...files],{stdio:'inherit',env:{...process.env,DDRAW_TIMINGS:'output/150/paired.json'}})
 rows.push(...JSON.parse(fs.readFileSync('output/150/paired.json')))
}
fs.writeFileSync('output/150/acceleration.json',JSON.stringify(rows,null,2))
