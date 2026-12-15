// Serialized only for sweeps with a continuous family of paths.
module.exports=function layer(kind,args,api){
 const field=kind==='field',band=kind==='band';
 if(args.length!==(field?8:band?4:5))throw TypeError('Expected path(X,Y,Z,start,end), band(lower,upper,start,end) or field(U,V,x0,x1,y0,y1,n,m)');
 const finite=x=>{
  if(!Number.isFinite(x)||Math.abs(x)>1e6)throw RangeError('Undefined sweep layer value');
  return x;
 };
 if(field){
  const [U,V]=args.slice(0,2).map(s=>api.expr(s,['x','y','t']));
  const [x0,x1,y0,y1,n,m]=args.slice(2).map(s=>finite(api.expr(s,[])()));
  if(!(x0<x1&&y0<y1&&Number.isInteger(n)&&Number.isInteger(m)&&n>=2&&m>=2&&n*m<=256))throw RangeError('Expected increasing bounds and at most 256 field positions');
  const dx=(x1-x0)/(n-1),dy=(y1-y0)/(m-1),r=.22*Math.min(dx,dy);
  const sample=t=>{
   const vectors=[];
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=x0+i*dx,y=y0+j*dy,u=U(x,y,t),v=V(x,y,t),norm=Math.hypot(u,v);
    if(!norm||!Number.isFinite(norm))continue;
    const point=s=>[x+s*r*u/norm,y+s*r*v/norm,0];
    vectors.push([point(-1),point(1)]);
   }
   return vectors;
  };
  // One independent subpath per arrow avoids a DOM element per shaft and tip.
  sample.paint=(vectors,project)=>{
   const xy=(x,y)=>Math.round(x*100)/100+' '+Math.round(y*100)/100;
   let d='';
   for(const [a,b] of vectors){
    const [x,y]=project(a),[u,v]=project(b),dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
    if(len<.01)continue;
    const k=Math.min(.35,6/len),X=u-dx*k,Y=v-dy*k;
    d+='M'+xy(x,y)+'L'+xy(u,v)+'M'+xy(X+dy*k*.4,Y-dx*k*.4)+'L'+xy(u,v)+'L'+xy(X-dy*k*.4,Y+dx*k*.4);
   }
   return d?api.path([[0,0]],api.muted,1).replace('M0 0',()=>d):'';
  };
  return sample;
 }
 const watch=[],functions=args.slice(0,-2).map(s=>api.expr(s,['u','t'],watch));
 const [start,end]=args.slice(-2).map(s=>api.expr(s,['t']));
 return t=>{
  const a=finite(start(t)),b=finite(end(t)),upper=[],lower=[];
  if(a>b)throw RangeError('Reversed sweep path interval');
  const probes=watch.map(f=>u=>f(u,t));
  let prev=a;
  for(let i=0;i<=128;i++){
   const u=a+(b-a)*i/128;
   if(i&&probes.some(f=>api.zeroBetween(f,prev,u)!==null))throw RangeError('Detected discontinuity along layer. Split the path.');
   const p=functions.map(f=>finite(f(u,t)));
   if(band){lower.push([u,p[0],0]);upper.push([u,p[1],0])}
   else lower.push(p);
   prev=u;
  }
  return lower.concat(upper.reverse());
 };
}
