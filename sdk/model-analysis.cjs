const {expr}=require('./lab-api.cjs')('light')
const calculus=require('./calculus.cjs')
module.exports=function analysis(op,a,{number,get}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const val=s=>{const x=number(s);if(!Number.isFinite(x))throw RangeError('Expected finite number');return x}
 const integer=(s,min,max)=>{const n=val(s);if(!Number.isInteger(n)||n<min||n>max)throw RangeError('Expected integer from '+min+' to '+max);return n}
 const interval=(l,h)=>{l=val(l);h=val(h);if(!(h>l))throw RangeError('Expected increasing interval');return [l,h]}
 if(op==='intervals'){
  if(a.length<5||a.length>19||a.length%2!==1)throw TypeError('Expected endpoints, depth and 1 to 8 retained subintervals')
  const [lo,hi]=interval(a[0],a[1]),depth=integer(a[2],0,16),parts=[]
  for(let i=3;i<a.length;i+=2){
   const [u,v]=interval(a[i],a[i+1])
   if(u<(parts.at(-1)?.[1]??0)||v>1)throw RangeError('Use ordered disjoint interiors in [0,1]')
   parts.push([u,v])
  }
  let row=[[lo,hi]]
  const lines=[]
  for(let k=0;k<=depth;k++){
   const y=-k*(hi-lo)/10
   if(!Number.isFinite(y))throw RangeError('Rescale interval')
   for(const [x,z] of row)lines.push([[x,y,0],[z,y,0]])
   if(k===depth)break
   if(lines.length+row.length*parts.length>4096)throw RangeError('Refinement exceeds 4096 total intervals')
   row=row.flatMap(([x,z])=>parts.map(([u,v])=>{
    const left=x+u*(z-x),right=v===1?z:x+v*(z-x)
    if(!(right>left))throw RangeError('Subinterval lost to rounding. Reduce depth')
    return [left,right]
   }))
  }
  return {flat:true,lines,depth,measure:row.reduce((s,[x,z])=>s+(z-x),0)}
 }
 if(op==='intervalMeasure'){
  count(1)
  const {depth,measure}=get(a[0])
  if(!Number.isInteger(depth)||!Number.isFinite(measure))throw TypeError('Expected an interval refinement')
  return {flat:true,dots:true,points:[[depth,measure,0]]}
 }
 if(op==='errorTrace'){
  count(3)
  const solution=get(a[0]),axis=['x','y','z'].indexOf(a[1]),reference=expr(a[2],['t'])
  if(!solution.times||axis<0)throw TypeError('Use errorTrace(solution,x or y or z,reference)')
  const line=solution.times.map((t,i)=>[t,solution.points[i][axis]-reference(t),0])
  const maxAbs=Math.max(...line.map(p=>Math.abs(p[1])))
  if(!Number.isFinite(maxAbs))throw RangeError('Undefined reference value')
  return {flat:true,lines:[line],maxAbs}
 }
 if(op==='boundary'){
  count(6)
  const [lo,hi]=interval(a[1],a[2]),left=val(a[3]),right=val(a[4]),n=integer(a[5],2,2048)
  const f=expr(a[0],['x']),h=(hi-lo)/n
  // Solve the second difference with zero initial slope, then add a
  // homogeneous linear solution to satisfy the right endpoint.
  const v=[0,0]
  for(let i=1;i<n;i++)v.push(2*v[i]-v[i-1]+h*h*f(lo+i*h))
  const line=v.map((z,i)=>[i===n?hi:lo+i*h,i===n?right:left+z+(right-left-v[n])*i/n,0])
  if(!Number.isFinite(v[n])||line.some(p=>!Number.isFinite(p[1])))throw RangeError('Undefined boundary forcing')
  return {flat:true,lines:[line],step:h}
 }
 if(op==='area'){
  if(a.length!==3&&a.length!==4)throw TypeError('Use area(plot,start,end[,side])')
  return require('./model-branches.cjs').area(get(a[0]),val(a[1]),val(a[2]),a[3]||'both')
 }
 if(op==='limitBand'){
  count(3)
  return require('./model-branches.cjs').limitBand(get(a[0]),val(a[1]),val(a[2]))
 }
 if(op==='radical'){
  const [lo,hi,c,...roots]=a.map(val)
  return require('./model-branches.cjs').radical(lo,hi,c,roots)
 }
 if(op==='pieces'){
  if(!a.length||a.length%4||a.length>64)throw TypeError('Use up to 16 expression, start, end, closure groups')
  const points=[],endpoints=[],triples=[],branches=[]
  let last=-Infinity
  for(let i=0;i<a.length;i+=4){
   const [lo,hi]=interval(a[i+1],a[i+2]),closure=a[i+3]
   if(!/^[co]{2}$/.test(closure))throw TypeError('Use cc, co, oc or oo for closed and open ends')
   if(lo<last||lo===last&&endpoints.at(-1)&&closure[0]==='c')throw RangeError('Branches overlap. Order intervals and open one shared end')
   const f=expr(a[i],['x'])
   branches.push({lo,hi,closure,f})
   for(const [j,x] of [lo,hi].entries()){
    const y=f(x)
    if(!Number.isFinite(y))throw RangeError('Declare finite endpoint values')
    points.push([x,y,0])
    endpoints.push(closure[j]==='c')
   }
   triples.push(...a.slice(i,i+3))
   last=hi
  }
  // Evaluate the expression on its authored interval, never interpolate the polyline.
  function pieceValue(x){
   for(const {lo,hi,closure,f} of branches){
    if(x<lo||x>hi||x===lo&&closure[0]==='o'||x===hi&&closure[1]==='o')continue
    const y=f(x)
    return Number.isFinite(y)?y:null
   }
   return null
  }
  return {...analysis('piecewise',triples,{number,get}),points,endpoints,dots:true,pieceValue}
 }
 if(op==='piecewise'){
  if(!a.length||a.length%3)throw TypeError('Expected expression, start, end triples')
  const lines=[],gaps=[]
  for(let i=0;i<a.length;i+=3){const [lo,hi]=interval(a[i+1],a[i+2]),f=calculus(a[i],[lo,hi],{samples:128});let line=[]
   for(let j=0;j<=128;j++){const x=lo+(hi-lo)*j/128,y=f.evaluate(x);if(y===null||f.gaps.some(g=>g.x>=x-(hi-lo)/128&&g.x<=x)){if(line.length>1)lines.push(line);line=[];continue}line.push([x,y,0])}if(line.length>1)lines.push(line);gaps.push(...f.gaps)
  }return {lines,gaps,flat:true}
 }
 if(op==='errors'){
  count(2)
  const family=get(a[0]),target=expr(a[1],['x'])
  if(!family.series||family.gaps.length)throw TypeError('Expected finite family or partial sums')
  const rms=[],points=[]
  for(const [i,line] of family.lines.entries()){
   let worst=0,total=0
   for(const [x,y] of line){
    const error=Math.abs(target(x)-y)
    total+=error*error
    if(!Number.isFinite(total))throw RangeError('Expected finite errors')
    worst=Math.max(worst,error)
   }
   rms.push(Math.sqrt(total/line.length))
   points.push([family.series.first+i,worst,0])
  }
  return {flat:true,points,dots:true,rms,lines:[points]}
 }
 if(op==='family'||op==='partials'){
  count(6);const f=expr(a[0],['x','n']),first=integer(a[1],0,256),last=integer(a[2],0,256),[lo,hi]=interval(a[3],a[4]),samples=integer(a[5],1,512);if(last<first||last-first>64)throw RangeError('Expected at most 65 increasing indices')
  const lines=[],gaps=[],sums=new Float64Array(samples+1)
  for(let n=first;n<=last;n++){let line=[];for(let i=0;i<=samples;i++){const x=lo+(hi-lo)*i/samples;let y=0;if(op==='family')y=f(x,n);else y=(sums[i]+=f(x,n))
   if(!Number.isFinite(y)){if(line.length>1)lines.push(line);line=[];gaps.push({x,n});continue}line.push([x,y,0])}if(line.length>1)lines.push(line)}return {lines,gaps,flat:true,series:{first,last}}
 }
 if(op==='epsilon'){
  count(4);const x=val(a[0]),y=val(a[1]),e=val(a[2]),d=val(a[3]);if(!(e>0&&d>0))throw RangeError('Expected positive epsilon and delta')
  return {lines:[[[x-d,y-e,0],[x+d,y-e,0]],[[x-d,y+e,0],[x+d,y+e,0]],[[x-d,y-e,0],[x-d,y+e,0]],[[x+d,y-e,0],[x+d,y+e,0]]],flat:true}
 }
 if(op==='walkdist'){
  count(2);const n=integer(a[0],0,1024),p=val(a[1]);if(p<0||p>1)throw RangeError('Expected probability in [0,1]');let probs=[1]
  for(let i=0;i<n;i++){const next=Array(i+2).fill(0);for(let j=0;j<=i;j++){next[j]+=probs[j]*(1-p);next[j+1]+=probs[j]*p}probs=next}
  return {lines:probs.map((v,k)=>[[2*k-n,0,0],[2*k-n,v,0]]),flat:true}
 }
 if(op==='bifurcation'){
  count(7);const f=expr(a[0],['x','r']),[lo,hi]=interval(a[1],a[2]),initial=val(a[3]),burn=integer(a[4],0,4096),keep=integer(a[5],1,256),samples=integer(a[6],1,512);if((burn+keep)*(samples+1)>1000000)throw RangeError('Sampling budget exceeded');const points=[],gaps=[]
  for(let i=0;i<=samples;i++){const r=lo+(hi-lo)*i/samples;let x=initial;for(let j=0;j<burn+keep;j++){x=f(x,r);if(!Number.isFinite(x)||Math.abs(x)>1e100){gaps.push({r,iteration:j+1});break}if(j>=burn)points.push([r,x,0])}}
  return {points,dots:true,gaps,flat:true}
 }

}
