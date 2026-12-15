// A data-only geometry graph. The same evaluator is used at build time and live.
const constructionMath=(()=>{
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 const norm=a=>Math.hypot(...a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const inv=(p,c,r)=>{const u=sub(p,c),d=dot(u,u);if(!(d>1e-14))throw RangeError('Inversion at its center');return add(c,mul(u,r*r/d))};
 function constrain(p,domain,fallback){
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw TypeError('Expected finite point');
  // BEGIN restrictions
  if(domain.rules){
   const q=[clamp(p[0],...domain.x),clamp(p[1],...domain.y)];
   const valid=x=>domain.rules.every(r=>{
    if(r.normal)return dot(r.normal,x)>=r.offset-1e-10;
    const d=norm(sub(x,r.center));
    return d>=r.min-1e-10&&(r.max===null||d<=r.max+1e-10);
   });
   if(!valid(fallback))throw RangeError('Initial point violates constraint');
   if(!arguments[3]&&valid(q))return q;
   // Stop at the first contact along the pointer step, even if a large
   // step across an excluded disk ends at another feasible point.
   const v=sub(q,fallback),vv=dot(v,v);
   if(vv<1e-20)return fallback;
   let t=1;
   for(const r of domain.rules){
    if(r.normal){
     const speed=dot(r.normal,v);
     if(speed<0)t=Math.min(t,(r.offset-dot(r.normal,fallback))/speed);
     continue;
    }
    const w=sub(fallback,r.center),b=dot(w,v);
    function contact(radius,sign){
     const disc=b*b-vv*(dot(w,w)-radius*radius);
     if(disc<0||(!disc&&sign<0))return;
     const root=(-b+sign*Math.sqrt(disc))/vv;
     if(root>=-1e-8)t=Math.min(t,root);
    }
    if(r.min&&b<0)contact(r.min,-1);
    if(r.max!==null)contact(r.max,1);
   }
   const next=add(fallback,mul(v,clamp(t,0,1)));
   return valid(next)?next:fallback;
  }
  // END restrictions
  if(domain.type==='box')return [clamp(p[0],...domain.x),clamp(p[1],...domain.y)];
  // BEGIN extended geometry
  if(domain.type==='segment'){
   const v=sub(domain.end,domain.start);
   return add(domain.start,mul(v,clamp(dot(sub(p,domain.start),v)/dot(v,v),0,1)));
  }
  if(domain.type==='arc'){
   const v=sub(p,domain.center),a=norm(v)<1e-12?domain.start:Math.atan2(v[1],v[0])*180/Math.PI;
   const mid=(domain.start+domain.end)/2;
   const t=clamp(a+360*Math.round((mid-a)/360),domain.start,domain.end)*Math.PI/180;
   return add(domain.center,mul([Math.cos(t),Math.sin(t)],domain.radius));
  }
  // END extended geometry
  let u=sub(p,domain.center),l=norm(u);if(l<1e-12){u=sub(fallback,domain.center);l=norm(u);if(l<1e-12){u=[1,0];l=1}}
  const r=domain.type==='circle'?domain.radius:clamp(l,domain.min,domain.max);
  return add(domain.center,mul(u,r/l));
 }
 // BEGIN conditional geometry
 const conditional=n=>['contact','meet','line-circle-intersection','circle-intersection'].includes(n.type);
 function intersection(n,points){
  const inputs=n.points.map(id=>points[id]);
  if(inputs.some(p=>!p))return {status:'degenerate'};
  const [a,b,c,d]=inputs;
  const u=sub(b,a),length=norm(u);
  if(n.type==='meet'){
   const v=sub(d,c),width=norm(v),det=cross(u,v);
   if(Math.min(length,width)<1e-10)return {status:'degenerate'};
   const between=sub(c,a);
   if(Math.abs(det)<=1e-12*length*width){
    const sameLine=Math.abs(cross(between,u))<=1e-12*length*Math.max(1,norm(between));
    return {status:sameLine?'coincident':'parallel'};
   }
   // BEGIN finite segments
   if(n.finite){
    const t=cross(between,v)/det,s=cross(between,u)/det;
    if(Math.min(t,s)<-1e-10||Math.max(t,s)>1+1e-10)return {status:'outside'};
   }
   // END finite segments
   const point=add(a,mul(u,cross(between,v)/det));
   if(n.window&&point.some((value,i)=>value<n.window[i][0]||value>n.window[i][1]))return {status:'out of view'};
   return {point};
  }
  const [r,s]=n.radii;
  if(length<1e-10)return {status:'degenerate'};
  const axis=mul(u,1/length);
  // BEGIN circle contact
  if(n.type==='contact'){
   const tolerance=16*Number.EPSILON*Math.max(r,length);
   if(length<r-tolerance)return {status:'disjoint'};
   if(Math.abs(length-r)<=tolerance)return {status:'tangent',point:b};
   const ratio=r/length,offset=n.side*r*Math.sqrt((1-ratio)*(1+ratio));
   return {status:'visible',point:add(a,add(mul(axis,r*ratio),mul([-axis[1],axis[0]],offset)))};
  }
  // END circle contact
  if(n.type==='line-circle-intersection'){
   const fromStart=sub(c,a),distance=Math.abs(cross(axis,fromStart));
   const tolerance=16*Number.EPSILON*Math.max(r,distance);
   if(distance>r+tolerance)return {status:'disjoint'};
   const tangent=Math.abs(distance-r)<=tolerance;
   const spread=tangent?0:Math.sqrt((r-distance)*(r+distance));
   const along=dot(fromStart,axis)+n.side*spread;
   return {point:add(a,mul(axis,along)),status:tangent?'tangent':'visible'};
  }
  const inner=Math.abs(r-s),outer=r+s;
  const tolerance=16*Number.EPSILON*Math.max(length,r,s);
  if(length<inner-tolerance||length>outer+tolerance)return {status:'disjoint'};
  const along=(length*length+(r-s)*(r+s))/(2*length);
  const tangent=Math.min(Math.abs(length-inner),Math.abs(length-outer))<=tolerance;
  const spread=tangent?0:n.side*Math.sqrt(Math.max(0,(outer-length)*(outer+length)*(length-inner)*(length+inner)))/(2*length);
  return {point:add(a,add(mul(axis,along),mul([-axis[1],axis[0]],spread)))};
 }
 // END conditional geometry
 function computePoint(n,points,params){
   // BEGIN conditional geometry
   if(n.optional&&(n.points||[n.point,...n.line||[]]).some(id=>!points[id]))return null;
   if(conditional(n))return intersection(n,points).point??null;
   // END conditional geometry
   let p;
   switch(n.type){
    case 'fixed':p=n.at;break;
    // BEGIN moving slider
    case 'slider':{
     const [a,b]=n.points.map(id=>points[id]),t=params[n.id+'T'];
     if(!Number.isFinite(t)||t<n.limits[0]||t>n.limits[1])throw RangeError('Slide fraction outside bounds: '+n.id);
     p=add(a,mul(sub(b,a),t));break;
    }
    // END moving slider
    case 'free':p=constrain([params[n.id+'X'],params[n.id+'Y']],n.domain,n.initial);break;
    // BEGIN extended geometry
    case 'orthocenter':{
     const [a,b,c]=n.points.map(id=>points[id]),base=sub(b,a),d=norm(base);
     const u=mul(base,1/d),v=[-u[1],u[0]],w=sub(c,a),x=dot(w,u),y=dot(w,v);
     if(!d||Math.abs(y)<1e-8)throw RangeError('Degenerate triangle');
     p=add(a,add(mul(u,x),mul(v,x*(d-x)/y)));break;
    }
    // END extended geometry
    // BEGIN triangle centers
    case 'nearest':{
     const [q,start,end]=n.points.map(id=>points[id]);
     p=constrain(q,{type:'segment',start,end},start);break;
    }
    case 'incenter':{
     const [a,b,c]=n.points.map(id=>points[id]);
     const x=norm(sub(b,c)),y=norm(sub(a,c)),z=norm(sub(a,b));
     p=x+y+z?mul(add(add(mul(a,x),mul(b,y)),mul(c,z)),1/(x+y+z)):a;break;
    }
    // END triangle centers
    case 'midpoint':p=mul(add(...n.points.map(k=>points[k])),.5);break;
    case 'projection':{const [a,b]=n.line.map(k=>points[k]),u=sub(b,a),d=dot(u,u);if(!(d>1e-14))throw RangeError('Degenerate projection line');p=add(a,mul(u,dot(sub(points[n.point],a),u)/d));break}
    case 'inversion':p=inv(points[n.point],points[n.center],n.radius);break;
    case 'affine':p=add(n.matrix.map(row=>dot(row,points[n.point])),n.offset);break;
    default:throw RangeError('Unknown point operator');
   }
   if(!p.every(Number.isFinite))throw RangeError('Nonfinite point '+n.id);
   return p;
 }
 function evaluate(spec,params){
  const points=Object.create(null);
  for(const n of spec.points)points[n.id]=computePoint(n,points,params);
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
 // One cache per validated construction. Dependencies refer to free points,
 // including indirect inputs reached through intermediate operators.
 function incremental(spec,projectShape,report){
  const inputs=spec.points.filter(n=>n.type==='free').map(n=>[n.id,n.id+'X',n.id+'Y']);
  // BEGIN moving slider
  for(const n of spec.points)if(n.type==='slider')inputs.push([n.id,n.id+'T',n.id+'T']);
  // END moving slider
  const dependencies=new Map(spec.points.map(n=>[n.id,n.dependencies]));
  const reads=spec.readouts.map(q=>[q,[...new Set((q.points??[q.point]).flatMap(id=>dependencies.get(id)))]]);
  let previous,coordinates,reveal;
  return params=>{
   const changed=new Set(),values=[];
   for(const [id,x,y] of inputs){
    const i=values.length;
    if(!previous||!Object.is(params[x],coordinates[i])||!Object.is(params[y],coordinates[i+1]))changed.add(id);
    values.push(params[x],params[y]);
   }
   if(previous&&!changed.size&&reveal===params.reveal){
    if(report)report({points:0,quantities:0,shapes:0});
    return previous;
   }
   const affected=ids=>!previous||ids.some(id=>changed.has(id));
   const points=Object.create(null),quantities={},shapes=Object.create(null);
   let np=0,nq=0,ns=0;
   for(const n of spec.points){
    if(affected(n.dependencies)){points[n.id]=computePoint(n,points,params);np++}
    else points[n.id]=previous.points[n.id];
   }
   for(const [q,ids] of reads){
    if(affected(ids)){quantities[q.id]=quantity(q,points);nq++}
    else quantities[q.id]=previous.quantities[q.id];
   }
   for(const n of spec.shapes){
    // An absent entry is an uncomputed hidden shape. A computed shape can
    // legitimately be undefined after clipping or at a degenerate angle.
    if(!affected(n.dependencies)&&Object.hasOwn(previous.shapes,n.id))shapes[n.id]=previous.shapes[n.id];
    else if(!n.showWhen||n.showWhen===params.reveal){shapes[n.id]=projectShape(n,points);ns++}
   }
   // Publish only after every operation succeeded. A rejected edit cannot
   // poison the last valid frame, even when params was mutated in place.
   coordinates=values;reveal=params.reveal;previous={points,quantities,shapes};
   if(report)report({points:np,quantities:nq,shapes:ns});
   return previous;
  };
 }
 function initial(spec){const p={};for(const n of spec.points)if(n.type==='free'){p[n.id+'X']=n.initial[0];p[n.id+'Y']=n.initial[1]}/*slider*/else if(n.type==='slider')p[n.id+'T']=n.fraction;/*end slider*/if(spec.groups.length)p.reveal='none';return p}
 return {add,sub,mul,dot,cross,norm,constrain,evaluate,incremental,quantity,initial,inv,conditional,intersection};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=constructionMath;
