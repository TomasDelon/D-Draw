// Data-only authoring contract. No JavaScript expressions from callers are executed.
const idPattern=/^[A-Za-z][A-Za-z0-9_-]{0,47}$/;
const forbidden=new Set(['__proto__','prototype','constructor']);
const fail=(s)=>{throw new TypeError(s)};
function record(o,keys,name){if(!o||Object.getPrototypeOf(o)!==Object.prototype||Object.keys(o).some(k=>!keys.includes(k)))fail('Invalid '+name);return o}
function identifier(s){if(typeof s!=='string'||!idPattern.test(s)||forbidden.has(s))fail('Invalid identifier');return s}
function label(s,name,max=120){if(typeof s!=='string'||!s.trim()||s.length>max||/[\u0000-\u001f]/.test(s))fail('Invalid '+name);return s}
function number(n,name,limit=1e6){if(typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>limit)fail('Invalid '+name);return n}
function range(v,name){if(!Array.isArray(v)||v.length!==2)fail('Invalid '+name);const [lo,hi]=v.map(x=>number(x,name,1000));if(!(hi-lo>=.001))fail('Expected increasing '+name);return [lo,hi]}
function array(a,min,max,name){if(!Array.isArray(a)||a.length<min||a.length>max)fail('Invalid '+name);return a}
function poly(c,x){let s=0;for(let i=c.length-1;i>=0;i--)s=s*x+c[i];return s}
function derivative(c){return c.slice(1).map((v,i)=>v*(i+1))}
// Conservative interval arithmetic; partitioning tightens the dependency bound.
function intervalPoly(c,[a,b]){let lo=0,hi=0;for(let i=c.length-1;i>=0;i--){const v=[lo*a,lo*b,hi*a,hi*b];lo=Math.min(...v)+c[i];hi=Math.max(...v)+c[i]}return [lo,hi]}
function bounds(fn,domain,deriv=false){
 if(fn.type==='polynomial'){const c=deriv?derivative(fn.coefficients):fn.coefficients;let lo=Infinity,hi=-Infinity;for(let i=0;i<64;i++){const a=domain[0]+(domain[1]-domain[0])*i/64,b=domain[0]+(domain[1]-domain[0])*(i+1)/64,[l,h]=intervalPoly(c,[a,b]);lo=Math.min(lo,l);hi=Math.max(hi,h)}return [lo,hi]}
 const a=Math.abs(fn.amplitude*(deriv?fn.frequency:1)),b=deriv?0:fn.offset;return [b-a,b+a];
}
function evaluate(fn,x){return fn.type==='polynomial'?poly(fn.coefficients,x):fn.offset+fn.amplitude*Math[fn.type](fn.frequency*x+fn.phase)}
function polynomialLabel(coefficients){
 const terms=[];
 for(let i=coefficients.length-1;i>=0;i--){
  const v=coefficients[i];
  if(!v)continue;
  const sign=v<0?'−':terms.length?'+':'';
  const factor=i&&Math.abs(v)===1?'':String(Math.abs(v));
  terms.push(sign+factor+(i?'x':'')+(['','','²','³','⁴','⁵','⁶'][i]));
 }
 return 'f(x) = '+(terms.join(' ')||'0');
}

// Expand only authoring defaults. Both forms share validation, rendering and interaction.
function shortCurve(s){
 record(s,['id','title','curve','domain','at','normal','showFunction','readouts'],'compact curve');
 const {id='curve-study',normal=false}=s;
 if(typeof normal!=='boolean')fail('Expected boolean normal');
 let curve;
 if(Array.isArray(s.curve)){
  const coefficients=array(s.curve,1,7,'coefficients').map(v=>number(v,'coefficient',1000));
  curve={type:'polynomial',coefficients,label:polynomialLabel(coefficients)};
 }else{
  if(!['sin','cos'].includes(s.curve))fail('Expected sin, cos or ascending coefficients');
  curve={type:s.curve,amplitude:1,frequency:1,phase:0,offset:0,label:'f(x) = '+s.curve+' x'};
 }
 const domain=range(s.domain===undefined?(curve.type==='polynomial'?[-2,2]:[-Math.PI,Math.PI]):s.domain,'domain');
 const [min,max]=domain,[lo,hi]=bounds(curve,domain);
 const dx=(max-min)*.08,dy=Math.max((hi-lo)*.15,dx);
 const xs=Array.isArray(s.at)?array(s.at,2,2,'secant coordinates'):[s.at];
 const points=xs.map((initial,i)=>({id:i?'Q':'P',x:{min,max,initial}}));
 const constructions=[{type:'tangent',at:'P'}];
 const values={x:{point:'P',label:'x'},y:{point:'P',label:'y'},slope:{point:'P',label:'f′(x)'}};
 if(points.length===2){
  constructions.push({type:'secant',from:'P',to:'Q'});
  values.secantSlope={construction:1,label:'m(PQ)'};
 }
 if(normal)constructions.push({type:'normal',at:'P',color:'tertiary'});
 const readouts=array(s.readouts??[],0,4,'readouts').map(kind=>{
  if(typeof kind!=='string'||!Object.hasOwn(values,kind))fail('Unknown compact readout');
  return {kind,...values[kind]};
 });
 return {id,showFunction:s.showFunction,title:s.title===undefined?curve.label:s.title,curve,
  viewport:{x:[min-dx,max+dx],y:[lo-dy,hi+dy]},points,constructions,readouts};
}
function validateCurveStudy(s,profile){
 if(Object.hasOwn(s,'at'))s=shortCurve(s);
 record(s,['id','title','curve','showFunction','viewport','points','constructions','readouts','presets'],'curve study');const id=identifier(s.id),title=label(s.title,'title',100);
 record(s.viewport,['x','y'],'viewport');const viewport={x:range(s.viewport.x,'x range'),y:range(s.viewport.y,'y range')};
 if(s.showFunction!==undefined&&typeof s.showFunction!=='boolean')fail('Expected boolean showFunction');
 const c=record(s.curve,['type','coefficients','amplitude','frequency','phase','offset','label','color'],'curve');
 const colors=['ink','blue','green','gold','red','purple','primary','secondary','tertiary','quaternary','warning'];
 const color=(x,d)=>{if(x==null)return d;if(!colors.includes(x))fail('Unknown semantic color');return x};
 let curve;
 if(c.type==='polynomial'){
  if(['amplitude','frequency','phase','offset'].some(k=>k in c))fail('Trigonometric fields on polynomial');
  curve={type:c.type,coefficients:array(c.coefficients,1,7,'polynomial coefficients').map(v=>number(v,'coefficient',1000))};
 }else if(c.type==='sin'||c.type==='cos'){
  if('coefficients' in c)fail('Polynomial fields on trigonometric curve');
  curve={type:c.type,amplitude:number(c.amplitude??1,'amplitude',1000),frequency:number(c.frequency??1,'frequency',100),phase:number(c.phase??0,'phase',1000),offset:number(c.offset??0,'offset',1000)};
  if(Math.abs(curve.frequency)*(viewport.x[1]-viewport.x[0])>80)fail('Too many oscillations for the current renderer');
 }else fail('Supported curve types: polynomial, sin, cos');
 curve.label=label(c.label,'curve label');curve.color=color(c.color,'blue');
 const points=array(s.points,1,3,'points').map((p,i)=>{
  record(p,['id','label','color','x','snap','fixed'],'point');const name=identifier(p.id);record(p.x,['min','max','initial'],'point domain');if(p.fixed!==undefined&&typeof p.fixed!=='boolean')fail('Invalid fixed flag');const initial=number(p.x.initial,'initial coordinate'),[min,max]=p.fixed?[initial,initial]:range([p.x.min,p.x.max],'point domain');if(p.fixed&&(p.x.min!==initial||p.x.max!==initial))fail('Fixed point domain must equal initial x');
  if(min<viewport.x[0]||max>viewport.x[1]||initial<min||initial>max)fail('Point domain outside viewport');
  const y=bounds(curve,[min,max]);if(y[0]<viewport.y[0]-1e-8||y[1]>viewport.y[1]+1e-8)fail('Point domain may leave the visible y range; widen viewport or narrow domain');
  const snap=array(p.snap??[],0,32,'snap anchors').map(v=>number(v,'snap anchor'));if(snap.some(v=>v<min||v>max))fail('Snap anchor outside point domain');
  return {id:name,label:label(p.label??name,'point label',16),color:color(p.color,['gold','green','purple'][i]),x:{min,max,initial},snap:[...new Set(snap)],fixed:!!p.fixed};
 });
 if(new Set(points.map(p=>p.id)).size!==points.length||points.some(p=>['curve','construction','readout'].includes(p.id)||/^(construction|readout)-/.test(p.id)))fail('Duplicate/reserved point ID');
 if(points.every(p=>p.fixed))fail('At least one movable curve point is required');
 const byId=new Map(points.map(p=>[p.id,p]));const requirePoint=k=>{if(!byId.has(k))fail('Unknown point '+k);return byId.get(k)};
 const constructions=array(s.constructions??[],0,5,'constructions').map((q,i)=>{
  record(q,['type','at','from','to','color','label'],'construction');const key='construction-'+i;let out={id:key,type:q.type,color:color(q.color,i===0?'gold':'green')};
  if(q.type==='tangent'||q.type==='normal'){requirePoint(q.at);if('from' in q||'to' in q)fail('Unexpected construction endpoints');out.at=q.at}
  else if(q.type==='secant'){requirePoint(q.from);requirePoint(q.to);if(q.from===q.to||'at' in q)fail('Secant requires two different points');out.from=q.from;out.to=q.to}
  else fail('Supported constructions: tangent, normal, secant');
  out.label=label(q.label??q.type,'construction label',40);return out;
 });
 const readouts=array(s.readouts??[],0,6,'readouts').map((q,i)=>{
  record(q,['kind','point','construction','label','decimals'],'readout');const decimals=q.decimals??profile?.precision?.[q.kind==='slope'||q.kind==='secantSlope'?'slopes':'coordinates']??2;if(!Number.isInteger(decimals)||decimals<0||decimals>4)fail('Readout precision must be 0–4');let key,domain,interval;
  if(['x','y','slope'].includes(q.kind)){
   const p=requirePoint(q.point);if('construction' in q)fail('Unexpected readout construction');domain=[p.x.min,p.x.max];interval=q.kind==='x'?domain:bounds(curve,domain,q.kind==='slope');key=p.id;
  }else if(q.kind==='secantSlope'||q.kind==='gap'){
   const a=constructions[q.construction];if(!Number.isInteger(q.construction)||a?.type!=='secant'||'point' in q)fail('Readout requires a secant construction index');const p=requirePoint(a.from),r=requirePoint(a.to);domain=[Math.min(p.x.min,r.x.min),Math.max(p.x.max,r.x.max)];interval=q.kind==='gap'?[r.x.min-p.x.max,r.x.max-p.x.min]:bounds(curve,domain,true);key=a.id;
  }else fail('Unsupported readout quantity');
  if(!interval.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6))fail('Unbounded/too large readout');
  return {id:'readout-'+i,kind:q.kind,point:q.point,construction:q.construction,label:label(q.label,'readout label',24),decimals,key,range:interval};
 });
 // Precompute static samples. Each frame reuses the same mathematical curve.
 const count=profile?.rendering?.curveSamples??256;
 const samples=Array.from({length:count+1},(_,i)=>{const x=viewport.x[0]+(viewport.x[1]-viewport.x[0])*i/count;return [x,evaluate(curve,x)]});
 if(samples.some(p=>!Number.isFinite(p[1])||Math.abs(p[1])>1e6))fail('Curve outside supported magnitude');
 const presets=array(s.presets??[],0,24,'presets').map(p=>{record(p,['name','points'],'curve preset');if(!p.points||Object.getPrototypeOf(p.points)!==Object.prototype)fail('Expected preset points');const patch={};for(const k of Object.keys(p.points).sort()){const v=p.points[k],q=requirePoint(k);if(q.fixed||!Number.isFinite(v)||v<q.x.min||v>q.x.max)fail('Invalid preset point');patch[k]=v}return [label(p.name,'preset name',40),patch]});if(new Set(presets.map(p=>p[0])).size!==presets.length)fail('Duplicate preset name');
 return {id,title,curve,showFunction:s.showFunction===true,viewport,points,constructions,readouts,samples,presets};
}
module.exports={validateCurveStudy,bounds,evaluate};
