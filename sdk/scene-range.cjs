'use strict'
// A table and an invariant check must visit the same input states.
module.exports=function sceneRange(run,{samples=25,sweep,inputs={},time}={}){
 if(!Number.isInteger(samples)||samples<2||samples>145)throw RangeError('Choose 2 to 145 samples')
 if(!inputs||typeof inputs!=='object'||Array.isArray(inputs))throw TypeError('Expected named numeric inputs')
 let axis
 if(sweep!==undefined){
  if(typeof sweep!=='string'||!Object.hasOwn(run.inputs,sweep)||Object.hasOwn(inputs,sweep))
   throw TypeError('Choose an input to sweep without fixing its value')
  axis=run.inputs[sweep]
  if(axis.step){
   samples=axis.max-axis.min+1
   if(samples>145)throw RangeError('Choose a discrete input with at most 145 positions')
  }
 }else if(time!==undefined)throw TypeError('Use a fixed time only with an input sweep')

 return {samples,at(phase){
  const t=axis?(time===undefined?0:time):run?phase*run.seconds:0
  let values=inputs
  if(axis){
   const offset=phase*(axis.max-axis.min)
   if(axis.step&&Math.abs(offset-Math.round(offset))>1e-10)throw RangeError('An explicit phase must select an integer step')
   values={...inputs,[sweep]:phase===1?axis.max:axis.min+(axis.step?Math.round(offset):offset)}
  }
  return {time:t,inputs:values,coordinate:axis?values[sweep]:t,observations:run(t,values)}
 }}
}
