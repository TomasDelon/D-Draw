'use strict'

// Six tetrahedra sharing the cube's 0--7 diagonal give matching face splits.
const tetrahedra = [[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]]
const edges = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]
const lerp = (a,b,t) => a.map((v,i) => v + t*(b[i]-v))
const distance2 = (a,b) => a.reduce((s,v,i) => s+(v-b[i])**2,0)

function prepare(f,bounds,n) {
  if (typeof f !== 'function') throw new TypeError('field must be a function')
  if (!Array.isArray(bounds) || bounds.length !== 6 || !bounds.every(Number.isFinite) ||
      bounds[0]>=bounds[1] || bounds[2]>=bounds[3] || bounds[4]>=bounds[5]) throw new RangeError('bounds must contain three increasing finite intervals')
  if (!Number.isInteger(n) || n < 1 || n > 128) throw new RangeError('n must be an integer from 1 to 128')
  const step = [0,1,2].map(i => (bounds[2*i+1]-bounds[2*i])/n)
  const values = new Float64Array((n+1)**3)
  const index = (i,j,k) => (i*(n+1)+j)*(n+1)+k
  const point = (i,j,k) => [bounds[0]+i*step[0],bounds[2]+j*step[1],bounds[4]+k*step[2]]
  for(let i=0;i<=n;i++) for(let j=0;j<=n;j++) for(let k=0;k<=n;k++) {
    const v=f(...point(i,j,k))
    if (!Number.isFinite(v)) throw new RangeError('field must return finite numbers')
    values[index(i,j,k)]=v
  }
  return {step,index,point,values}
}
function root(f,a,b,fa,fb) {
  if (fa === 0) return a
  if (fb === 0) return b
  // Bisection remains stable for nonlinear fields and CSG min/max fields.
  for(let i=0;i<16;i++) {
    const p=lerp(a,b,.5), v=f(...p)
    if (!Number.isFinite(v)) throw new RangeError('field must return finite numbers')
    if (v === 0) return p
    if ((v < 0) === (fa < 0)) { a=p; fa=v } else { b=p; fb=v }
  }
  return lerp(a,b,Math.abs(fa)/(Math.abs(fa)+Math.abs(fb)))
}
function polygons(f,bounds,n,visit) {
  const {step,index,point,values}=prepare(f,bounds,n)
  const eps2=(Math.min(...step)*1e-8)**2
  for(let i=0;i<n;i++) for(let j=0;j<n;j++) for(let k=0;k<n;k++) {
    const p=[],v=[]
    for(let c=0;c<8;c++) { const x=i+(c&1),y=j+((c>>1)&1),z=k+((c>>2)&1); p.push(point(x,y,z)); v.push(values[index(x,y,z)]) }
    if (Math.min(...v)>0 || Math.max(...v)<0 || v.every(x=>x===0)) continue
    for(const tet of tetrahedra) {
      const vertices=[]
      for(const [a,b] of edges) {
        const ia=tet[a],ib=tet[b],va=v[ia],vb=v[ib]
        if ((va<0 && vb>0)||(va>0 && vb<0)||((va===0)!==(vb===0))) {
          const q=root(f,p[ia],p[ib],va,vb)
          if (!vertices.some(r=>distance2(q,r)<eps2)) vertices.push(q)
        }
      }
      if (vertices.length < 3) continue
      // Sort around the polygon centroid; edge enumeration is not cyclic.
      const center=[0,1,2].map(d=>vertices.reduce((s,q)=>s+q[d],0)/vertices.length)
      const u=vertices[0].map((x,d)=>x-center[d]); let normal
      for(let a=1;a<vertices.length-1;a++) {
        const w=vertices[a].map((x,d)=>x-center[d])
        normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
        if (Math.hypot(...normal)>eps2) break
      }
      if (!normal || Math.hypot(...normal)<=eps2) continue
      const axis=[normal[1]*u[2]-normal[2]*u[1],normal[2]*u[0]-normal[0]*u[2],normal[0]*u[1]-normal[1]*u[0]]
      const dot=(a,b)=>a.reduce((s,x,d)=>s+x*b[d],0)
      vertices.sort((a,b)=>Math.atan2(dot(a.map((x,d)=>x-center[d]),axis),dot(a.map((x,d)=>x-center[d]),u))-Math.atan2(dot(b.map((x,d)=>x-center[d]),axis),dot(b.map((x,d)=>x-center[d]),u)))
      visit(vertices,step,eps2)
    }
  }
}
function mesh(f,bounds,n) {
  const triangles=[]
  polygons(f,bounds,n,(p)=>{ for(let i=1;i<p.length-1;i++) triangles.push([p[0],p[i],p[i+1]]) })
  return triangles
}
function intersect(f,g,bounds,n) {
  if (typeof g !== 'function') throw new TypeError('field must be a function')
  const segments=[]
  polygons(f,bounds,n,(p,step,eps2)=>{
    const values=p.map(q=>g(...q))
    if (!values.every(Number.isFinite)) throw new RangeError('field must return finite numbers')
    const hits=[]
    for(let i=0;i<p.length;i++) {
      const j=(i+1)%p.length, a=values[i],b=values[j]
      if ((a<0&&b>0)||(a>0&&b<0)||((a===0)!==(b===0))) {
        let q=root(g,p[i],p[j],a,b)
        // Project to both surfaces with the minimum-norm Newton correction.
        const h=Math.min(...step)*1e-4
        for(let it=0;it<5;it++) {
          const fv=f(...q),gv=g(...q), grad=fn=>q.map((_,d)=>{const a=q.slice(),b=q.slice();a[d]+=h;b[d]-=h;return (fn(...a)-fn(...b))/(2*h)})
          const u=grad(f),v=grad(g), aa=u.reduce((s,x)=>s+x*x,0),bb=v.reduce((s,x)=>s+x*x,0),ab=u.reduce((s,x,d)=>s+x*v[d],0),det=aa*bb-ab*ab
          if (!Number.isFinite(det)||det<1e-24) break
          const x=(fv*bb-gv*ab)/det,y=(gv*aa-fv*ab)/det
          const next=q.map((z,d)=>z-x*u[d]-y*v[d])
          if (!next.every((z,d)=>Number.isFinite(z)&&z>=bounds[2*d]-h&&z<=bounds[2*d+1]+h) || distance2(next,q)>Math.max(...step)**2) break
          q=next
        }
        if (!hits.some(r=>distance2(q,r)<eps2)) hits.push(q)
      }
    }
    if (hits.length===2 && distance2(hits[0],hits[1])>eps2) segments.push(hits)
  })
  return segments
}
module.exports={mesh,intersect}
