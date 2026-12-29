'use strict'
// Distinct consumers are a necessary condition. Review the teaching purpose
// and parameter choices separately before accepting a new shared asset.
const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const catalogue=require('../sdk/examples/assets/catalog.json')
const {conventions,series}=require('../gallery/rs1/series.cjs')
const measure=require('../sdk/typeset.cjs')
const atlas=require('../gallery/rs1/atlas.cjs')
const uses=new Map(Object.keys(catalogue).map(id=>[id,new Set()]))
function inspect(id,source){
 for(const [,names] of source.replace(/\/\/[^\n]*/g,'').matchAll(/\bload\(([^)]+)\)/g)){
  for(const name of names.split(',').map(s=>s.trim()))uses.get(name)?.add(id)
 }
}
for(const {id,source} of require('../gallery/full.cjs').inventory())inspect(id,source)
const credentials=series(conventions[0],measure)
for(let i=1;i<=120;i++)inspect('rs1-'+i,atlas(i,0,conventions[0],measure,credentials).source)
// Transfer single-gallery assets into independent experiments. No raw SVG.
const probes={
 'granular-column':'load(grain);each(i,5);grain(55,40+i*18,30*i,2,1);end()',
 'lever-arm':'load(spoon);S=spoon(70,80,30,1,1);circle(S.bowl,3,#ffffff);observe(arm,hypot(S.bowl.x-S.tip.x,S.bowl.y-S.tip.y))',
 'temperature-map':'load(land);group(160,120,0,.4,1);land(#92c5bb);end()',
 'polar-product':'load(phasors);P=mul(cis(t),cis(2*t));circle(120+70*P.x,120+70*P.y,5,#ffffff);observe(power,sq(P))',
 'resistance':'load(si);A=inUnit(12*V/(6*ohm),amp);circle(120,120,A*10,#ffffff);observe(current,A)',
 'ray-profile':'load(bending);S=samples(i,33);P=point(20+8*i,190-10*impact(5,i*pi/32));end();path(none,#ffffff,2,1,trace(S.P))'
}
for(const [id,body] of Object.entries(probes)){
 const source='scene(320,240,1);'+body
 const result=sdk.sampleDrawing(source,.37)
 const {signals}=result.observations
 if(id==='lever-arm')assert(Math.abs(signals.arm-40)<1e-8)
 if(id==='polar-product')assert(Math.abs(signals.power-1)<1e-8)
 if(id==='resistance')assert.equal(signals.current,2)
 assert.match(result.svg,/<(?:circle|path)\b/)
 inspect('probe-'+id,source)
}
for(const [id,consumers] of uses){
 const entry=catalogue[id]
 assert(entry.description&&entry.use&&Array.isArray(entry.anchors),id)
 assert(consumers.size>=2,id+' needs a second use')
}
console.log(uses.size,'asset entries with guidance and at least two consumers including transfer probes')
