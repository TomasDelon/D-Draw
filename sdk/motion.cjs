// Tracks specify independent controls. Derived points are always solved by the SDK.
const {expandDrawing}=require('./drawing.cjs');
const {profileDescription,resolveProfile}=require('./profiles.cjs');
const {sha}=require('./json-data.cjs');

const {parameters}=require('./trajectory.cjs');

function prepare(drawing,context){
 const study=require('./compiler.cjs').captureFrames(drawing.spec,context.profile,context.theme);
 const frame=phase=>study.frame(parameters(drawing,study.initial,phase));
 const svg=({nodes,footer})=>study.header+nodes.map(study.node).join('')+footer+'</g></svg>';
 return {...study,frame,svg};
}

function drawingSampler(input,options={}){
 const profile=resolveProfile(options.profile,options.theme?{theme:options.theme}:undefined);
 const context=profileDescription(profile,options.hostTheme);
 if(typeof input==='string'&&input.startsWith('cut('))return require('./cut.cjs').sectionSampler(input,context);
 const drawing=expandDrawing(input);
 const prepared=prepare(drawing,context);
 return {seconds:drawing.seconds,moving:drawing.tracks.length>0,sample(phase){
  const result=prepared.frame(phase);
  return {svg:prepared.svg(result),observations:result.observations};
 }};
}
function sampleDrawing(input,phase,options){return drawingSampler(input,options).sample(phase)}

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
 if(frames.some(n=>n.text!==text))throw RangeError('Animated labels must stay constant. Narrow the motion range.');
 return '<'+tag+study.attrs(attrs)+'>'+study.escape(text??'')+effects+'</'+tag+'>';
}

function animateDrawing(drawing,context){
 if(!drawing.tracks.length)throw TypeError('Add motion, for example move(P,1) or spin(A)');
 if(drawing.spec.readouts?.length)throw TypeError('Omit numerical readouts for script-free animation');
 const study=prepare(drawing,context);
 const n=96,keys=new Set(),frames=[];
 for(let i=0;i<=n;i++){
  const nodes=byKey(study.frame(i/n).nodes);
  for(const key of nodes.keys())keys.add(key);
  frames.push(nodes);
 }
 const content=Array.from(keys,key=>animatedNode(frames.map(f=>f.get(key)),drawing.seconds,study)).join('');
 if(!content.includes('<animate'))throw Error('Motion does not affect visible geometry');
 const svg=study.header+content+'</g></svg>';
 const {theme,profileHash,themeResolution}=context;
 return {status:'ready',mode:'compiled',format:'animated-svg',theme,profileHash,themeResolution,
  id:study.spec.id,title:study.spec.title,profileCoverage:study.coverage,geometryWarnings:study.spec.warnings||[],
  svg,metrics:{bytes:Buffer.byteLength(svg),sha256:sha(svg)}};
}
module.exports={sampleDrawing,drawingSampler,animateDrawing};
