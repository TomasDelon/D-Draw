const calculus=require('./calculus.cjs')
const {hull}=require('./planar-geometry.cjs')
const point=([x,y])=>[x,y,0]

function roots(f,method,args){
 if(!f.expression||!f.domain)throw TypeError('Expected a plot')
 const fn=calculus(f.expression,f.domain)
 const [min,max]=f.domain,bracket=method==='bisect'
 let [lo,hi]=args,x=lo,left
 const points=[],lines=[],residuals=[]
 const finish=stop=>({flat:true,points,dots:true,lines,residuals,stop})
 const gap=(a,b)=>fn.gaps.some(g=>g.x>=Math.min(a,b)&&g.x<=Math.max(a,b))
 if(lo<min||lo>max||bracket&&(hi>max||hi<=lo))throw RangeError('Choose an initial point or increasing bracket in the plot domain')
 if(bracket){
  if(gap(lo,hi))return finish('gap')
  left=fn.evaluate(lo)
  const right=fn.evaluate(hi)
  if(left===null||right===null)return finish('gap')
  if(left===0||right===0)x=left===0?lo:hi
  else if(Math.sign(left)===Math.sign(right))return finish('no bracket')
  else x=lo+(hi-lo)/2
 }
 for(let i=0;i<args.at(-1);i++){
  const y=fn.evaluate(x)
  if(y===null)return finish('gap')
  points.push([x,0,0])
  residuals.push(Math.abs(y))
  lines.push([[x,0,0],[x,y,0]])
  if(Math.abs(y)<1e-10)return finish('converged')
  if(bracket){
   if(Math.sign(y)===Math.sign(left)){lo=x;left=y}
   else hi=x
   x=lo+(hi-lo)/2
  }else{
   let slope
   try{slope=require('./algebra.cjs').dual(f.expression,{x}).derivative}
   catch{slope=fn.derivative(x).value}
   if(slope===null)return finish('uncertain derivative')
   if(Math.abs(slope)<1e-12)return finish('zero derivative')
   const next=x-y/slope
   if(!Number.isFinite(next)||next<min||next>max)return finish('domain exit')
   if(gap(x,next))return finish('gap')
   lines.at(-1).push([next,0,0])
   if(points.some(([prior])=>Math.abs(prior-next)<1e-10))return finish('cycle')
   x=next
  }
 }
 return finish('limit')
}

function interpolate(sites,method){
 if(!['spline','polynomial'].includes(method))throw TypeError('Use spline or polynomial')
 const p=sites.slice().sort((a,b)=>a[0]-b[0]),n=p.length
 if(n<2||n>32)throw RangeError('Use 2 to 32 interpolation sites')
 const h=p.slice(1).map(([x],i)=>x-p[i][0])
 if(h.some(d=>!d))throw RangeError('Interpolation needs distinct x coordinates')
 const c=p.map(q=>q[1]),m=Array(n).fill(0)
 if(method==='spline'){
  // Natural end conditions and tridiagonal elimination for the second derivatives.
  const upper=Array(n).fill(0)
  for(let i=1;i<n-1;i++){
   const a=h[i-1],b=h[i],pivot=2*(a+b)-a*upper[i-1]
   upper[i]=b/pivot
   m[i]=(6*((c[i+1]-c[i])/b-(c[i]-c[i-1])/a)-a*m[i-1])/pivot
  }
  for(let i=n-2;i>0;i--)m[i]-=upper[i]*m[i+1]
 }else{
  for(let k=1;k<n;k++)for(let i=n-1;i>=k;i--)c[i]=(c[i]-c[i-1])/(p[i][0]-p[i-k][0])
 }
 function value(x,i){
  if(method==='polynomial'){
   let y=c[n-1]
   for(let j=n-2;j>=0;j--)y=c[j]+(x-p[j][0])*y
   return y
  }
  const b=(x-p[i][0])/h[i],a=1-b
  return a*c[i]+b*c[i+1]+((a**3-a)*m[i]+(b**3-b)*m[i+1])*h[i]**2/6
 }
 const line=[]
 for(let i=0;i<n-1;i++)for(let j=0;j<32;j++){
  const x=p[i][0]+j/32*h[i]
  line.push([x,value(x,i),0])
 }
 const end=p.at(-1)[0]
 line.push([end,value(end,n-2),0])
 if(line.some(p=>!p.every(Number.isFinite)))throw RangeError('Rescale interpolation sites')
 return {flat:true,lines:[line],residuals:p.map(([x,y],i)=>value(x,Math.min(i,n-2))-y)}
}

function jacobi(M,[u,v,x,y,n]){
 if(M?.length!==2)throw TypeError('Use a 2 by 2 matrix')
 const [[a,b],[c,d]]=M
 if(!a||!d)throw RangeError('Jacobi needs nonzero diagonal entries')
 const points=[],residuals=[]
 let stop='limit'
 for(let i=0;i<=n;i++){
  const r=Math.hypot(a*x+b*y-u,c*x+d*y-v)
  if(!Number.isFinite(r)||r>1e6*residuals[0]){stop='diverged';break}
  residuals.push(r)
  points.push([x,y,0])
  if(r<1e-10){stop='converged';break}
  ;[x,y]=[(u-b*y)/a,(v-c*x)/d]
 }
 return {flat:true,points,dots:true,lines:points.length>1?[points]:[],residuals,stop}
}

module.exports=function methods(op,a,{number,get}){
 const arity={newton:3,bisect:4,interpolate:2,maximize:3,jacobi:6}
 if(!Object.hasOwn(arity,op))return
 if(a.length!==arity[op])throw TypeError(op+' expects '+arity[op]+' arguments')
 const s=get(a[0])
 if(op==='interpolate'||op==='maximize'){
  if(!s.flat||!s.points?.length)throw TypeError('Use planar sites')
  if(op==='interpolate')return interpolate(s.points,a[1])
  const [u,v]=a.slice(1).map(number)
  if(!u&&!v)throw RangeError('Use a nonzero objective')
  const feasible=hull(s.points.map(p=>p.slice(0,2)))
  const scores=feasible.map(([x,y])=>u*x+v*y),value=Math.max(...scores)
  if(!scores.every(Number.isFinite))throw RangeError('Rescale the objective')
  // Allow roundoff in both products, including cardinal directions from sin/cos.
  const scale=feasible.reduce((m,[x,y])=>Math.max(m,Math.abs(u*x),Math.abs(v*y)),0)
  const points=feasible.filter((p,i)=>value-scores[i]<=8*Number.EPSILON*scale).map(point)
  return {flat:true,value,points,dots:true,lines:points.length>1?[points]:[]}
 }
 const args=a.slice(1).map(number),steps=args.at(-1)
 if(!Number.isInteger(steps)||steps<1||steps>128)throw RangeError('Use 1 to 128 iterations')
 return op==='jacobi'?jacobi(s.matrix,args):roots(s,op,args)
}
