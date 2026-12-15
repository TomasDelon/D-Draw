const spatial=require('./section-engine.cjs');
const {stable}=require('./scene-paint.cjs');

// The clock starts at the authored offset, visits the upper limit, then the lower.
function clock(spec,phase){
 if(phase===0||phase===1)return spec.h;
 const {lo,hi,h}=spec,half=(hi-lo)/2;
 const a=Math.acos(Math.max(-1,Math.min(1,(h-lo)/half-1)));
 return lo+half*(1+Math.cos(2*Math.PI*phase-a));
}

// A drawing reuses its surface across every height. Only the section and its
// orthogonal view change while the reader drags. No detached slider or toolbar.
function sectionView(spec,theme,draw,stable){
 const {normal:n,solid,linked}=spec;
 const {kind,R,r,size}=solid;
 const {sin,cos,hypot,abs,PI}=Math;
 const f=x=>+x.toFixed(5);
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const u=spec.axis,v=cross(n,u);
 const dark=theme==='dark';
 const paper=dark?'#101010':'#fcfcfc',gold=dark?'#efae61':'#a85b10',muted=dark?'#91b0c5':'#406581';
 const radius=kind==='torus'?R+r:R;
 const side=radius*1.1;
 const scale=167/Math.max(size,hypot(side,side,Math.max(abs(spec.lo),abs(spec.hi))));
 const center=206,flat=548,unitScale=120/radius;
 const width=linked?716:412;
 const model=draw(solid);
 let last,mesh;
 function surface(state){
  const key=[state.az,state.el,state.zoom].join();
  if(key!==last){
   const svg=stable(model(state.az,state.el,scale*state.zoom,dark));
   mesh=svg.slice(svg.indexOf('>')+1,-6).replace(/<title>.*?<\/title>/,'');
   last=key;
  }
  return mesh;
 }
 function camera(state){
  const {az:a,el:b}=state,k=scale*state.zoom;
  const eye=[cos(b)*cos(a),cos(b)*sin(a),sin(b)];
  const project=([x,y,z])=>[k*(y*cos(a)-x*sin(a)),k*((x*cos(a)+y*sin(a))*sin(b)-z*cos(b))];
  return {eye,project,k,normal:project(n)};
 }
 function views(state,current,frames){
  const {eye,project,k,normal}=camera(state);
  const timed=(key,get,transform=false,discrete=false)=>{
   if(!frames)return '';
   const values=frames.states.map(get);
   if(values.every(x=>x===values[0]))return '';
   return '<'+(transform?'animateTransform type="translate"':'animate')+' attributeName="'+key+'" dur="6s" repeatCount="indefinite" calcMode="'+(discrete?'discrete':'linear')+'" keyTimes="'+frames.times+'" values="'+values.join(';')+'"/>';
  };
  const attr=(key,get,discrete=false)=>timed(key,get,false,discrete);
  function node(tag,props,extra=''){
   const attrs=Object.entries(props);
   return '<'+tag+' '+attrs.map(([key,get])=>key+'="'+get(current)+'"').join(' ')+extra+'>'+
    attrs.map(([key,get])=>attr(key,get,key==='visibility')).join('')+'</'+tag+'>';
  }
  const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>u.map((e,i)=>side*(x*e+y*v[i])));
  const corners=points.map(p=>project(p).map(f).join(','));
  const translate=o=>normal.map(x=>f(x*o.height)).join(' ');
  const start='<g transform="translate('+translate(current)+')">'+timed('transform',translate,true);
  const edges=['',''];
  for(let i=0;i<4;i++){
   const j=(i+1)%4,a=dot(points[i],eye),b=dot(points[j],eye);
   // Each edge lies outside the solid. A visible/hidden switch at zero
   // depth occurs outside the silhouette, leaving the full border intact.
   if(a*b<0){
    const p=project(points[i].map((x,l)=>x+(points[j][l]-x)*a/(a-b))).map(f).join(',');
    edges[+(a>0)]+='M'+corners[i]+'L'+p;
    edges[+(b>0)]+='M'+p+'L'+corners[j];
   }else edges[+(a+b>=0)]+='M'+corners[i]+'L'+corners[j];
  }
  const patch=start+'<polygon data-plane="" points="'+corners.join(' ')+'" fill="'+gold+'" fill-opacity=".075" stroke="transparent" stroke-width="12" style="cursor:move"/>'+
   edges.map((d,i)=>d?'<path d="'+d+'" stroke="'+gold+'" opacity="'+(i?.88:.51)+'" stroke-width="1" pointer-events="none"/>':'').join('')+'</g>';
  function guides(){
   if(!spec.radius)return '';
   const foot=(o,i)=>f(normal[i]*o.height);
   const endpoint=(o,i)=>o.rim?f(project(o.rim)[i]):foot(o,i);
   const visible=o=>o.type==='circle'?'visible':'hidden';
   return '<g pointer-events="none" stroke-width="1.45">'+
    node('line',{x2:o=>foot(o,0),y2:o=>foot(o,1)},' data-foot="" stroke="'+muted+'"')+
    node('line',{visibility:visible,x2:o=>endpoint(o,0),y2:o=>endpoint(o,1)},' stroke="'+(dark?'#82b7e5':'#326397')+'"')+
    node('line',{visibility:visible,x1:o=>foot(o,0),y1:o=>foot(o,1),x2:o=>endpoint(o,0),y2:o=>endpoint(o,1)},' data-radius=""')+
    node('circle',{cx:o=>foot(o,0),cy:o=>foot(o,1)},' fill="'+gold+'" stroke="none" r="2.4"')+
    '<circle r="2.4" fill="'+muted+'" stroke="none"/></g>';
  }
  function marks(planar){
   const factor=planar?unitScale:k;
   let result='';
   if(kind==='helicoid'){
    const end=(o,i)=>{
     if(!o.endpoints)return [0,0];
     const [x,y]=o.endpoints[i];
     return planar?[x*unitScale,-y*unitScale]:project([x,y,0]);
    };
    const props={visibility:o=>o.endpoints?'visible':'hidden'};
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)props['xy'[j]+(i+1)]=o=>f(end(o,i)[j]);
    return node('line',props,' data-segment="" stroke-width="2.4"');
   }
   for(let i=0;i<(kind==='torus'?2:1);i++){
    const radial=o=>f((o.radii[i]??o.radii[0]??(kind==='torus'?R:0))*factor);
    const visible=o=>o.radii[i]>0?'visible':'hidden';
    if(planar){
     if(spec.radius)result+=node('line',{visibility:visible,x2:radial},' stroke-width="1.5"');
     result+=node('circle',{r:radial,visibility:visible},' data-ring="'+i+'" stroke-width="2.1"');
     if(spec.inverse)result+=node('circle',{r:radial,visibility:visible},' data-inverse="" stroke="transparent" stroke-width="18" style="cursor:grab"');
    }else{
     const angle=hypot(...normal)<1e-8?0:Math.atan2(normal[0],-normal[1])*180/PI;
     const ratio=abs(dot(n,eye));
     const props={visibility:visible,rx:radial,ry:o=>f(Math.max(.02,ratio*radial(o)))};
     result+=node('ellipse',props,' transform="rotate('+f(angle)+')" data-ring="'+i+'" stroke-width="2.15"');
    }
   }
   if(kind==='sphere')result+=node('circle',{visibility:o=>o.type==='point'?'visible':'hidden'},' r="3" fill="'+gold+'" stroke="none"');
   return result;
  }
  let right='';
  if(linked){
   const guide=kind==='sphere'?'<circle r="120"/>':kind==='helicoid'?'<circle r="120"/>':'<circle r="'+f(R*unitScale)+'"/>';
   right='<g transform="translate('+flat+' 180)" data-linked=""><g opacity=".46" stroke="'+muted+'" stroke-width=".8" stroke-dasharray="3 5">'+guide+'</g>'+
    '<path d="M-5 0H5 M0 -5V5" stroke="'+muted+'" stroke-width=".9"/>'+marks(true)+'</g>';
  }
  return '<g stroke="'+gold+'" fill="none" stroke-linecap="round"><svg width="412" height="360" overflow="hidden"><g transform="translate('+center+' 180)" data-section="">'+patch+start+
   '<g data-plane="" style="cursor:move">'+marks(false)+'</g></g>'+guides()+'</g></svg>'+right+'</g>';
 }
 return {surface,views,camera,flat,unitScale,center,width,paper};
}

function timeline(spec,solve){
 const {lo,hi,h,solid:{limit}}=spec;
 const angle=x=>Math.acos(Math.max(-1,Math.min(1,2*(x-lo)/(hi-lo)-1)));
 const keys=new Map();
 for(let i=0;i<=144;i++)keys.set(i/144,clock(spec,i/144));
 // Include contacts explicitly, plus neighbors to resolve square-root cusps.
 for(const x of [lo,hi,-limit,limit]){
  if(x<lo||x>hi)continue;
  for(const sign of [-1,1]){
   const t=((angle(h)+sign*angle(x))/(2*Math.PI)+1)%1;
   keys.set(t,x);
   for(const step of [1e-6,1e-5,.0001,.001,.003]){
    const q=t+sign*step;
    if(q>0&&q<1)keys.set(q,clock(spec,q));
    const p=t-sign*step;
    if(p>0&&p<1)keys.set(p,clock(spec,p));
   }
  }
 }
 keys.set(0,h);keys.set(1,h);
 const pairs=[...keys].sort(([a],[b])=>a-b);
 return {times:pairs.map(([t])=>t).join(';'),states:pairs.map(([,x])=>solve(spec,x))};
}
module.exports=function renderer(spec,theme,allowZoom,solve,priorPlayback){
 const sequence=require('./section-motion.cjs');
 const factory=spec.motion&&spec.solid.kind==='sphere'?sequence.sphere:spatial;
 const extra=spec.detail||spec.measure||spec.units;
 const {decorate,measured}=require('./section-detail.cjs');
 let create=sectionView,program=sectionView;
 function wrap(decorator){
  create=decorator(create);
  program='('+decorator+')('+program+')';
 }
 if(spec.detail||spec.measure)wrap(decorate);
 if(spec.units)wrap(measured);
 if(spec.bearing!==undefined)wrap(require('./section-marker.cjs').decorate);
 if(spec.symbols)wrap(require('./section-symbols.cjs').decorate);
 const view=create(spec,theme,factory(),stable);
 function layers(state,observations,frames){
  return ['<svg width="412" height="360" overflow="hidden"><g transform="translate(206 180)" data-body="">'+view.surface(state)+'</g></svg>',
   '<g data-views="">'+view.views(state,observations,frames)+'</g>'];
 }
 function render(format,phase=0){
  if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');
  const initial=spec.motion?sequence.at(spec,phase):{az:spec.az,el:spec.el,h:spec.h,zoom:1};
  const observations=solve(spec,spec.motion?initial.h:clock(spec,phase));
  if(spec.bearing!==undefined)initial.bearing=spec.bearing;
  if(spec.detail)initial.detailZoom=spec.detail;
  if(spec.motion||extra)observations.camera={azimuth:initial.az*180/Math.PI,elevation:initial.el*180/Math.PI};
  const live=format==='interactive-svg',motion=format==='animated-svg';
  const title='Plane section of a '+spec.solid.kind;
  const script=live?require('./section-controls.cjs')({spec,theme,initial,allowZoom},program,factory,stable,solve):'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+view.width+' 360" role="'+(live?'group':'img')+'"'+
   (live?' tabindex="0" style="touch-action:none;cursor:grab;user-select:none"':'')+'><title>'+title+'</title>'+
   (spec.symbols?require('./section-symbols.cjs').defs(spec):'')+
   '<rect width="100%" height="100%" fill="'+view.paper+'"/>'+
   (motion&&(spec.motion||extra)?sequence.animated(spec,t=>{
    const state=spec.motion?sequence.at(spec,t):{...initial,h:clock(spec,t)};
    return layers(state,solve(spec,state.h));
   },priorPlayback):layers(initial,observations,motion?timeline(spec,solve):null).join(''))+script+'</svg>';
  return {svg,observations,title,id:'section-'+spec.solid.kind};
 }
 return {loop:spec.motion?.loop??true,seconds:spec.motion?.seconds??6,moving:true,sample:t=>render('static-svg',t),render};
};
