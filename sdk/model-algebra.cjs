const {multiply,transpose,inverse,svd}=require('./matrix.cjs')
const O=[0,0,0]
const sum=a=>a.reduce((s,x)=>s+x,0)
const residual=(a,b)=>Math.hypot(...a.flat().map((x,i)=>x-b.flat()[i]))
function axes(A){
 const [[a,b],[c,d]]=A
 const mid=(a+d)/2,diff=(a-d)/2
 const discriminant=diff*diff+b*c
 if(!Number.isFinite(discriminant))throw RangeError('Rescale the matrix')
 const fullPlane=a===d&&b===0&&c===0
 const root=Math.sqrt(Math.abs(discriminant))
 const eigenvalues=discriminant<0?[[mid,root],[mid,-root]]:[[mid+root,0],[mid-root,0]]
 // In a repeated scalar eigenspace no direction is distinguished.
 const vectors=[]
 if(!fullPlane&&discriminant>=0)for(const lambda of new Set(eigenvalues.map(p=>p[0]))){
  const [x,y]=Math.hypot(b,lambda-a)>Math.hypot(c,lambda-d)?[b,lambda-a]:[lambda-d,c]
  const norm=Math.hypot(x,y)
  if(norm)vectors.push([x/norm,y/norm,0])
 }
 const [hi,lo]=eigenvalues.map(p=>p[0])
 const stability=hi<0?'sink':lo>0?'source':hi>0&&lo<0?'saddle':discriminant<0&&mid===0?'center':'nonhyperbolic'
 return {flat:true,stability,fullPlane,eigenvalues,vectors,lines:vectors.map(v=>[v.map(x=>-x),v]),dots:true,points:[O]}
}
function probability(p){
 if(p.length<2||p.length>64||p.some(x=>x<0||x>1)||Math.abs(sum(p)-1)>1e-10)
  throw RangeError('Use 2 to 64 probabilities with sum one')
 return {flat:true,mass:p,dots:true,points:p.map((v,i)=>[i/(p.length-1),v,0]),
  lines:p.map((v,i)=>[[i/(p.length-1),0,0],[i/(p.length-1),v,0]])}
}
module.exports=function algebra(op,a,{number,get}){
 if(op==='mass')return probability(a.map(number))
 if(op==='condition'||op==='markov'){
  const p=get(a[0]).mass
  if(!p)throw TypeError('Expected a probability mass')
  if(op==='condition'){
   const likelihood=a.slice(1).map(number)
   if(likelihood.length!==p.length||likelihood.some(v=>v<0||v>1))throw RangeError('Use one likelihood in [0,1] per outcome')
   const weights=p.map((v,i)=>v*likelihood[i]),evidence=sum(weights)
   if(!evidence)throw RangeError('Cannot condition on zero evidence')
   return {...probability(weights.map(v=>v/evidence)),evidence}
  }
  const M=get(a[1]).matrix,n=number(a[2])
  if(a.length!==3||!Number.isInteger(n)||n<0||n>1024)throw RangeError('Use an integer step count from 0 to 1024')
  if(M?.length!==p.length||M.some(r=>r.some(v=>v<0||v>1)||Math.abs(sum(r)-1)>1e-12))throw TypeError('Expected a matching row-stochastic matrix')
  const history=[p]
  for(let i=0;i<n;i++){
   const row=multiply([history.at(-1)],M)[0],total=sum(row)
   history.push(row.map(v=>v/total))
  }
  return {...probability(history.at(-1)),history}
 }
 if(!['eigensystem','resolve','decomposition'].includes(op))return
 const A=get(a[0]).matrix
 if(!A||a.length!==(op==='resolve'?2:1))throw TypeError('Expected matrix and matching arguments')
 const flat=A.length===2
 if(op==='eigensystem'){
  if(!flat)throw RangeError('Use a 2 by 2 matrix for planar stability')
  return axes(A)
 }
 if(op==='resolve'){
  const P=get(a[1]).points
  if(P?.length!==1||flat&&P[0][2]!==0)throw TypeError('Expected a vector endpoint in the basis dimension')
  const v=P[0].slice(0,A.length).map(x=>[x]),coords=multiply(inverse(A),v)
  const lines=transpose(A).map((col,i)=>[O,O.map((_,j)=>(col[j]||0)*coords[i][0])])
  return {flat,lines,arrow:true,coordinates:coords.flat(),residual:residual(multiply(A,coords),v)}
 }
 const {U,S,V}=svd(A)
 const reconstructed=multiply(multiply(U,S),transpose(V))
 const lines=transpose(U).map((col,i)=>[O,O.map((_,j)=>(col[j]||0)*S[i][i])])
 return {flat,U,S,V,rank:S.filter((r,i)=>r[i]>S[0][0]*1e-12).length,reconstructed,
  residual:residual(A,reconstructed),lines,arrow:true,dots:true,points:[O]}
}
