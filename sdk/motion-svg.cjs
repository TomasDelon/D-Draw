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
  effects+='<'+element+' attributeName="'+name+'"'+type+timing+' dur="'+seconds+'s" repeatCount="indefinite" values="'+study.escape(values.join(';'))+'"/>';
 }
 if(series.some(n=>!n)){
  if(!series[0])attrs.visibility='hidden';
  animate('visibility',series.map(n=>n?'visible':'hidden'),true);
 }
 let last=first;
 const frames=series.map(n=>last=n||last);
 for(const key of ['x1','y1','x2','y2','cx','cy','r','points','transform']){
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

function motionSVG(drawing,study){
 if(!drawing.moving&&!drawing.tracks.length)throw TypeError('Add motion, for example move(P,1) or spin(A)');
 if(drawing.spec.readouts?.length)throw TypeError('Omit numerical readouts for script-free animation');
 const n=96,keys=new Set(),frames=[];
 for(let i=0;i<=n;i++){
  const nodes=byKey(study.frame(i/n).nodes);
  for(const key of nodes.keys())keys.add(key);
  frames.push(nodes);
 }
 const content=Array.from(keys,key=>animatedNode(frames.map(f=>f.get(key)),drawing.seconds,study)).join('');
 if(!content.includes('<animate'))throw Error('Motion does not affect visible geometry');
 const svg=study.header+content+'</g></svg>';
 return svg;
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
