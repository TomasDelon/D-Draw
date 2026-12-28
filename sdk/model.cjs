const {args,expr}=require('./lab-api.cjs')('light')
const matrices=require('./matrix.cjs')
const planar=require('./planar-geometry.cjs')
const iso=require('./isosurface.cjs')
// Keep the order of overloaded operations. Only load an extension when
// the earlier handlers have declined the call. Context stays local to parse.
const calls=require('./model-calls.cjs')
const baseMarks=require('./model-marks.cjs')
const marks=baseMarks.indexed(baseMarks)
const annotations=require('./model-annotations.cjs')
const extensions=[]
const loaders=[
 ()=>require('./model-cut.cjs'),
 ()=>require('./model-ports.cjs'),
 ()=>require('./model-drafting.cjs'),
 ()=>require('./model-cell.cjs'),
 ()=>require('./model-quantum.cjs'),
 ()=>require('./model-light.cjs'),
 ()=>require('./model-mechanics.cjs'),
 ()=>require('./model-physical.cjs'),
 ()=>require('./model-beam.cjs'),
 ()=>require('./model-coordinates.cjs'),
 ()=>require('./model-algebra.cjs'),
 ()=>require('./model-outlines.cjs'),
 ()=>require('./model-response.cjs'),
 ()=>require('./model-complexes.cjs'),
 ()=>require('./model-kinematics.cjs'),
 ()=>require('./model-logic.cjs'),
 ()=>require('./model-network.cjs'),
 ()=>require('./model-constraints.cjs'),
 ()=>require('./model-signals.cjs'),
 ()=>require('./model-transport.cjs'),
 ()=>require('./model-surface.cjs'),
 ()=>require('./model-analysis.cjs'),
 ()=>require('./model-methods.cjs'),
 ()=>require('./model-statistics.cjs'),
 ()=>require('./model-functions.cjs'),
 ()=>require('./model-process.cjs'),
 ()=>require('./model-spaces.cjs'),
 ()=>require('./model-fields.cjs')
]
function number(s){
 const x=expr(s,[])()
 if(!Number.isFinite(x))throw RangeError('Expected finite number')
 return x
}
const closed=p=>p.length?[...p,p[0]]:[]
const lift=([x,y,z=0])=>[x,y,z]
function surface(rows){
 const faces=[]
 for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++)
  faces.push([rows[i-1][j-1],rows[i][j-1],rows[i][j],rows[i-1][j]])
 return {faces}
}
function parse(source,memo,sampled=false){
 const objects=new Map(),shown=[]
 let bounds=[-2,2,-2,2,-2,2],resolution=12,weight=0,complexObjects=0
 let building
 const get=name=>{
  if(!objects.has(name))throw TypeError('Expected an earlier object named '+name)
  if(building&&memo?.read)memo.read(building,name)
  return objects.get(name)
 }
 function mesh(o){
  if(!o.faces&&o.field)o.faces=iso.mesh(o.field,bounds,resolution)
  if(!o.faces)throw TypeError('Expected a surface or solid')
  return o.faces
 }
 function build(op,a){
  const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
  const nums=()=>a.map(number)
  switch(op){
   case 'graph':{
    count(3)
    const f=expr(a[0],['x','y']),lo=number(a[1]),hi=number(a[2])
    if(!(hi>lo))throw RangeError('Expected increasing graph domain')
    const axis=Array.from({length:resolution+1},(_,i)=>lo+i*(hi-lo)/resolution)
    return {...surface(axis.map(x=>axis.map(y=>[x,y,f(x,y)]))),f,lo,hi,expression:a[0]}
   }
   case 'clip':{
    count(5)
    const A=get(a[0]),[u,v,w,d]=a.slice(1).map(number)
    if(!Math.hypot(u,v,w))throw RangeError('Clipping plane needs a nonzero normal')
    const dist=([x,y,z])=>u*x+v*y+w*z-d
    const faces=[]
    for(const face of mesh(A)){
     const out=[]
     for(let i=0;i<face.length;i++){
      const p=face[i],q=face[(i+1)%face.length],x=dist(p),y=dist(q)
      if(x<=0)out.push(p)
      if(x*y<0)out.push(p.map((c,j)=>c+x/(x-y)*(q[j]-c)))
     }
     if(out.length>=3)faces.push(out)
    }
    return {faces,...A.flat?{flat:true}:{},implicit:!!A.field||A.implicit}
   }
   case 'geodesic':{
    count(7)
    const A=get(a[0]),p=a.slice(1).map(number)
    const points=require('./mesh-analysis.cjs').geodesic(mesh(A),p.slice(0,3),p.slice(3))
    return {points,lines:[points]}
   }
   case 'curvature':{
    count(2)
    const G=get(a[0])
    if(!G.f||!['mean','gaussian'].includes(a[1]))throw TypeError('Expected curvature(graph,mean) or curvature(graph,gaussian)')
    const h=(G.hi-G.lo)*1e-4
    const values=G.faces.map(face=>{
     const x=face.reduce((s,p)=>s+p[0]/4,0),y=face.reduce((s,p)=>s+p[1]/4,0)
     return require('./mesh-analysis.cjs').curvature(G.f,x,y,h)[a[1]]
    })
    const scale=Math.max(...values.map(Math.abs),1e-12)
    const colors=values.map(v=>{
     const target=v<0?[53,133,204]:[235,132,48]
     return '#'+target.map(c=>Math.round(220+(c-220)*Math.abs(v)/scale).toString(16).padStart(2,'0')).join('')
    })
    return {faces:G.faces,values,scale,colors}
   }
   case 'refine':{
    count(2)
    const G=get(a[0]),tolerance=number(a[1]),faces=[]
    if(!G.f||tolerance<=0)throw RangeError('Use refine(graph,positiveTolerance)')
    let unresolved=0
    const mid=(p,q)=>{
     const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2
     return [x,y,G.f(x,y)]
    }
    function visit(face,depth){
     if(faces.length>=8000)throw RangeError('Refinement exceeds 8000 faces')
     const m=face.map((p,i)=>mid(p,face[(i+1)%4])),c=mid(face[0],face[2])
     const error=Math.max(Math.abs(c[2]-face.reduce((s,p)=>s+p[2]/4,0)),
      ...m.map((p,i)=>Math.abs(p[2]-(face[i][2]+face[(i+1)%4][2])/2)))
     if(error>tolerance&&depth<3){
      face.forEach((p,i)=>visit([p,m[i],c,m[(i+3)%4]],depth+1))
     }else{
      if(error>tolerance)unresolved++
      faces.push(face)
     }
    }
    G.faces.forEach(face=>visit(face,0))
    return {...G,faces,unresolved}
   }
   case 'slice':{
    count(3)
    const A=get(a[0]),axis=['x','y','z'].indexOf(a[1]),k=number(a[2])
    if(!A.field||axis<0)throw TypeError('Expected slice(solid,axis,value)')
    return {lines:iso.intersect(A.field,(...p)=>p[axis]-k,bounds,resolution)}
   }
   case 'circle':{
    count(2)
    const O=get(a[0]),edge=objects.has(a[1])?get(a[1]):undefined
    if(edge&&(!edge.flat||edge.points?.length!==1||!O.flat||O.points?.length!==1))throw TypeError("Expected a center and planar rim point")
    const r=edge?Math.hypot(...edge.points[0].map((x,i)=>x-O.points[0][i])):number(a[1])
    if(O.points?.length!==1||!O.flat||r<=0)throw TypeError('Use circle(center,radius) on a planar point')
    const solids=require('./model-solids.cjs')
    return {...solids.section({center:O.points[0],radius:r},solids.plane([0,0,1,0]).plane,resolution),flat:true}
   }
   case 'point':{
    if(a.length===2)return require('./model-solids.cjs').member(get(a[0]),a[0],number(a[1]))
    count(3)
    const G=get(a[0]),x=number(a[1]),y=number(a[2])
    if(!G.f||Math.min(x,y)<G.lo||Math.max(x,y)>G.hi)throw RangeError('Expected a point on the graph domain')
    return {points:[[x,y,G.f(x,y)]],parent:a[0],dots:true,graph:{lo:G.lo,hi:G.hi,expression:G.expression}}
   }
   case 'normal':case 'gradient':case 'tangentPlane':{
    count(2)
    const [G,P]=a.map(get)
    if(op==='tangentPlane'&&G.ball)return require('./model-solids.cjs').tangent(G.ball,P)
    if(!G.f||P.parent!==a[0])throw TypeError('Expected a point defined on the same graph')
    return {...require('./model-local.cjs')(G,P.points[0],op,require('./model-dependent.cjs')),anchor:a[1],relation:op,base:a[0]}
   }
   case 'project4':case 'curve':{
    if(op==='curve'&&a.length===4)return {...build(op,[a[0],a[1],'0',a[2],a[3]]),flat:true}
    const four=op==='project4',dim=four?4:3
    count(four?7:5)
    const distance=four?number(a[6]):0
    const watch=[],functions=a.slice(0,dim).map(s=>expr(s,['t'],watch)),[lo,hi]=a.slice(dim,dim+2).map(number)
    if(!(hi>lo))throw RangeError('Expected an increasing curve domain')
    const points=[],n=resolution*6
    for(let i=0;i<=n;i++){
     const t=lo+(hi-lo)*i/n
     if(i&&watch.some(f=>require('./lab-api.cjs')().zeroBetween(f,t-(hi-lo)/n,t)!==null))throw RangeError('Split curve at singularity')
     const p=functions.map(f=>f(t))
     if(four){
      const w=p.pop()
      if(!(distance>0&&distance-w>1e-8))throw RangeError('Point outside projection domain')
      points.push(p.map(x=>x*distance/(distance-w)))
     }else points.push(p)
    }
    if(!four)require('./model-curves.cjs').register(points,u=>functions.map(f=>f(lo+(hi-lo)*u)))
    return {points,lines:[points]}
   }
   case 'revolve':case 'extrude':case 'sweep':{
    count(op==='extrude'?4:op==='sweep'?3:2)
    const {points}=get(a[0])
    if(!points)throw TypeError('Expected an ordered path')
    const build=require('./path-surface.cjs')
    const faces=op==='extrude'?build.extrude(points,a.slice(1).map(number)):op==='sweep'?build.sweep(points,number(a[1]),number(a[2])):build.revolve(points,a[1],resolution*2)
    return {faces}
   }
   case 'domain':case 'sheets':{
    count(3)
    const result=require('./complex-grid.cjs')[op](a[0],number(a[1]),number(a[2]))
    return op==='domain'?{...result,flat:true}:{faces:result}
   }
   case 'solve':{
    count(9)
    const result=require('./ode.cjs').solve(a.slice(0,3),a.slice(3,6).map(number),...a.slice(6).map(number))
    if(result.diagnostic)throw RangeError('Integration stopped at step '+result.stepsCompleted)
    return {...result,lines:[result.points]}
   }
   case 'map':count(3);return {flat:true,lines:require('./complex-grid.cjs').grid(a[0],...a.slice(1).map(number))}
   case 'sites':{
    if(a.length<6||a.length%2||a.length>128)throw TypeError('Use 3 to 64 x,y pairs')
    const p=nums()
    return {flat:true,points:p.flatMap((x,i)=>i%2?[]:[[x,p[i+1],0]]),dots:true}
   }
   case 'hull':case 'voronoi':case 'delaunay':{
    count(1)
    const p=get(a[0]).points.map(q=>q.slice(0,2))
    const cells=op==='hull'?[planar.hull(p)]:op==='voronoi'?planar.voronoi(p,bounds.slice(0,4)):planar.delaunay(p)
    return {flat:true,lines:cells.map(c=>closed(c.map(lift)))}
   }
   case 'matrix':{
    if(![4,9].includes(a.length))throw TypeError('Use four or nine row-major entries')
    const n=Math.sqrt(a.length),v=nums()
    return {matrix:Array.from({length:n},(_,i)=>v.slice(i*n,i*n+n))}
   }
   case 'inverse':case 'transpose':case 'U':case 'S':case 'V':{
    count(1)
    const A=get(a[0]).matrix
    return {matrix:op.length===1?matrices.svd(A)[op]:matrices[op](A)}
   }
   case 'grid':{
    count(1)
    const [n]=nums(),lines=[]
    if(!Number.isInteger(n)||n<1||n>32)throw RangeError('Use grid(1) through grid(32)')
    for(let i=-n;i<=n;i++)lines.push([[-n,i,0],[n,i,0]],[[i,-n,0],[i,n,0]])
    return {lines,flat:true}
   }
   case 'sequence':{
    if(a.length<2||a.length>8)throw RangeError('Use two to eight path objects')
    const stages=a.map(get)
    for(let i=0;i<stages.length;i++){
     const target=stages.find(o=>o.origin===a[i]&&o.source)
     if(target)stages[i]={...stages[i],lines:target.source}
    }
    const lines=stages[0].lines
    if(!lines||stages.some(o=>o.frames||!o.lines||o.lines.length!==lines.length||o.lines.some((l,i)=>l.length!==lines[i].length)))throw TypeError('Sequence requires corresponding paths and vertices')
    return {flat:stages.every(o=>o.flat),lines,frames:stages.map(o=>o.lines)}
   }
   case 'warp':return {...require('./model-warp.cjs')(get(a[0]),a.slice(1)),origin:a[0]}
   case 'transform':{
    count(2)
    const A=get(a[0]).matrix,o=get(a[1])
    if(o.graph||o.anchor||o.frames)throw TypeError('Transform the underlying geometry before attaching controls or keyframes')
    if(A.length===2&&!o.flat)throw TypeError('Use a 3D matrix for spatial objects')
    const apply=p=>lift(A.map(row=>row.reduce((s,v,i)=>s+v*p[i],0)))
    return {flat:A.length===2,lines:o.lines?.map(l=>l.map(apply)),faces:o.faces?.map(l=>l.map(apply)),dots:o.dots,points:o.points?.map(apply)}
   }
   case 'heat':case 'wave':{
    if(a.length!==6)count(5)
    const {points,stability}=require('./pde.cjs').evolve(op,a[0],...a.slice(1).map(number))
    return {...surface(points),stability}
   }
   case 'extrudeProfile':return require('./extrude-profile.cjs')(number(a[0]),a.slice(1).map(get))
   case 'roundedBox':count(4);return require('./model-distance.cjs').roundedBox(...nums())
   case 'placeField':count(5);return require('./model-distance.cjs').place(get(a[0]),...a.slice(1).map(number))
   case 'heightScale':{
    count(2)
    const surface=get(a[0]),factor=number(a[1])
    if(!surface.faces||factor<=0)throw TypeError('Expected a mesh and a positive vertical scale')
    return {faces:surface.faces.map(f=>f.map(([x,y,z])=>[x,y,z*factor])),verticalScale:factor}
   }
   case 'basin':return require('./model-basin.cjs')(a,{bounds,resolution,number})
   case 'solid':count(1);return {field:expr(a[0],['x','y','z']),cost:1}
   case 'reflect':count(2);return require('./model-solids.cjs').reflect(get(a[0]),get(a[1]))
   case 'project':count(2);return require('./model-solids.cjs').projection(get(a[0]),get(a[1]))
   case 'line':return require('./model-solids.cjs').line(a,get,number)
   case 'cylinder':return require('./model-solids.cjs').cylinder(nums(),resolution)
   case 'globe':return require('./model-solids.cjs').globe(nums(),resolution)
   case 'plane':return require('./model-solids.cjs').fromPoints(a,get,number)
   case 'sphere':{
    if(![1,4].includes(a.length))throw TypeError('Use sphere(radius[,x,y,z])')
    const [r,x=0,y=0,z=0]=nums()
    if(r<=0)throw RangeError('Expected positive radius')
    return {field:(u,v,w)=>(u-x)**2+(v-y)**2+(w-z)**2-r*r,cost:1}
   }
   case 'union':case 'difference':case 'overlap':case 'intersect':{
    count(2)
    const [A,B]=a.map(get),cost=A.cost+B.cost
    if(op==='intersect'&&!sampled){
     const cut=require('./model-solids.cjs').intersection(A,B,resolution)
     if(cut)return cut
    }
    if(op==='intersect'&&((A.ball&&B.cylinder)||(B.ball&&A.cylinder)))return require('./model-solids.cjs').wall(A.ball||B.ball,A.cylinder||B.cylinder,resolution)
    if(op==='intersect'&&((A.ball&&B.plane)||(B.ball&&A.plane)))
     return require('./model-solids.cjs').section(A.ball||B.ball,A.plane||B.plane,resolution)
    if(op==='intersect'&&A.f&&B.relation==='tangentPlane'&&B.base===a[0]){
     const p=get(B.anchor).points[0]
     return {...require('./model-local.cjs')(A,p,'contactCurve',require('./model-dependent.cjs')),anchor:B.anchor,relation:'contactCurve'}
    }
    if(!A.field||!B.field||cost>32)throw TypeError('Expected two fields within the 32-leaf budget')
    if(op==='intersect')return {lines:iso.intersect(A.field,B.field,bounds,resolution)}
    const combine=op==='union'?Math.min:Math.max
    return {cost,field:(x,y,z)=>combine(A.field(x,y,z),(op==='difference'?-1:1)*B.field(x,y,z))}
   }
   default:{
    if(op==='tangent'&&a.length===2&&['circle','point','empty'].includes(get(a[0]).type))
     return require('./model-solids.cjs').circleTangent(get(a[0]),get(a[1]),a[0])
    const context={number,get,resolution,bounds,mesh}
    if(calls.marks.has(op))return calls.draft(marks,op,a,context)
    if(op==='pickPoint'||op==='meanPoint'||op==='symbolTag')return marks(op,a,context)
    if(calls.points.has(op)||op==='tip'||op==='resultant'||op==='directionMarks')return annotations(op,a,context)
    for(let i=0;i<loaders.length;i++){
     const extension=extensions[i]??=loaders[i]()
     const result=extension(op,a,context)
     if(result)return result
    }
    throw TypeError('Unknown model operation '+op)
   }
  }
 }
 for(const [index,line] of source.split(/[;\n]/).entries()){
  if(!index||!line.trim())continue
  try{
   const match=/^([A-Z]\w*\s*=\s*)?([A-Za-z][A-Za-z0-9]*)\((.*)\)$/.exec(line.trim())
   if(!match)throw TypeError('Expected Name=operation(...) or show(Name)')
   const [,lhs,op,body]=match,a=args(body)
   if(!lhs){
    if(op==='show'){for(const name of a){get(name);if(!shown.includes(name))shown.push(name)}continue}
    if(op==='box'&&!objects.size&&a.length===7){
     const n=a.map(number);resolution=n.pop();bounds=n
     if(!Number.isInteger(resolution)||resolution<4||resolution>32||[0,2,4].some(i=>bounds[i]>=bounds[i+1]))throw RangeError('Use ordered bounds and resolution 4–32')
     continue
    }
    throw TypeError('Name the object before showing it')
   }
   const name=lhs.split('=')[0].trim()
   const mark=/^(dot|tag|integerTag|screenTag|block|disk|circle|segment|trimEnds|push)$/.test(op)
   if(objects.has(name)||objects.size>=96||(!mark&&++complexObjects>32))throw TypeError('Use unique names and at most 96 objects including at most 32 non-mark objects')
   if(memo?.consider)memo.consider(name,line.trim(),bounds,resolution)
   const stable=memo&&!memo.dynamic.has(name)
   building=name
   const o=stable&&memo.fixed.has(name)?memo.fixed.get(name):build(op,a)
   building=undefined
   if(stable)memo.fixed.set(name,o)
   weight+=(o.points?.length||0)+(o.faces?.length||0)*4+(o.lines||[]).reduce((s,l)=>s+l.length,0)
   if(weight>100000)throw RangeError('Model exceeds 100000 vertices')
   if(o.faces?.some(face=>face.some(p=>!p.every(Number.isFinite)))||o.points?.some(p=>!p.every(Number.isFinite)))throw RangeError('Undefined coordinate within domain')
   objects.set(name,o)
  }catch(e){throw Object.assign(TypeError('Model statement '+(index+1)+': '+e.message),{binding:/^(\w+)\s*=/.exec(line.trim())?.[1],selection:line.trim().startsWith('show(')})}
 }
 if(!shown.length)throw TypeError('Use show(Name) to select visible geometry')
 const layers=shown.map(name=>{
  const o=get(name)
  if(o.field)mesh(o)
  if(!o.lines&&!o.faces&&!o.dots)throw TypeError('Show geometry, or apply the matrix to geometry first')
  return {name,caption:o.caption,relation:['normal','contactCurve'].includes(o.relation)?o.relation:undefined,graph:o.graph,anchor:o.anchor,implicit:!!o.field||o.implicit,frames:o.frames,arrow:o.arrow,colors:o.colors,lines:o.lines||[],faces:o.faces||[],dots:o.dots?o.points:[],flat:!!o.flat}
 })
 const observations=Object.fromEntries([...objects].map(([k,{field,f,evaluate,...o}])=>[k,o]))
 return {spec:{kind:'model',layers,objects:observations},seconds:6}
}
module.exports={parse}
