// A spherical section is a sphere of radius R intersected by z = h.
function validateSphereSection(s,profile){
 const check=(c,m)=>{if(!c)throw TypeError(m)};
 const rec=(o,keys)=>check(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(k=>keys.includes(k)),'Unknown sphere section field');
 const n=v=>{check(typeof v==='number'&&Number.isFinite(v),'Expected finite number');return v};
 if(typeof s.height==='number'){
  const radius=n(s.radius??1);
  s={id:'sphere-study',title:'Sphere section',...s,height:{range:[-radius,radius],initial:s.height,snap:[0]}};
 }
 rec(s,['id','title','radius','height','camera','readouts','presets']);check(typeof s.id==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(s.id)&&!['constructor','prototype'].includes(s.id),'Invalid ID');
 check(typeof s.title==='string'&&s.title.trim()&&s.title.length<=100&&!/[\x00-\x1f]/.test(s.title),'Invalid title');
 const R=n(s.radius??1);check(R>=.05&&R<=100,'Sphere radius must be .05–100');rec(s.height,['range','initial','snap']);
 check(Array.isArray(s.height.range)&&s.height.range.length===2,'Expected height range');const [lo,hi]=s.height.range.map(n),initial=n(s.height.initial);check(lo>=-R&&hi<=R&&lo<hi&&initial>=lo&&initial<=hi,'Height must stay within the sphere');
 const snap=s.height.snap??[];check(Array.isArray(snap)&&snap.length<=32&&snap.every(h=>Number.isFinite(h)&&h>=lo&&h<=hi),'Invalid snap heights');
 const camera=s.camera??{azimuth:-.8,elevation:.35};rec(camera,['azimuth','elevation']);const az=n(camera.azimuth),el=n(camera.elevation);check(Math.abs(az)<=Math.PI&&Math.abs(el)<=1.54,'Invalid camera');
 const readouts=s.readouts??['height','radius','area'];check(Array.isArray(readouts)&&readouts.length<=3&&new Set(readouts).size===readouts.length&&readouts.every(k=>['height','radius','area'].includes(k)),'Invalid section readout');
 const presets=s.presets??[];check(Array.isArray(presets)&&presets.length<=24,'Invalid presets');const normalized=presets.map(p=>{rec(p,['name','height','azimuth','elevation']);check(typeof p.name==='string'&&p.name.trim()&&p.name.length<=40,'Invalid preset name');const height=n(p.height),a=n(p.azimuth??az),e=n(p.elevation??el);check(height>=lo&&height<=hi&&Math.abs(a)<=Math.PI&&Math.abs(e)<=1.54,'Invalid preset');return [p.name,{height,az:a,el:e}]});check(new Set(normalized.map(p=>p[0])).size===normalized.length,'Duplicate preset name');
 return {id:s.id,title:s.title,radius:R,height:{range:[lo,hi],initial,snap:[...new Set(snap)]},camera:{azimuth:az,elevation:el},readouts:[...readouts],presets:normalized,samples:Math.max(32,Math.min(160,Math.round((profile?.rendering.curveSamples??256)/4)))};
}
module.exports={validateSphereSection};
