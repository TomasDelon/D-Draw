'use strict'

// Closed paths are indicated by repeating the first point at the end.
const sub = (a,b) => a.map((v,i) => v-b[i])
const add = (a,b) => a.map((v,i) => v+b[i])
const mul = (a,s) => a.map(v => v*s)
const dot = (a,b) => a.reduce((s,v,i) => s+v*b[i],0)
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm = a => Math.hypot(...a)
const unit = a => { const n=norm(a); if (!(n>1e-12)) throw new RangeError('path has coincident points or a reversal'); return mul(a,1/n) }
const equal = (a,b) => a.every((v,i) => v===b[i])
function vector(v) {
  if (!Array.isArray(v) || v.length!==3 || !v.every(x => Number.isFinite(x) && Math.abs(x)<=1e6)) throw new RangeError('expected a finite 3D point bounded by 1e6')
  return v.slice()
}
function path(points) {
  if (!Array.isArray(points) || points.length<2 || points.length>740) throw new RangeError('path must have 2 to 740 points')
  const p=points.map(vector)
  for(let i=1;i<p.length;i++) if(equal(p[i-1],p[i])) throw new RangeError('path has coincident consecutive points')
  return p
}
function count(sides) {
  if (!Number.isInteger(sides) || sides<3 || sides>128) throw new RangeError('sides must be an integer from 3 to 128')
}
function rotate(v,axis,angle) {
  return add(add(mul(v,Math.cos(angle)),mul(cross(axis,v),Math.sin(angle))),mul(axis,dot(axis,v)*(1-Math.cos(angle))))
}
function transport(n,a,b) {
  const c=cross(a,b), s=norm(c), d=Math.max(-1,Math.min(1,dot(a,b)))
  if (s<1e-12) {
    if(d<0) throw new RangeError('path reverses direction')
    return n
  }
  return rotate(n,mul(c,1/s),Math.atan2(s,d))
}
function faces(rings,closed) {
  const result=[], sides=rings[0].length, segments=closed?rings.length:rings.length-1
  for(let i=0;i<segments;i++) for(let j=0;j<sides;j++) {
    const a=rings[i][j], b=rings[i][(j+1)%sides], c=rings[(i+1)%rings.length][(j+1)%sides], d=rings[(i+1)%rings.length][j]
    // Collapse axis vertices into triangles; omit edges that lie on the axis.
    if(equal(a,b) && equal(c,d)) continue
    result.push(equal(a,b)?[a,c,d]:equal(c,d)?[a,b,c]:[a,b,c,d])
  }
  return result
}
function sweep(points,radius,sides) {
  let p=path(points); count(sides)
  if (!Number.isFinite(radius) || radius<=0 || radius>1e6) throw new RangeError('radius must be positive and at most 1e6')
  const closed=p.length>2 && equal(p[0],p[p.length-1]); if(closed) p=p.slice(0,-1)
  if(closed && p.length<3) throw new RangeError('closed path needs three distinct vertices')
  const seg=[]; for(let i=0;i<(closed?p.length:p.length-1);i++) seg.push(unit(sub(p[(i+1)%p.length],p[i])))
  const tangents=p.map((_,i) => !closed && i===0 ? seg[0] : !closed && i===p.length-1 ? seg[seg.length-1] : unit(add(seg[(i-1+seg.length)%seg.length],seg[i%seg.length])))
  const t=tangents[0], basis=[[1,0,0],[0,1,0],[0,0,1]].sort((a,b)=>Math.abs(dot(a,t))-Math.abs(dot(b,t)))[0]
  const normals=[unit(cross(t,basis))]
  for(let i=1;i<p.length;i++) normals.push(transport(normals[i-1],tangents[i-1],tangents[i]))
  if(closed) {
    const end=transport(normals[normals.length-1],tangents[tangents.length-1],t)
    const correction=Math.atan2(dot(t,cross(end,normals[0])),dot(end,normals[0]))
    const lengths=[0]; for(let i=1;i<p.length;i++) lengths.push(lengths[i-1]+norm(sub(p[i],p[i-1])))
    const total=lengths[lengths.length-1]+norm(sub(p[0],p[p.length-1]))
    for(let i=1;i<p.length;i++) normals[i]=rotate(normals[i],tangents[i],correction*lengths[i]/total)
  }
  const rings=p.map((point,i)=>{const binormal=cross(tangents[i],normals[i]); return Array.from({length:sides},(_,j)=>add(point,mul(add(mul(normals[i],Math.cos(2*Math.PI*j/sides)),mul(binormal,Math.sin(2*Math.PI*j/sides))),radius)))})
  return faces(rings,closed)
}
function extrude(points,offset) {
  const p=path(points), v=vector(offset)
  if(norm(v)<=1e-12) throw new RangeError('extrusion offset must be nonzero')
  return p.slice(0,-1).map((a,i)=>[a,p[i+1],add(p[i+1],v),add(a,v)])
}
function revolve(points,axis,sides) {
  const p=path(points); count(sides)
  const axes={x:[1,0,0],y:[0,1,0],z:[0,0,1]}
  if (!Object.hasOwn(axes,axis)) throw new RangeError('axis must be x, y or z')
  const a=axes[axis]
  const rings=p.map(point => {
    if(norm(cross(a,point))<1e-12) return Array.from({length:sides},()=>point.slice())
    return Array.from({length:sides},(_,j)=>rotate(point,a,2*Math.PI*j/sides))
  })
  return faces(rings,false)
}
module.exports={sweep,extrude,revolve}
