'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const scene=(angle,resolution=4)=>'box(-2,2,-2,2,-2,2,'+resolution+');S=sphere(1);P=plane(0,0,1,-1.7,.3);A=dot(.36,.91,0);B=dot(.36,.72,0);L=segment(A,B);show(S.glass,P.faint,A,B,L);orbitCamera(0,0,'+angle+');paintOrder(split)'
function verify(svg,resolution){
 // At z=0 the projected equator is a regular 2n-gon. The edge normal
 // nearest the sample direction determines its supporting half-plane.
 const n=2*resolution,step=2*Math.PI/n
 const support=Math.min(...Array.from({length:n/2},(_,i)=>{
  const t=(i+.5)*step
  return (Math.cos(step/2)-.36*Math.cos(t))/Math.sin(t)
 }))
 const dot=id=>svg.match(new RegExp('<circle data-object="'+id+'"[^>]+>'))[0]
 const point=id=>Number(dot(id).match(/cx="([^"]+)"/)[1])
 for(const [id,y] of [['A',.91],['B',.72]])
  assert(dot(id).includes('data-depth="'+(y<support?'rear':'front')+'"'),dot(id))
 const line=side=>svg.match(new RegExp('<path data-object="L" data-depth="'+side+'"[^>]* d="([^"]+)"'))?.[1]
 assert(line('rear'))
 if(support>.91)assert(!line('front'))
 else{
  const x=point('B')+(point('A')-point('B'))*(support-.72)/.19
  for(const side of ['front','rear'])assert(line(side).slice(1).split(/[ML]/).some(p=>Math.abs(parseFloat(p)-x)<.02),side+' '+line(side))
 }
}
test('split mesh point and line visibility matches the rendered equator from each side',()=>{
 for(const r of [4,6,8])for(const angle of [90,-90]){
  const src=scene(angle,r)
  verify(sdk.sampleDrawing(src,0).svg,r)
  for(const format of ['static-svg','interactive-svg'])verify(sdk.createRevision(src,{format}).artifact,r)
 }
})
test('a convex shell and a plane remain within the bounded partition budget',()=>{
 for(const r of [5,7,10,12,16,20,22]){
  const svg=sdk.sampleDrawing(scene(90,r),0).svg
  assert(svg.includes('data-facet'))
  assert(!svg.includes('NaN'))
 }
 assert.throws(()=>sdk.sampleDrawing(scene(90,24),0),/2048/)
})
test('earlier mixed sphere and plane revisions still recover',()=>{
 const ids=['a397a673b1fd36b1d5770f05e313aef1892cb8db54d6dc42833b8b56919a2b64',
  'bed95f52184181c16ac59778a3edcfd0ea67e3be6f1d7fc4be0e24c2ae8e3eee',
  '052a382cf86cb09e6da3c732bdcbb122c2f0eba635fe68eb3e3c24c6412e6791']
 for(const [i,format] of ['static-svg','interactive-svg','animated-svg'].entries()){
  const old=require('./viewport.cjs').previousZoom(()=>sdk.createRevision(scene(90),{format},{generateDiagram:require('./generation.cjs').previousFacetVisibility}))
  // These pinned IDs include the development version in the hashed fields.
  const {revisionId,...fields}=old.manifest
  fields.sdkVersion='1.3.0-dev.0'
  assert.equal(require('./json-data.cjs').digest(fields),ids[i])
  assert.equal(sdk.rebuildRevision({...fields,revisionId:ids[i]}).artifact,old.artifact)
 }
})
test('a tilted transparent plane passes behind, through and in front of a curved shell',()=>{
 for(const r of [8,12])for(const side of [-1,1]){
  const src='box(-2,2,-2,2,-2,2,'+r+');S=sphere(1);P=plane(1,0,1,.1,1.6);A=dot(0,0,0);B=dot(1,1,0);show(S.glass,P.faint,A,B);orbitCamera(0,0,'+side*90+');paintOrder(split)'
  const svg=sdk.sampleDrawing(src,0).svg
  const projected=id=>svg.match(new RegExp('<circle data-object="'+id+'" cx="([^"]+)" cy="([^"]+)"')).slice(1).map(Number)
  const [u,v]=projected('A'),[a,b]=projected('B')
  const polys=[...svg.matchAll(/<path data-object="([SP])" data-facet="" d="([^"]+)"/g)]
   .map(([,name,d])=>({name,points:d.slice(1,-1).split('L').map(p=>p.split(' ').map(Number))}))
  const counts=[0,0,0]
  for(const x of [-.842,-.798,-.314,-.071,.153,.456,.831,.878])for(const y of [-.241,-.102,.067,.219]){
   // Each ray is well inside the projected shell. Its plane hit has
   // z=.1-x. A convex sampled shell lies inside the unit sphere and
   // contains the ball of radius cos(pi/(2r))^2 (angular grid spacing).
   const inner=Math.cos(Math.PI/(2*r))**2
   const radius2=x*x+y*y+(.1-x)**2
   if(radius2>=inner**2&&radius2<=1)continue
   const px=u+(a-u)*y,py=v+(b-v)*x
   const stack=polys.filter(({points})=>points.reduce((inside,[i,j],k)=>{
    const [m,n]=points[(k+1)%points.length]
    return inside!==((j>py)!==(n>py)&&i+(py-j)*(m-i)/(n-j)>px)
   },false)).map(o=>o.name)
   const position=radius2<inner**2?1:side*(.1-x)>0?2:0
   counts[position]++
   assert.equal(stack.join(''),['PSS','SPS','SSP'][position],JSON.stringify({side,r,x,y,stack}))
  }
  assert(counts.every(n=>n>0))
 }
})
