const sdk=require('../sdk')
const before=require('../sdk/model-depth-v1.cjs'),after=require('../sdk/model-depth.cjs')
const {Depth}=require('../sdk/examples/verification/composition.json')
for(const n of [12,22]){
const faces=sdk.expandDrawing(Depth.replace('model();','model();box(-3,3,-3,3,-3,3,'+n+');')).spec.layers[0].faces
const x=faces.flat()
const max=[0,1,2].map(j=>Math.max(...x.map(p=>p[j])))
const scale=162/Math.hypot(...max)
for(let i=0;i<60;i++){
 const a=-.92-i*.05,b=.42+i*.08,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
 const project=([x,y,z])=>[320+scale*(c*y-s*x),190+scale*(S*(c*x+s*y)-C*z),scale*(C*(c*x+s*y)+S*z)]
 const ref=before([['G',faces]],project)('G'),out=after([['G',faces]],project)('G')
 for(const k of ['front','rear'])if(ref[k]!==out[k]){
  let j=0;while(j<ref[k].length&&ref[k][j]===out[k][j])j++
  console.log(n,i,k,ref[k].length,out[k].length,ref[k].slice(j-12,j+42),out[k].slice(j-12,j+42))
  process.exit(1)
 }
}
}
