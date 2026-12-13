// A small data-only vector construction. All dimensions are mathematical units.
const check=(condition,message)=>{if(!condition)throw TypeError(message)};
function record(o,keys,name){check(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(k=>keys.includes(k)),'Invalid '+name);return o}
function number(v){check(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100,'Invalid coordinate');return v}
function range(v){check(Array.isArray(v)&&v.length===2,'Invalid range');const [a,b]=v.map(number);check(b-a>=.001,'Expected increasing range');return [a,b]}
function name(s,n,max=80){check(typeof s==='string'&&s.trim()&&s.length<=max&&!/[\x00-\x1f]/.test(s),'Invalid '+n);return s}
// A line has no preferred orientation. Use its representative in [-π/2, π/2].
function shortProjection(s){
 record(s,['id','title','vector','onto'],'compact projection');
 for(const pair of [s.vector,s.onto]){
  check(Array.isArray(pair)&&pair.length===2&&Number.isFinite(pair[0])&&Number.isFinite(pair[1]),'Expected a pair of finite coordinates');
 }
 const [x,y]=s.onto;
 check(x!==0||y!==0,'A zero vector cannot define the projection line');
 const angle=x===0?Math.PI/2:Math.atan(y/x);
 const [a,b]=s.vector.map(v=>Math.max(1,Math.abs(v)*1.2));
 const r=Math.hypot(a,b);
 return {id:s.id===undefined?'projection-study':s.id,title:s.title===undefined?'Orthogonal projection':s.title,
  viewport:{x:[-r,r],y:[-r,r]},vector:{x:[-a,a],y:[-b,b],initial:s.vector},
  direction:{range:[-Math.PI/2,Math.PI/2],initial:angle,snap:[0]}};
}
function validateProjection(s){
 if(Array.isArray(s?.vector))s=shortProjection(s);
 record(s,['id','title','viewport','vector','direction','readouts','presets'],'projection spec');
 check(typeof s.id==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(s.id)&&!['constructor','prototype'].includes(s.id),'Invalid ID');
 const title=name(s.title,'title');record(s.viewport,['x','y'],'viewport');const viewport={x:range(s.viewport.x),y:range(s.viewport.y)};
 record(s.vector,['x','y','initial','label'],'vector');const x=range(s.vector.x),y=range(s.vector.y);
 check(Array.isArray(s.vector.initial)&&s.vector.initial.length===2,'Invalid vector initial value');const initial=s.vector.initial.map(number);
 check(initial[0]>=x[0]&&initial[0]<=x[1]&&initial[1]>=y[0]&&initial[1]<=y[1],'Vector outside its domain');
 // The projection and residual endpoints are always in the viewport. A disk
 // enclosing the full input rectangle gives a conservative invariant bound.
 const radius=Math.hypot(Math.max(...x.map(Math.abs)),Math.max(...y.map(Math.abs)));
 check(radius>0&&viewport.x[0]<=-radius&&viewport.x[1]>=radius&&viewport.y[0]<=-radius&&viewport.y[1]>=radius,'Viewport must contain the full projection disk');
 record(s.direction,['range','initial','snap','label'],'direction');const a=range(s.direction.range),angle=number(s.direction.initial);
 check(a[0]>=-Math.PI/2&&a[1]<=Math.PI/2&&angle>=a[0]&&angle<=a[1],'Invalid direction interval');
 const snap=s.direction.snap??[];check(Array.isArray(snap)&&snap.length<=32&&snap.every(v=>Number.isFinite(v)&&v>=a[0]&&v<=a[1]),'Invalid angle snap anchors');
 const readouts=s.readouts??['length','projection','residual','angle'];check(Array.isArray(readouts)&&readouts.length<=4&&new Set(readouts).size===readouts.length&&readouts.every(k=>['length','projection','residual','angle'].includes(k)),'Invalid readouts');
 const presets=s.presets??[];check(Array.isArray(presets)&&presets.length<=24,'Invalid presets');const normalized=presets.map(p=>{record(p,['name','vector','angle'],'projection preset');const q=p.vector??initial;check(Array.isArray(q)&&q.length===2,'Invalid preset vector');const [u,v]=q.map(number),t=number(p.angle??angle);check(u>=x[0]&&u<=x[1]&&v>=y[0]&&v<=y[1]&&t>=a[0]&&t<=a[1],'Preset outside domain');return [name(p.name,'preset name',40),{x:u,y:v,angle:t}]});check(new Set(normalized.map(p=>p[0])).size===normalized.length,'Duplicate preset name');
 return {id:s.id,title,viewport,vector:{x,y,initial,label:name(s.vector.label??'v','vector label',16)},direction:{range:a,initial:angle,snap:[...new Set(snap)],label:name(s.direction.label??'D','direction label',16)},readouts:[...readouts],radius,presets:normalized};
}
module.exports={validateProjection};
