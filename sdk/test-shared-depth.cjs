'use strict'
const assert=require('node:assert/strict')
const shared=require('./model-shared-depth.cjs')
const edgeDepth=require('./model-depth-v2.cjs')
const queryDepth=require('./model-depth.cjs')
const visibility=require('./model-visibility.cjs')
const points=Array.from({length:13},(_,i)=>Array.from({length:9},(_,j)=>{
 const u=i*Math.PI/6,v=j*Math.PI/4
 return [(2+Math.cos(v))*Math.cos(u),(2+Math.cos(v))*Math.sin(u),Math.sin(v)]
}))
const faces=points.slice(1).flatMap((row,i)=>row.slice(1).map((p,j)=>[points[i][j],points[i][j+1],p,row[j]]))
const plane=[[[-2,-1,.1],[2,-1,.1],[2,1,.1],[-2,1,.1]]]
const xy=p=>+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
for(const meshes of [[['S',faces]],[['S',faces],['T',plane]]]){
 for(let i=0;i<=48;i++){
  const a=i*Math.PI/24,c=Math.cos(a),s=Math.sin(a),C=Math.cos(2*a),S=Math.sin(2*a)
  const project=([x,y,z])=>[310+52*(c*y-s*x),190+52*(S*(c*x+s*y)-C*z),52*(C*(c*x+s*y)+S*z)]
  const old=edgeDepth(meshes,project)
  let calls=0
  const scene=shared(meshes,p=>{calls++;return project(p)})
  assert.equal(calls,meshes.reduce((n,[,f])=>n+new Set(f.flat().map(p=>p.join(','))).size,0))
  const before=visibility(queryDepth,meshes,null,project)
  const after=visibility(()=>scene.query,meshes,null,project)
  for(const [name,polygons] of meshes){
   const paths=old(name)
   assert.deepEqual(scene.edges(name),paths)
   const d=polygons.map(face=>{
    const ps=face.map(project)
    if(ps.reduce((sum,[x,y],j)=>{const q=ps[(j+1)%ps.length];return sum+x*q[1]-y*q[0]},0)<0)ps.reverse()
    return 'M'+ps.map(xy).join('L')+'Z'
   }).join('')
   assert.equal(scene.fills.get(name),d)
  }
  for(const line of [points[3],[[-4,0,0],[4,0,0]],[[0,-4,1],[0,4,1]]]){
   assert.deepEqual(after.paths([line]),before.paths([line]))
   for(const p of line)assert.equal(after.hidden(p),before.hidden(p))
  }
 }
}
console.log('98 camera and mesh combinations preserved fills, front and rear edges, curve runs and point visibility')

// An equatorial ray through the origin meets the torus at radii 1 and 3.
// From above, the hole is open and the outer rim is on the silhouette.
for(const sign of [-1,1]){
 const meshes=[['S',faces]]
 const side=([x,y,z])=>[310+52*y,190-52*z,52*sign*x]
 const top=([x,y,z])=>[310+52*x,190-52*y,52*sign*z]
 for(const [project,probes] of [
  [side,[[[3*sign,0,0],false],[[sign,0,0],true],[[0,0,0],true],[[-3*sign,0,0],true]]],
  [top,[[[0,0,0],false],[[2,0,sign],false],[[2,0,-sign],true],[[3,0,0],false]]]
 ]){
  const scene=shared(meshes,project)
  const visible=visibility(()=>scene.query,meshes,null,project)
  for(const [point,hidden] of probes)assert.equal(visible.hidden(point),hidden,point.join(','))
  if(project===top){
   const spans=visible.paths([[[-4,0,0],[4,0,0]]])
   assert.equal(spans.front,'M102 190L154 190M258 190L362 190M466 190L518 190')
   const hidden=spans.rear.split('M').slice(1).map(run=>{
    const xs=run.split('L').map(pair=>{
     const [x,y]=pair.split(' ').map(Number)
     assert.equal(y,190)
     return x
    })
    assert(xs.every((v,i)=>!i||v>xs[i-1]))
    return [xs[0],xs.at(-1)]
   })
   assert.deepEqual(hidden,[[154,258],[362,466]])
  }
 }
}

// A second spatial panel must project against its own center and scale.
// A mixed-material scene must retain independent coverage for opaque faces.
const sdk=require('./index.cjs')
const previous=require('./generation.cjs').previousFacetVisibility
const model='model();S=patch(u,v,u*v,-1,1,-1,1,6,6);T=patch(4*u,4*v,1,-1,1,-1,1,5,5);A=dot(0,0,-1);'
for(const [display,eligible] of [
 ['material(G,blue,1,.2,glass);use(S,G);use(T,G);show(S,A);panel(T,A)',true],
 ['show(S.glass,T.glass,A)',true],
 ['show(S.glass,T.faint,A)',false],
 ['show(S.glass,T.shaded,A)','mixed']
]){
 const input=model+display
 const opts={theme:'dark',format:'interactive-svg'}
 const prior=previous(input,opts).svg
 const current=sdk.generateDiagram(input,opts).svg
 if(eligible==='mixed'){
  assert.match(current.split('<script')[0],/data-facet=/)
  assert.doesNotMatch(prior.split('<script')[0],/data-facet=/)
  continue
 }
 assert.equal(prior.split('<script')[0],current.split('<script')[0])
 assert.equal(prior!==current,eligible)
}
console.log('Axial torus rays, both camera sides, multiple panels and mixed material fallback passed')
