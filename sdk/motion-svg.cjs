// Match the renderer's semantic keys. Disappearing right-angle markers or zero
// vectors must not cause unrelated coordinates to interpolate into each other.
function byKey(nodes){
 const items=new Map(),count=new Map();
 for(const n of nodes){
  const group=[n.attrs['data-link'],n.tag,n.attrs['data-label-id']].join('/');
  const i=count.get(group)||0;
  count.set(group,i+1);
  items.set(group+'/'+i,n);
 }
 return items;
}
const compact=n=>String(+Number(n).toFixed(3));
function animatedNode(series,seconds,study){
 const first=series.find(Boolean);
 if(series.every(n=>n&&n.text===first.text&&n.attrs===first.attrs))return study.node(first);
 const {tag,text}=first;
 const attrs={...first.attrs};
 let effects='';
 function animate(name,values,discrete=false){
  if(values.every(v=>v===values[0]))return;
  const transform=name==='transform';
  const element=transform?'animateTransform':'animate';
  const type=transform?' type="translate"':'';
  const timing=discrete?' calcMode="discrete"':'';
  const keyTimes=discrete&&study.conditionalGeometry
   ?' keyTimes="'+series.map((_,i)=>String(+(i/(series.length-1)).toFixed(10))).join(';')+'"'
   :'';
  effects+='<'+element+' attributeName="'+name+'"'+type+timing+keyTimes+' dur="'+seconds+'s" repeatCount="indefinite" values="'+study.escape(values.join(';'))+'"/>';
 }
 if(series.some(n=>!n)){
  if(!series[0])attrs.visibility='hidden';
  animate('visibility',series.map(n=>n?'visible':'hidden'),true);
 }
 let last=first;
 const frames=series.map(n=>last=n||last);
 for(const key of [...(study.spatialLabels?['x','y']:[]),'x1','y1','x2','y2','cx','cy','r','points','transform']){
  const value=attrs[key];
  if(value==null||frames.every(n=>n.attrs[key]===value))continue;
  const values=frames.map(n=>{
   const raw=n.attrs[key];
   if(key==='transform')return raw.slice(10,-1).split(' ').map(compact).join(' ');
   if(key==='points')return raw.split(' ').map(pair=>pair.split(',').map(compact).join(',')).join(' ');
   return compact(raw);
  });
  animate(key,values);
 }
 if(study.depth)for(const key of ['stroke-dasharray','opacity']){
  if(attrs[key]!=null)animate(key,frames.map(n=>String(n.attrs[key])),true);
 }
 if(frames.some(n=>n.text!==text))throw RangeError('Animated labels must stay constant. Narrow the motion range.');
 return '<'+tag+study.attrs(attrs)+'>'+study.escape(text??'')+effects+'</'+tag+'>';
}

// A translating plane has a fixed projected basis. Store one ring and animate
// its center and radius. Opposite vertices give the projected center even
// when the plane is edge-on. The static attributes are the phase-zero poster.
function ringAnimation(series,radii,seconds,study){
 const peak=Math.max(...radii);
 if(!(peak>0))return null;
 const centers=series.map(({attrs})=>{
  const pairs=attrs.points.split(' ');
  const a=pairs[0].split(',').map(Number),b=pairs[pairs.length/2].split(',').map(Number);
  return a.map((v,j)=>(v+b[j])/2);
 });
 const i=radii.indexOf(peak);
 const points=series[i].attrs.points.split(' ').map(pair=>
  pair.split(',').map((x,j)=>compact(+x-centers[i][j])).join(',')
 ).join(' ');
 function group(type,values,body){
  return '<g transform="'+type+'('+values[0]+')"><animateTransform attributeName="transform" type="'+type+'" dur="'+seconds+'s" repeatCount="indefinite" values="'+values.join(';')+'"/>'+body+'</g>';
 }
 const ring=study.node({tag:'polygon',attrs:{...series[0].attrs,points,'vector-effect':'non-scaling-stroke'}});
 const scaled=group('scale',radii.map(r=>String(+(r/peak).toFixed(7))),ring);
 return group('translate',centers.map(c=>c.map(compact).join(' ')),scaled);
}

function motionSVG(drawing,study){
 if(!drawing.moving&&!drawing.tracks.length)throw TypeError('Add motion, for example move(P,1) or spin(A)');
 if(drawing.spec.readouts?.length)throw TypeError('Omit numerical readouts for script-free animation');
 const conditionalGeometry=drawing.spec.kind==='construction'&&drawing.spec.points.some(require('./source/construction-model.js').conditional);
 if(conditionalGeometry)study={...study,conditionalGeometry};
 const n=conditionalGeometry?288:96,keys=new Set(),frames=[],radii=[];
 const spatialMotion=study.depth&&!drawing.spec.legacyAnimation;
 if(spatialMotion)study={...study,spatialLabels:true};
 for(let i=0;i<=n;i++){
  const frame=study.frame(i/n);
  const nodes=byKey(frame.nodes);
  if(spatialMotion&&frame.section)radii.push(frame.section.radius);
  for(const key of nodes.keys())keys.add(key);
  frames.push(nodes);
 }
 const content=Array.from(keys,key=>{
  const series=frames.map(f=>f.get(key));
  if(radii.length===frames.length&&series[0]?.tag==='polygon'&&series[0].attrs.points.split(' ').length===96){
   const ring=ringAnimation(series,radii,drawing.seconds,study);
   if(ring)return ring;
  }
  return animatedNode(series,drawing.seconds,study);
 }).join('');
 if(!content.includes('<animate'))throw Error('Motion does not affect visible geometry');
 const svg=study.header+content+'</g></svg>';
 return drawing.once?svg.replaceAll('repeatCount="indefinite"','repeatCount="1" fill="freeze"'):svg;
}
module.exports={motionSVG};

// A secant may have two equally good label positions on opposite sides.
// Follow the anchor exactly. Ease only the angular and radial offset so the
// label never crosses its own point. Curve tracks retrace the same half cycle.
function followLabels(drawing,capture){
 if(drawing.spec.kind!=='curve'||!Array.isArray(drawing.spec.at)||!drawing.tracks.length)return capture;
 const steps=48;
 const paths=new Map();
 function labels(frame){
  return frame.nodes.filter(n=>n.attrs['data-label-anchor']&&n.tag==='text').map(({attrs})=>{
   const [x,y]=attrs['data-label-anchor'].split(' ').map(Number);
   return {attrs,x,y,id:attrs['data-label-id']};
  });
 }
 function prepare(){
  for(let i=0;i<=steps;i++){
   for(const {attrs,x,y,id} of labels(capture(i/(steps*2)))){
    const [a,b]=attrs.transform.slice(10,-1).split(' ').map(Number);
    const angle=Math.atan2(b-y,a-x),r=Math.hypot(a-x,b-y);
    if(!paths.has(id))paths.set(id,[]);
    const path=paths.get(id),last=path.at(-1)||{angle,r};
    const delta=angle-last.angle;
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    path.push({angle:last.angle+Math.max(-.25,Math.min(.25,turn*.45)),r:last.r+(r-last.r)*.35});
   }
  }
 }
 return phase=>{
  const frame=capture(phase);
  if(!phase||phase===1)return frame;
  if(!paths.size)prepare();
  const t=2*steps*Math.min(phase,1-phase),i=Math.floor(t);
  for(const {attrs,x,y,id} of labels(frame)){
   const path=paths.get(id),a=path[i],b=path[i+1]||a;
   const angle=a.angle+(t-i)*(b.angle-a.angle),r=a.r+(t-i)*(b.r-a.r);
   attrs.transform='translate('+(x+r*Math.cos(angle))+' '+(y+r*Math.sin(angle))+')';
  }
  return frame;
 };
}
module.exports.followLabels=followLabels;
