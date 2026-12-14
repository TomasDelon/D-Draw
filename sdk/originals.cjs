// Named scenes from the original Math Diagrams gallery. The grammar accepts
// only registered IDs, finite numeric parameters and known rendering choices.
const library=require('./original-scenes.cjs');
const engines=new Map();
const materials=['shaded','translucent','wireframe'];
function parseOriginal(source){
 const head=/^gallery\(([a-z][a-z0-9-]*)\)/.exec(source);
 const key=head?.[1];
 if(!Object.hasOwn(library.catalog,key))throw TypeError('Expected gallery(id) with an original study ID');
 const item=library.catalog[key];
 const state={zoom:1,params:{}};
 if(item.camera)Object.assign(state,{camera:{...item.camera},material:item.material});
 for(const [name,p] of Object.entries(item.params||{}))state.params[name]=p.value;
 const used=new Set();
 const suffix=/\.([a-z]+)(?:\(([^()]*)\))?/y;
 for(let pos=head[0].length;pos<source.length;){
  suffix.lastIndex=pos;
  const match=suffix.exec(source);
  if(!match)throw TypeError('Expected a gallery modifier');
  pos=suffix.lastIndex;
  const [,name,raw]=match;
  const args=raw===undefined?[]:raw.split(',').map(s=>{
   if(!/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s.trim())||!Number.isFinite(+s))throw TypeError('Expected a finite decimal');
   return +s;
  });
  const property=materials.includes(name)?'material':name;
  if(used.has(property))throw TypeError('Duplicate '+property);
  used.add(property);
  if(item.camera&&materials.includes(name)&&!args.length)state.material=name;
  else if(item.camera&&name==='view'&&args.length===2&&args.every(x=>Math.abs(x)<=360)){
   state.camera={azimuth:args[0]*Math.PI/180,elevation:args[1]*Math.PI/180};
  }else if(args.length===1&&Object.hasOwn(state.params,name)){
   const {min,max}=item.params[name];
   if(args[0]<min||args[0]>max)throw RangeError(name+' must be between '+min+' and '+max);
   state.params[name]=args[0];
  }else throw TypeError('Unsupported '+name+' for '+key);
 }
 return {kind:'gallery',key,state};
}

// Normalize the last bits of trigonometric coordinates across JS engines.
// Apply only to geometry, leaving glyphs, IDs, expressions and labels intact.
function stable(svg){
 return svg.replace(/ (?:x[12]?|y[12]?|cx|cy|r|points|d|transform)="[^"]*"/g,
  tag=>tag.replace(/-?\d+\.\d{9,}(?:e[+-]?\d+)?/gi,n=>String(+Number(n).toFixed(8))));
}
function paint(svg,theme){
 const dark=theme==='dark',ink=dark?'#ededed':'#202020',paper=dark?'#101010':'#fcfcfc';
 return svg.replace(/var\(--(ink|muted|figure-bg),[^)]+\)/g,(_,k)=>k==='ink'?ink:k==='muted'?(dark?'#a0a0a0':'#737373'):paper)
  .replace(/^<svg /,'<svg color="'+ink+'" ')
  .replace(/^<svg [^>]+>/,s=>{
   const [x,y,w,h]=s.match(/viewBox="([^"]+)"/)[1].split(' ');
   return s+'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+paper+'" stroke="none"/>';
  });
}
function originalRenderer(spec,theme,allowZoom){
 const {key,state}=spec,item=library.catalog[key];
 if(!engines.has(item.type))engines.set(item.type,library[item.type](tex=>library.math[tex]));
 const draw=engines.get(item.type);
 const {sweep,trace,flatMotion,flatTracks}=require('./original-motion.cjs');
 const work=Object.keys(state.params).length?sweep(item,state):null;
 const moving=!!work||item.type==='spatial'||flatMotion.has(key);
 const poster=values=>paint(stable(draw(item.id,values,theme)),theme);
 let motion;
 function render(format,phase=0,sampling=false){
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
  const observations=work?work.sample(phase):{...state};
  const animated=format==='animated-svg';
  if(animated&&!moving)throw TypeError('This original has no motion. Use static or interactive SVG.');
  let svg;
  if(animated&&work)svg=work.animate(poster);
  else if(!work&&moving&&(animated||sampling||phase>0)){
   if(!motion){
    const tracks=[];
    const base=poster({...state,tracks});
    const paths=item.type==='flat'?flatTracks(key,base):tracks.filter(t=>t.points.length>2||key==='orthogonal-projection');
    motion=trace(paths,base,theme==='dark'?'#ededed':'#202020');
   }
   const frame=motion(animated,phase);
   svg=frame.svg;
   observations.points=frame.points;
  }else svg=poster(observations);
  if(format==='interactive-svg')svg=require('./original-controls.cjs')(svg,library,item,state,theme,allowZoom,stable);
  return {svg,title:item.title,id:'gallery-'+key,observations};
 }
 return {seconds:moving?6:0,moving,render,sample:t=>render('static-svg',t,true)};
}
module.exports={parseOriginal,originalRenderer};
