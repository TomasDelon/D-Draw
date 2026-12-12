// A data-only geometry graph. The same evaluator is used at build time and live.
const constructionMath=(()=>{
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 const norm=a=>Math.hypot(...a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const inv=(p,c,r)=>{const u=sub(p,c),d=dot(u,u);if(!(d>1e-14))throw RangeError('Inversion at its center');return add(c,mul(u,r*r/d))};
 function constrain(p,domain,fallback){
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw TypeError('Expected finite point');
  if(domain.type==='box')return [clamp(p[0],...domain.x),clamp(p[1],...domain.y)];
  let u=sub(p,domain.center),l=norm(u);if(l<1e-12){u=sub(fallback,domain.center);l=norm(u);if(l<1e-12){u=[1,0];l=1}}
  const r=domain.type==='circle'?domain.radius:clamp(l,domain.min,domain.max);
  return add(domain.center,mul(u,r/l));
 }
 function evaluate(spec,params){
  const points=Object.create(null);
  for(const n of spec.points){let p;
   switch(n.type){
    case 'fixed':p=n.at;break;
    case 'free':p=constrain([params[n.id+'X'],params[n.id+'Y']],n.domain,n.initial);break;
    case 'midpoint':p=mul(add(...n.points.map(k=>points[k])),.5);break;
    case 'projection':{const [a,b]=n.line.map(k=>points[k]),u=sub(b,a),d=dot(u,u);if(!(d>1e-14))throw RangeError('Degenerate projection line');p=add(a,mul(u,dot(sub(points[n.point],a),u)/d));break}
    case 'inversion':p=inv(points[n.point],points[n.center],n.radius);break;
    case 'affine':p=add(n.matrix.map(row=>dot(row,points[n.point])),n.offset);break;
    default:throw RangeError('Unknown point operator');
   }
   if(!p.every(Number.isFinite))throw RangeError('Nonfinite point '+n.id);points[n.id]=p;
  }
  return points;
 }
 function quantity(q,p){const a=q.points?.map(k=>p[k]);switch(q.kind){
  case 'x':return p[q.point][0];case 'y':return p[q.point][1];
  case 'distance':return norm(sub(a[0],a[1]));
  case 'distanceProduct':return norm(sub(a[0],a[1]))*norm(sub(a[0],a[2]));
  case 'dot':return dot(sub(a[1],a[0]),sub(a[3],a[2]));
  case 'area':{const v=a.reduce((s,x,i)=>s+cross(x,a[(i+1)%a.length]),0)/2;return q.signed?v:Math.abs(v)}
  case 'angle':{const u=sub(a[0],a[1]),v=sub(a[2],a[1]);return norm(u)*norm(v)<1e-12?null:Math.atan2(Math.abs(cross(u,v)),dot(u,v))*180/Math.PI}
  default:throw RangeError('Unknown quantity');
 }}
 function initial(spec){const p={};for(const n of spec.points)if(n.type==='free'){p[n.id+'X']=n.initial[0];p[n.id+'Y']=n.initial[1]}if(spec.groups.length)p.reveal='none';return p}
 return {add,sub,mul,dot,cross,norm,constrain,evaluate,quantity,initial,inv};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=constructionMath;
