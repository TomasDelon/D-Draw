'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const fs=require('node:fs')
test('the tabulated impacts converge on the intended radius for direct and winding rays',()=>{
 const ray=sdk.compileProgram('scene(400,300,1);load(bending);r=drag(3,3,15);a=drag(1,0,9.43);observe(b,impact(r,a));circle(1,1,1,#000000)')
 // Independent centered difference solution of u''=1.5u²-u. Initialize
 // at h with the third-order expansion about u=0, uprime=1/b.
 let max=0
 for(const r of [3,3.2,4.7,8,12.25,15])for(const a of [.13,.459,1.56,2.38,3,3.65,4.9,5.51,6.27,7.23,8.15,9.38]){
  const {b}=ray(0,{r,a}),n=16000,h=a/n
  let prev=0,x=h*(1-h*h/6)/b
  for(let i=1;i<n;i++)[prev,x]=[x,2*x-prev+h*h*x*(1.5*x-1)]
  const error=Math.abs(x*r-1)
  max=Math.max(max,error)
  assert.ok(error<.005,JSON.stringify({r,a,b,error}))
 }
 console.log('Largest sampled relative inverse-radius error',max)
})
test('numeric response table is reproducible and packaged intact',()=>{
 const source=fs.readFileSync(__dirname+'/examples/assets/bending.dd','utf8')
 assert.equal(require('./scripts/bending.cjs').generate(),source)
 assert.equal(require('./scene-library.cjs').assets.bending.source,source)
})
test('concatenate lookup columns and soften unrelated artwork',()=>{
 const start='scene(400,300,1);x=drag(1.5,0,3);v=concat(list(0,2),list(4,6));observe(y,at(v,x));'
 const shape='circle(100,100,30,#abdcee)'
 const src=start+'soften(7);'+shape+';end()'
 assert.equal(sdk.compileProgram(src)(0).y,3)
 assert.match(sdk.compileSampler(src)(0).svg,/feGaussianBlur/)
 assert.throws(()=>sdk.compileSampler(src.replace('soften(7)','soften(80)')),/soften/)
 assert.throws(()=>sdk.compileSampler(src.replace('list(4,6)','4')),/concat/)
})
