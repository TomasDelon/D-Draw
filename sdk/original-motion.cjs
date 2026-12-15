// Sweep the first independent Workbench parameter. Start and end at the
// authored value, visit both bounds and reuse the same frames on the return.
function sweep(item,state){
 const key=Object.keys(state.params)[0];
 const {min,max}=item.params[key],value=state.params[key];
 const steps=36,start=value===min?0:value===max?steps:Math.max(1,Math.min(steps-1,Math.round(steps*(value-min)/(max-min))));
 const period=steps*2;
 function index(k){return steps-Math.abs(steps-(start+k)%period)}
 function at(i){
  const next=i===start?value:i<start?min+(value-min)*i/start:value+(max-value)*(i-start)/(steps-start);
  return {...state,params:{...state.params,[key]:+next.toFixed(9)}};
 }
 function animate(draw){
  const layers=new Set(),defs=[],frames=[];
  let header;
  for(let i=0;i<=steps;i++){
   const markup=draw({...at(i),layers});
   const cut=markup.indexOf('<defs>');
   if(cut<0)throw Error('Missing construction definitions');
   header=markup.slice(0,cut);
   const body=markup.slice(cut,-6)
    .replace(/( id="|url\(#)([\w-]+)/g,(_,prefix,id)=>prefix+'frame'+i+'-'+id)
    .replace(/<g data-static-layer="([^"]+)">([\s\S]*?)<\/g>/g,(_,name,paths)=>{
     if(!layers.has(name)){
      layers.add(name);
      defs.push('<g id="fixed'+defs.length+'">'+paths+'</g>');
     }
     return '<use xlink:href="#fixed'+[...layers].indexOf(name)+'"/>';
    });
   const times=[],values=[];
   for(let k=0;k<=period;k++){
    const current=index(k)===i?'inline':'none';
    if(current!==values.at(-1)||k===period){times.push(+(k/period).toFixed(7));values.push(current)}
   }
   frames.push(`<g display="${values[0]}"><animate attributeName="display" calcMode="discrete" dur="6s" repeatCount="indefinite" keyTimes="${times.join(';')}" values="${values.join(';')}"/>${body}</g>`);
  }
  return header.replace('<svg ','<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')+'<defs>'+defs.join('')+'</defs>'+frames.join('')+'</svg>';
 }
 return {animate,sample:phase=>at(index(Math.floor(period*phase)))};
}

module.exports={sweep};

// Trace the painted polylines. Synchronize function comparisons by abscissa.
const flatMotion=new Set(['diffraction','cycloid','beats','damped-wave','tangent','taylor','critical-points','fourier','newton','slope-field','phase-portrait','complex-plane','complex-square','roots-unity','eigenvectors','normal','normal-area','integral','matrix','ball']);
function flatTracks(id,svg){
 const tau=2*Math.PI;
 const sample=fn=>Array.from({length:181},(_,i)=>fn(i/180));
 const track=(fn,color='#ce934e')=>({color,points:sample(fn)});
 const ring=(x,y,w,h=w,sign=-1)=>track(t=>[x+w*Math.cos(t*tau),y+sign*h*Math.sin(t*tau)]);
 switch(id){
  case 'phase-portrait':return [.9,1.6,2.3].map(r=>ring(260,169,43*r,43*r,1));
  case 'roots-unity':return [ring(260,170,91)];
  case 'eigenvectors':return [ring(130,179,69),ring(372,179,104,26)];
  case 'ball':return [ring(171,141,75)];
  case 'complex-square':return [track(t=>[165,167-78*(2*t-1)]),track(t=>[394+48*(.25-(2*t-1)**2),167-48*(2*t-1)])];
  case 'matrix':return [0,1].map(shear=>track(t=>{
   const x=Math.min(1,4*t,4-4*t),y=Math.max(0,Math.min(1,4*t-1,4-4*t));
   return [96+262*shear+54*(Math.max(0,Math.min(x,3-4*t))+shear*y),194-54*y];
  }));
 }
 const paths=[];
 for(const m of svg.matchAll(/<path d="(M[0-9., LM-]{100,})"([^>]*)>/g)){
  if(m[2].includes('stroke="none"'))continue;
  const points=[...m[1].matchAll(/[ML](-?[.\d]+) (-?[.\d]+)/g)].map(p=>[+p[1],+p[2]]);
  if(points.length>2)paths.push({color:/ stroke="(#[0-9a-f]+)"/i.exec(m[2])?.[1]||'#ce934e',points});
 }
 if(!paths.length)throw Error('Missing gallery curve for '+id);
 if(!['taylor','tangent','slope-field'].includes(id))return paths.slice(0,1);
 const lo=Math.max(...paths.map(p=>p.points[0][0])),hi=Math.min(...paths.map(p=>p.points.at(-1)[0]));
 return paths.map(({points,color})=>track(t=>{
  const x=lo+t*(hi-lo);
  const i=Math.max(1,points.findIndex(p=>p[0]>=x-1e-8));
  const [a,b]=points[i-1],[u,v]=points[i];
  return [x,b+(v-b)*(x-a)/(u-a)];
 },color));
}

function trace(tracks,base,ink){
 const series=tracks.map(({points,color,clearance})=>{
  const coords=points.map(p=>p.map(x=>+x.toFixed(3)));
  if(Math.hypot(...coords[0].map((x,i)=>x-coords.at(-1)[i]))>.01||clearance&&Math.abs(clearance[0]-clearance.at(-1))>1e-8){
   coords.push(...coords.slice(0,-1).reverse());
   if(clearance)clearance.push(...clearance.slice(0,-1).reverse());
  }
  if(clearance&&clearance.some(x=>x<0)){
   const times=[0],states=[clearance[0]>=0?'visible':'hidden'];
   for(let i=1;i<clearance.length;i++){
    const a=clearance[i-1],b=clearance[i];
    if((a<0)===(b<0))continue;
    times.push((i-1+a/(a-b))/(clearance.length-1));
    states.push(b<0?'hidden':'visible');
   }
   if(times.at(-1)<1){times.push(1);states.push(states.at(-1))}
   return {coords,color,clearance,times,states};
  }
  return {coords,color};
 });
 return (animate,t)=>{
  const points=[];
  let markup='';
  for(const {coords,color,clearance,times,states} of series){
   const f=t*(coords.length-1),i=Math.min(Math.floor(f),coords.length-2);
   const p=coords[i].map((x,j)=>+(x+(coords[i+1][j]-x)*(f-i)).toFixed(3));
   const hidden=clearance&&clearance[i]+(clearance[i+1]-clearance[i])*(f-i)<0;
   points.push(hidden?null:p);
   const visibility=animate&&states?`<animate attributeName="visibility" calcMode="discrete" dur="6s" repeatCount="indefinite" keyTimes="${times.join(';')}" values="${states.join(';')}"/>`:'';
   const animation=animate?`<animateTransform attributeName="transform" type="translate" dur="6s" repeatCount="indefinite" values="${coords.map(p=>p.join(' ')).join(';')}"/>`:'';
   markup+=`<circle${hidden?' visibility="hidden"':''} r="4.1" stroke="${ink}" stroke-width="1.1" fill="${color}" transform="translate(${p.join(' ')})">${animation}${visibility}</circle>`;
  }
  return {svg:base.slice(0,-6)+markup+'</svg>',points};
 };
}
Object.assign(module.exports,{trace,flatTracks,flatMotion});
