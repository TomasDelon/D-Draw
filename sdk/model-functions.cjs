const calculus=require('./calculus.cjs')
module.exports=function functions(op,a,{number,get}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const dots=points=>({points,dots:true,flat:true})
 if(['quantity','coordinate','total'].includes(op)){
  const units={mps:['speed',1],kmph:['speed',1/3.6],m:['length',1],cm:['length',.01],mm:['length',.001],km:['length',1000],s:['time',1],ms:['time',.001],min:['time',60],kg:['mass',1],g:['mass',.001],N:['force',1],kN:['force',1000],V:['voltage',1],mV:['voltage',.001],A:['current',1],mA:['current',.001],ohm:['resistance',1],kohm:['resistance',1000]}
  const unit=a.at(-1)
  if(op!=='total'&&!Object.hasOwn(units,unit))throw TypeError('Unknown unit '+unit)
  if(op==='quantity'){
   count(2)
   return {dimension:units[unit][0],si:number(a[0])*units[unit][1]}
  }
  if(op==='coordinate')count(3)
  if(a.length<2)throw TypeError('Expected two or more quantities')
  const quantities=(op==='total'?a:a.slice(0,2)).map(get)
  const dimension=op==='total'?quantities[0].dimension:units[unit][0]
  if(!dimension||quantities.some(q=>q.dimension!==dimension))throw TypeError('Incompatible dimensions')
  if(op==='coordinate')return dots([[...quantities.map(q=>q.si/units[unit][1]),0]])
  return {dimension,si:quantities.reduce((sum,q)=>sum+q.si,0)}
 }
 if(op==='dot'){
  if(![2,3].includes(a.length))throw TypeError('Expected dot(x,y) or dot(x,y,z)')
  const p=a.map(number)
  return {...dots([p.length===2?[...p,0]:p]),flat:p.length===2}
 }
 function plot(expression,start,end){
  const domain=[start,end],analysis=calculus(expression,domain,{samples:128})
  const lines=[]
  let line=[]
  for(let i=0;i<=128;i++){
   const x=start+(end-start)*i/128,y=analysis.evaluate(x)
   if(y===null||analysis.gaps.some(g=>g.x>=x-(end-start)/128&&g.x<=x)){
    if(line.length>1)lines.push(line)
    line=[]
    continue
   }
   line.push([x,y,0])
  }
  if(line.length>1)lines.push(line)
  return {flat:true,expression,domain,lines,gaps:analysis.gaps}
 }
 if(op==='plot'){count(3);return plot(a[0],number(a[1]),number(a[2]))}
 if(op==='enclose'){
  count(2)
  const [f,g]=a.map(id=>get(id))
  const valid=s=>s.flat&&s.expression&&!s.gaps.length&&s.lines.length===1
  if(!valid(f)||!valid(g)||f.domain.some((v,i)=>v!==g.domain[i]))throw TypeError('Use continuous plots sampled on the same interval')
  const top=f.lines[0],bottom=g.lines[0]
  if(top.length!==bottom.length||top.some((p,i)=>p[0]!==bottom[i][0]))throw TypeError('Use a common sample grid')
  // Reverse the second path. The default nonzero fill changes winding at each crossing.
  return {flat:true,faces:[[...top,...bottom.slice().reverse()]]}
 }
 if(op==='staircase'){
  count(3)
  const f=get(a[0]),n=number(a[1]),side=a[2]
  if(!f.expression||f.gaps.length||!Number.isInteger(n)||n<1||n>128||!['left','right'].includes(side))
   throw TypeError('Use staircase(plot,1 to 128,left or right) on a continuous interval')
  const [lo,hi]=f.domain,dx=(hi-lo)/n,curve=calculus(f.expression,f.domain,{samples:128})
  const faces=[],lines=[]
  let total=0
  for(let i=0;i<n;i++){
   const x=lo+i*dx,y=i+1===n?hi:lo+(i+1)*dx,h=curve.evaluate(side==='left'?x:y)
   if(!Number.isFinite(h))throw RangeError('Undefined step height')
   const rect=[[x,0,0],[x,h,0],[y,h,0],[y,0,0]]
   faces.push(rect)
   lines.push(rect)
   total+=h*(y-x)
  }
  if(!Number.isFinite(total))throw RangeError('Rescale step heights')
  return {flat:true,faces,lines,total}
 }
 function seriesPlot(coefficients,center,domain){
  const decimal=x=>{
   if(Math.abs(x)>=1e15||!Number.isFinite(x)||x!==0&&Math.abs(x)<1e-60)throw RangeError('Rescale Taylor coefficients')
   const [mantissa,exponent]=String(Math.abs(x)).split('e-')
   return exponent?(x<0?'-':'')+'0.'+'0'.repeat(+exponent-1)+mantissa.replace('.',''):String(x)
  }
  const shift='(x-('+decimal(center)+'))'
  const polynomial=coefficients.map((v,i)=>'('+decimal(v)+')'+(i?'*'+shift+(i>1?'^'+i:''):'')).join('+')
  return {...plot(polynomial,...domain),center,coefficients}
 }
 if(op==='taylor'){
  count(3)
  const F=get(a[0]),center=number(a[1]),degree=number(a[2])
  if(!F.domain||!F.expression||center<F.domain[0]||center>F.domain[1])throw RangeError('Choose a center in the plot domain')
  if(!Number.isInteger(degree)||degree<0||degree>6)throw RangeError('Use degree 0 to 6')
  const {differentiate,dual}=require('./algebra.cjs')
  let source=F.expression,factorial=1
  const coefficients=[]
  for(let i=0;i<=degree;i++){
   const value=i===degree?calculus(source,F.domain,{samples:128}).evaluate(center):dual(source,{x:center}).value
   if(value===null)throw RangeError('Undefined value at Taylor center')
   coefficients.push(value/factorial)
   if(i<degree)source=differentiate(source)
   factorial*=i+1
  }
  return seriesPlot(coefficients,center,F.domain)
 }
 if(!['at','tangent','perpendicular','roots','extrema','derivative','integral','simplify','exactRoots'].includes(op))return
 count(['roots','extrema','derivative','simplify','exactRoots'].includes(op)?1:2)
 const F=get(a[0])
 if(op==='at'&&F.pieceValue){
  const x=number(a[1]),y=F.pieceValue(x)
  if(y===null)throw RangeError('Point undefined on these branches')
  return {...dots([[x,y,0]]),parent:a[0]}
 }
 if(!F.domain||!F.expression)throw TypeError('Expected a plot')
 const [lo,hi]=F.domain,f=calculus(F.expression,F.domain,{samples:128})
 if(op==='at'){
  const x=number(a[1]),y=f.evaluate(x)
  if(y===null)throw RangeError('Point undefined')
  return {...dots([[x,y,0]]),parent:a[0]}
 }
 if(op==='simplify')return plot(require('./polynomial.cjs').simplify(F.expression),lo,hi)
 if(op==='exactRoots'){const roots=require('./polynomial.cjs').roots(F.expression).filter(r=>r.value>=lo&&r.value<=hi);return {...dots(roots.map(r=>[r.value,0,0])),exact:roots.map(r=>r.exact)}}
 if(op==='roots')return dots(f.roots().values.map(x=>[x,0,0]))
 if(op==='extrema')return dots(f.extrema().map(({x,y})=>[x,y,0]))
 if(op==='derivative'&&F.coefficients){
  const derived=F.coefficients.slice(1).map((c,i)=>c*(i+1))
  return seriesPlot(derived.length?derived:[0],F.center,F.domain)
 }
 if(op==='derivative')return plot(require('./algebra.cjs').differentiate(F.expression),lo,hi)
 if(op==='integral'){
  const origin=number(a[1])
  const lines=F.lines.map(line=>line.map(([x])=>{
   const {value}=f.integral(origin,x)
   if(value===null)throw RangeError('Undefined integral across gap')
   return [x,value,0]
  }))
  return {lines,flat:true}
 }
 const P=get(a[1])
 if(P.parent!==a[0])throw TypeError('Expected a point on the named plot')
 const [x,y]=P.points[0]
 let slope
 try{slope=require('./algebra.cjs').dual(F.expression,{x}).derivative}
 catch{slope=calculus(F.expression,F.domain,{samples:4096}).derivative(x).value}
 if(!Number.isFinite(slope))throw RangeError('Undefined derivative')
 const d=(hi-lo)/4/Math.hypot(1,slope)
 const [u,v]=op==='tangent'?[d,d*slope]:[-d*slope,d]
 return {lines:[[[x-u,y-v,0],[x+u,y+v,0]]],flat:true,slope:op==='tangent'?slope:slope===0?null:-1/slope}
}
