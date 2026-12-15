const {expr}=require('./lab-api.cjs')()
module.exports=function warp(object,coordinates){
 if(![2,3].includes(coordinates.length))throw TypeError('Expected two or three coordinate expressions')
 const flat=coordinates.length===2
 if(!object.flat&&flat)throw TypeError('Use three coordinates for spatial geometry')
 if(object.frames||object.anchor||object.graph)throw TypeError('Warp geometry before attaching controls or keyframes')
 const functions=coordinates.map(s=>expr(s,['x','y','z']))
 const map=p=>{
  const q=functions.map(f=>f(...p))
  if(!q.every(Number.isFinite))throw RangeError('Warp crosses an undefined coordinate')
  if(flat)q.push(0)
  return q
 }
 const subdivide=line=>line.length!==2?line:Array.from({length:65},(_,i)=>line[0].map((x,j)=>x+(line[1][j]-x)*i/64))
 const source=object.lines?.map(subdivide)
 return {flat,lines:source?.map(line=>line.map(map)),faces:object.faces?.map(face=>face.map(map)),dots:object.dots,points:object.points?.map(map),source}
}
