const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('./../sdk/examples/verification/connected.json')
const assert=require('node:assert/strict')
const cases=[
 [examples.truss,'-8','-12'],[examples.divider,'4000),resistor','2000),resistor'],
 ['model();F=plot(sin(x),-2,2);P=at(F,.5);T=taylor(F,.5,3);show(F,T,P)','sin(x)','cos(x)'],
 ['model();A=dot(1,2);B=dot(-1,0);L=segment(A,B);show(L,A,B)','1,2','2,2'],
 [require('../sdk/test-independent.cjs'),'2,1,3','2.5,1,3']
]
let comparisons=0,used=0
for(const theme of ['light','dark'])for(const [source,from,to] of cases){
 const warm=sdk.createModelSession({theme}),edited=source.replace(from,to)
 assert.notEqual(source,edited)
 for(const input of [source,edited,source]){
  assert.throws(()=>warm.update(input+';show(Missing)'))
  for(const phase of [0,.25,.5,.75,1]){
   const {svg,reused}=warm.update(input,phase)
   const fresh=sdk.createModelSession({theme}).update(input,phase)
   assert.ok(svg===fresh.svg,input+' cold and warm differ at '+phase)
   if(reused.length)used++
   comparisons++
  }
 }
}
assert.ok(used>0)
console.log(comparisons+' byte-identical model renders, '+used+' with reused objects')
