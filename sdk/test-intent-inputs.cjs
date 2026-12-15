'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const inspect=s=>sdk.inspectDrawing(s,{details:true})
function patch(source,target,path,value){
 const {sourceHash,inputs}=inspect(source)
 const field=inputs.find(i=>i.target===target&&String(i.path)===String(path))
 assert(field,JSON.stringify({target,path,inputs}))
 assert.equal(Number(source.slice(field.span.start,field.span.end)),field.value)
 const edit={op:'set-input',sourceHash,target,path,value}
 const next=sdk.editDrawing(source,edit)
 assert.equal(next,source.slice(0,field.span.start)+value+source.slice(field.span.end))
 assert.throws(()=>sdk.editDrawing(next,edit),{code:'INTENT_STALE'})
 return next
}
const secant='secant(sin,0,2.5);move(Q,0);lock()'
assert.equal(patch(secant,'secant',[2],1.5),'secant(sin,0,1.5);move(Q,0);lock()')
const poly='tangent([0, 0, .5], -1.6)\r\nmove(P,1.6)'
assert.equal(patch(poly,'tangent',[0,2],2),poly.replace('.5','2'))
assert.equal(patch('project(3,4,1,0)','project',[0],5),'project(5,4,1,0)')
const torus='cut(torus(2,.7),.38).range(-.88,.88).linked.symbols()'
assert.equal(patch(torus,'cut',[0,1],.6),torus.replace('.7','0.6'))
assert.equal(patch(torus,'cut',[1],-.2),torus.replace('.38','-0.2'))
const named='R=2; S=torus(R,.7); P=point(S,0,0); show(S,P)'
assert.equal(patch(named,'R',[],3),named.replace('R=2','R=3'))
const view='surface(x^2+y^2,-2,2).view(30,25)'
assert.equal(patch(view,'surface',[2],3),view.replace(',2)',',3)'))
const beam='optics(1.5,1,37,60,1).symbols()'
assert.equal(patch(beam,'optics',[2],41),beam.replace('37','41'))
for(const value of [null,'2);show(A)',{},'1','1,2']){
 assert.throws(()=>sdk.editDrawing(beam,{op:'set-input',target:'optics',path:[2],value}),{code:'INTENT_EDIT'})
}
for(const path of [[0],[1,0],[1.5],[-1],['1'],null]){
 assert.throws(()=>sdk.editDrawing(torus,{op:'set-input',target:'cut',path,value:1}),{code:'INTENT_EDIT'})
}
assert.throws(()=>sdk.editDrawing(torus,{op:'set-input',target:'cut',path:[0,1],value:3}),{code:'INTENT_INVALID_SOURCE'})
assert.throws(()=>sdk.editDrawing(beam,{op:'set-input',target:'optics',path:[2],value:70}),{code:'INTENT_INVALID_SOURCE'})
console.log('Numeric edits, nested arguments, stale inputs and domain checks passed')
const arc='O=(0,0);A=on(O,2,40);circle(O,2);segment(O,A)'
assert.equal(patch(arc,'A',[2],65),arc.replace('40','65'))
const plan='model();u=parameter(1,0,2);P=dot(u,0);show(P);handle(P)'
const changes=[{target:'u',path:[0],value:4},{target:'u',path:[1],value:3},{target:'u',path:[2],value:5}]
assert.throws(()=>sdk.editDrawing(plan,{op:'set-input',...changes[0]}),{code:'INTENT_INVALID_SOURCE'})
assert.equal(sdk.editDrawing(plan,{op:'set-inputs',changes}),plan.replace('1,0,2','4,3,5'))
assert.throws(()=>sdk.editDrawing(plan,{op:'set-inputs',changes:[changes[0],changes[0]]}),{code:'INTENT_CONFLICT'})
const binary='graph();layer(A);layer(B);initial(A);final(B);A->A("0");A->B("1");B->A("0");B->B("1");run("1")'
const nfa='graph();layer(A);layer(B);initial(A);final(B);A->B("ε");B->B("x");alphabet("x");nfa("x")'
for(const [src,word] of [[binary,'001'],[nfa,'']]){
 const report=inspect(src)
 assert.equal(report.motion.word,src.slice(-3,-2))
 const next=sdk.editDrawing(src,{op:'set-word',value:word,sourceHash:report.sourceHash})
 assert.equal(next,src.slice(0,-3)+word+'")')
 assert.equal(inspect(next).motion.variables[0].bounds[1],word.length)
}
const repeated='model();A=dot(0,0);B=dot(1,1);show(A);panel(dot(3,0));panel(dot(4,0))'
assert.throws(()=>sdk.editDrawing(repeated,{op:'set-input',target:'panel',path:[0,0],value:6}),{code:'INTENT_AMBIGUOUS'})
assert.equal(sdk.editDrawing(repeated,{op:'set-input',target:'panel',occurrence:1,path:[0,0],value:6}),repeated.replace('4,0','6,0'))
const styled='model()\nA=dot(0,0)\nB=dot(1,1)\nshow(A,B,\n directed(A,B,1).construction)'
assert.equal(patch(styled,'show',[2,2],.85),styled.replace(',1).construction',',0.85).construction'))
assert.equal(patch('cut(sphere(3),z=.5).linked','cut',[1],.25),'cut(sphere(3),z=0.25).linked')
assert.throws(()=>sdk.editDrawing(binary,{op:'set-word',value:'x");run("0'}))
console.log('Atomic edits, graph input words and repeated and styled calls passed')
const defaultMedium='optics(1.5,,37,60,1)'
assert.equal(patch(defaultMedium,'optics',[2],42),'optics(1.5,,42,60,1)')
assert(!inspect(defaultMedium).inputs.some(i=>String(i.path)==='1'))
