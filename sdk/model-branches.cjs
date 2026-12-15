// For |t-x| <= d, bound |F'(t)| by the absolute-coefficient
// polynomial at |x|+d. This quantity is monotone in d.
function limitBand(plot,x,epsilon){
 if(!plot.domain||!plot.expression||epsilon<=0)throw RangeError('Use a polynomial plot and positive epsilon')
 let c
 try{c=require('./polynomial.cjs').parse(plot.expression).map(([n,d])=>Number(n)/Number(d))}
 catch{throw TypeError('Expected a polynomial plot')}
 if(c.some(k=>!Number.isFinite(k)))throw RangeError('Rescale polynomial coefficients')
 const [lo,hi]=plot.domain
 let a=0,b=Math.min(x-lo,hi-x)
 if(!(b>0))throw RangeError('Choose an interior point')
 function bound(d){
  let out=0
  for(let i=c.length-1;i>0;i--)out=out*(Math.abs(x)+d)+i*Math.abs(c[i])
  return out
 }
 for(let i=0;i<56;i++){
  const m=(a+b)/2
  if(m*bound(m)<epsilon*(1-1e-12))a=m
  else b=m
 }
 const y=c.reduceRight((s,k)=>s*x+k,0)
 if(!Number.isFinite(y)||x+a===x||x-a===x||y+epsilon===y||y-epsilon===y)throw RangeError('Rescale the limit neighborhood')
 const rect=require('./model-analysis.cjs')('epsilon',[x,y,epsilon,a],{number:Number})
 return {...rect,points:[[x,y,0]],dots:true,epsilon,delta:a,bound:bound(a),value:y}
}

// y² = c ∏(x-r). Partition at the authored roots, including repeated
// roots that sampling alone could skip. Never connect across a nonreal gap.
function radical(lo,hi,c,roots){
 if(!(lo<hi)||!c||!roots.length||roots.length>12)throw RangeError('Use increasing bounds, nonzero scale and 1 to 12 roots')
 const multiplicities=new Map()
 for(const x of roots)multiplicities.set(x,(multiplicities.get(x)||0)+1)
 const lines=[],points=[],singularities=[]
 const cuts=[lo,...[...multiplicities.keys()].filter(x=>x>lo&&x<hi).sort((a,b)=>a-b),hi]
 const sign=(x,skip=false)=>roots.reduce((s,r)=>skip&&r===x?s:r>x?-s:s,Math.sign(c))
 for(let i=1;i<cuts.length;i++){
  const left=cuts[i-1],right=cuts[i]
  if(sign(left)<0)continue
  const branch=Array.from({length:97},(_,j)=>{
   const x=j===96?right:left+(right-left)*Math.sin(j*Math.PI/192)**2
   const y=roots.reduce((s,r)=>s*Math.sqrt(Math.abs(x-r)),Math.sqrt(Math.abs(c)))
   if(!Number.isFinite(y))throw RangeError('Rescale the radical')
   return [x,y,0]
  })
  lines.push(branch,branch.map(([x,y])=>[x,-y,0]))
 }
 for(const [x,multiplicity] of multiplicities){
  if(x<lo||x>hi)continue
  const kind=multiplicity%2?'cusp':sign(x,true)<0?'isolated':multiplicity===2?'node':'tangency'
  if(multiplicity>1)singularities.push({x,multiplicity,kind})
  if(kind==='isolated'||!lines.some(l=>l[0][0]===x||l.at(-1)[0]===x))points.push([x,0,0])
 }
 return {lines,points,dots:!!points.length,flat:true,singularities,roots,scale:c,empty:!lines.length&&!points.length}
}
module.exports={limitBand,radical}

// Integrate the visible polygonal interpolant. Every source break ends a patch.
module.exports.area=function area(plot,a,b,side){
 if(!plot.flat||!plot.lines||!['both','positive','negative'].includes(side))throw TypeError('Use area(plot,start,end[,positive or negative])')
 const lo=Math.min(a,b),hi=Math.max(a,b),orientation=Math.sign(b-a)
 const gaps=[],faces=[],contributions=[]
 let last=lo,previous=-Infinity
 for(const line of plot.lines){
  let run=[],sum=0
  function finish(){
   if(sum!==0){
    const value=sum*orientation
    contributions.push(value)
    if(side==='both'||(value>0)===(side==='positive')){
     const first=run[0],end=run.at(-1)
     const face=[...first[1]?[[first[0],0,0]]:[],...run,...end[1]?[[end[0],0,0]]:[]]
     faces.push(orientation<0?face.reverse():face)
    }
   }
   sum=0;run=[]
  }
  function patch(p,q){
   if(!p[1])finish()
   if(!p[1]&&!q[1])return
   if(!run.length)run.push(p)
   run.push(q)
   sum+=(q[0]-p[0])*(p[1]+q[1])/2
  }
  if(line[0][0]<previous)throw TypeError('Use ordered function branches')
  previous=line.at(-1)[0]
  for(let i=1;i<line.length;i++){
   const [x,y]=line[i-1],[u,v]=line[i]
   if(!(u>x))throw TypeError('Use a graph with increasing x')
   const left=Math.max(x,lo),right=Math.min(u,hi)
   if(right<=left)continue
   if(left>last)gaps.push([last,left])
   last=right
   const at=t=>[t,t===x?y:t===u?v:y+(v-y)*(t-x)/(u-x),0]
   const p=at(left),q=at(right)
   if(p[1]*q[1]<0){
    const root=[left+(right-left)*p[1]/(p[1]-q[1]),0,0]
    patch(p,root);patch(root,q)
   }else patch(p,q)
  }
  finish()
 }
 if(last<hi)gaps.push([last,hi])
 const signedArea=contributions.reduce((n,x)=>n+x,0),area=contributions.reduce((n,x)=>n+Math.abs(x),0)
 if(!Number.isFinite(area))throw RangeError('Rescale the integrand')
 return {faces,flat:true,gaps,complete:!gaps.length,signedArea,area,orientation,contributions}
}
