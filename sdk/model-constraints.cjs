// Closest point in an intersection of lines, disks, circles and half-planes.
module.exports=function(op,a,{number,get}){
 if(op!=='solvePoint')return undefined
 if(a.length<2||a.length>33)throw RangeError('solvePoint expects a seed and 1–32 constraints')
 const point=name=>{
  const o=get(name),p=o?.points?.[0]
  if(!Array.isArray(p)||p.length!==3||o.points.length!==1||!p.every(Number.isFinite)||p[2]!==0||Math.abs(p[0])>1e6||Math.abs(p[1])>1e6)throw TypeError('Expected a named finite XY point within 1e6: '+name)
  return p.slice(0,2)
 }
 const seed=point(a[0]),constraints=[]
 const local=name=>{const p=point(name);return [p[0]-seed[0],p[1]-seed[1]]}
 const split=s=>{let depth=0,start=0,out=[];for(let i=0;i<s.length;i++){if(s[i]==='(')depth++;if(s[i]===')'&&--depth<0)throw TypeError('Invalid constraint');if(s[i]===','&&depth===0){out.push(s.slice(start,i).trim());start=i+1}}if(depth)throw TypeError('Invalid constraint');out.push(s.slice(start).trim());return out}
 for(const text of a.slice(1)){
  const m=/^\s*([A-Za-z]+)\s*\(([\s\S]*)\)\s*$/.exec(text)
  if(!m)throw TypeError('Invalid constraint: '+text)
  const kind=m[1],args=split(m[2]),arity={distance:2,inside:2,on:2,left:2,right:2,perpendicular:3}[kind]
  if(!arity||args.length!==arity||args.some(x=>!x))throw TypeError('Invalid constraint: '+text)
  if(kind==='distance'||kind==='inside'){
   const c=local(args[0]),r=number(args[1]);if(!Number.isFinite(r)||r<0||r>1e6)throw RangeError('Radius must be finite and between 0 and 1e6')
   constraints.push({type:'circle',c,r,eq:kind==='distance'});continue
  }
  const A=local(args[0]),B=local(args[1]),dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)
  if(len<1e-12)throw RangeError('Line endpoints must be distinct')
  const n=kind==='perpendicular'?[dx/len,dy/len]:[-dy/len,dx/len],p=kind==='perpendicular'?local(args[2]):A
  constraints.push({type:'line',n,d:n[0]*p[0]+n[1]*p[1],side:kind==='left'?1:kind==='right'?-1:0})
 }
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1], candidates=[[0,0]],tol=1e-8
 for(const c of constraints){
  if(c.type==='line')candidates.push([c.n[0]*c.d,c.n[1]*c.d])
  else {const h=Math.hypot(...c.c);if(h)candidates.push([c.c[0]*(1-c.r/h),c.c[1]*(1-c.r/h)]);else candidates.push([-c.r,0])}
 }
 for(let i=0;i<constraints.length;i++)for(let j=0;j<i;j++){
  let u=constraints[i],v=constraints[j]
  if(u.type==='circle'&&v.type==='line')[u,v]=[v,u]
  if(u.type==='line'&&v.type==='line'){
   const det=u.n[0]*v.n[1]-u.n[1]*v.n[0];if(Math.abs(det)>1e-14)candidates.push([(u.d*v.n[1]-u.n[1]*v.d)/det,(u.n[0]*v.d-u.d*v.n[0])/det])
  }else if(u.type==='line'){
   const h=u.d-dot(u.n,v.c),q=v.r*v.r-h*h
   if(q>=-tol*Math.max(1,v.r*v.r)){const t=Math.sqrt(Math.max(0,q)),x=v.c[0]+h*u.n[0],y=v.c[1]+h*u.n[1];candidates.push([x-t*u.n[1],y+t*u.n[0]],[x+t*u.n[1],y-t*u.n[0]])}
  }else{
   const dx=v.c[0]-u.c[0],dy=v.c[1]-u.c[1],d=Math.hypot(dx,dy)
   if(d>1e-14){const h=(u.r*u.r-v.r*v.r+d*d)/(2*d),q=u.r*u.r-h*h;if(q>=-tol*Math.max(1,u.r*u.r)){const x=u.c[0]+h*dx/d,y=u.c[1]+h*dy/d,t=Math.sqrt(Math.max(0,q));candidates.push([x-t*dy/d,y+t*dx/d],[x+t*dy/d,y-t*dx/d])}}
  }
 }
 const feasible=p=>p.every(Number.isFinite)&&constraints.every(c=>{if(c.type==='line'){const v=dot(c.n,p)-c.d,e=tol*Math.max(1,Math.abs(c.d),Math.hypot(...p));return c.side?c.side*v>=-e:Math.abs(v)<=e}const d=Math.hypot(p[0]-c.c[0],p[1]-c.c[1]),e=tol*Math.max(1,c.r,d);return c.eq?Math.abs(d-c.r)<=e:d<=c.r+e})
 const valid=candidates.filter(feasible)
 if(!valid.length)throw RangeError('solvePoint constraints are infeasible')
 valid.sort((p,q)=>{const d=dot(p,p)-dot(q,q),e=1e-12*Math.max(1,dot(p,p),dot(q,q));return Math.abs(d)>e?d:p[0]-q[0]||p[1]-q[1]})
 const p=valid[0];return {points:[[p[0]+seed[0],p[1]+seed[1],0]],dots:true,flat:true}
}
