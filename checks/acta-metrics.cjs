'use strict'
// Use the existing offline benchmark environment, not the portable runtime.
const enc=require('js-tiktoken').getEncoding('o200k_base')
const sdk=require('../sdk'),assert=require('node:assert/strict')
const examples=[
 ['force','load(si);k=4*N/m;x=10*cm;observe(E,inUnit(k*x^2/2,J))','stiffness=quantity(4,1,0,-2,0);distance=quantity(.1,0,1,0,0);observe(E,inUnit(stiffness*distance^2/2,quantity(1,1,2,-2,0)))'],
 ['vectors','load(vectors);P=point(3,4);observe(Q,rotate(P,pi/2))','P=point(3,4);a=pi/2;observe(Q,point(P.x*cos(a)-P.y*sin(a),P.x*sin(a)+P.y*cos(a)))'],
 ['impact','load(dynamics);C=impactPair(1,2,1,0,1);observe(v,C.second)','m1=1;m2=2;u=1;v=0;e=1;impulse=(1+e)*(u-v)/(1/m1+1/m2);observe(v,v+impulse/m2)']
]
for(const [id,a,b] of examples){
 const [x,y]=[a,b].map(src=>'program();'+src)
 assert.deepEqual(sdk.compileProgram(x)(0),sdk.compileProgram(y)(0))
 console.log(id,enc.encode(x).length,enc.encode(y).length)
}
for(const model of ['terra','luna']){
 const sources=require('./fixtures/acta/'+model+'.json')
 console.log(model,sources.map(src=>enc.encode(src).length))
}
const raw=require('node:fs').readFileSync(__dirname+'/fixtures/acta/segment.svg','utf8')
console.log('handwritten segment SVG',enc.encode(raw).length)
