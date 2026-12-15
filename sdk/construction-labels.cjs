// This code is installed only for drawings that declare a symbol.
function constructionSymbols(s,P,u,evaluate,initial){
 const targets=new Map([...s.points,...s.shapes].map(n=>[n.id,n]));
 const labels=s.symbols.map(label=>({...label,name:label.id,id:label.target,color:targets.get(label.target).color,...labelGlyphs(label.text)}));
 const replaced=new Set(labels.map(label=>label.target));
 const bounds=[6,18,634,342];
 function geometry({points,shapes},reveal,measure){
  const anchors=Object.create(null),marks=[];
  for(const n of s.points){
   if(!n.visible||!points[n.id])continue;
   const at=P(points[n.id]);
   anchors[n.id]=at;
   if(measure)marks.push({circle:[...at,3.3],dot:true});
  }
  for(const n of s.shapes){
   const path=shapes[n.id];
   if(!path||n.showWhen&&n.showWhen!==reveal)continue;
   if(n.type==='circle'){
    // BEGIN live marks
    if(n.through){
     const [x,y,radius]=path,r=radius*u;
     if(measure)marks.push({circle:[x,y,r]});
     anchors[n.id]=[x,y-r];
     continue;
    }
    // END live marks
    if(measure)marks.push({circle:[...path,n.radius*u]});
    anchors[n.id]=[path[0],path[1]-n.radius*u];
    continue;
   }
   if(measure){
    // BEGIN live marks
    if(n.type==='vector'&&design?.vectors.arrowhead!=='none'){
     const [a,b]=path,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
     if(length>=5){
      const k=Math.min(design?.vectors.arrowSize??10,length*.42)/length;
      for(const sign of [-.45,.45])marks.push({segment:[b,[b[0]-k*(dx+sign*dy),b[1]-k*(dy-sign*dx)]]});
     }
    }
    // END live marks
    for(let i=1;i<path.length;i++)marks.push({segment:[path[i-1],path[i]]});
    if(n.type==='polygon')marks.push({segment:[path.at(-1),path[0]]});
   }
   if(path.length===2)anchors[n.id]=path[0].map((x,i)=>(x+path[1][i])/2);
  }
  if(measure)for(const trace of s.traces||[]){
   const points=trace.samples.map(P);
   for(let i=1;i<points.length;i++)marks.push({segment:[points[i-1],points[i]]});
  }
  return {anchors,marks};
 }
 const frames=[];
 const sample=params=>frames.push(geometry(evaluate(params),params.reveal,true));
 sample(initial);
 const handles=s.points.filter(n=>n.type==='free');
 const steps=Math.max(2,Math.min(16,Math.floor(48/Math.max(1,handles.length))));
 for(const n of handles){
  const d=n.domain;
  const samples=Array.from({length:steps+1},(_,i)=>{
   const t=i/steps;
   if(d.type==='segment')return d.start.map((v,j)=>v+(d.end[j]-v)*t);
   if(d.type==='box')return [d.x[0]+(d.x[1]-d.x[0])*t,d.y[i%2]];
   const angle=d.type==='arc'?(d.start+(d.end-d.start)*t)*Math.PI/180:2*Math.PI*t;
   const radius=d.radius??(i%2?d.min:d.max);
   return [d.center[0]+radius*Math.cos(angle),d.center[1]+radius*Math.sin(angle)];
  });
  for(const [x,y] of samples)sample({...initial,[n.id+'X']:x,[n.id+'Y']:y});
 }
 const offsets=labelLayout(labels,frames,bounds,design?.typography.scale??1);
 function draw(g,state,reveal){
  const {anchors}=geometry(state,reveal);
  for(const label of labels){
   const anchor=anchors[label.target];
   if(!anchor)continue;
   const [dx,dy]=offsets[label.target],scale=(design?.typography.scale??1)/g.zoom**.65;
   const w=(label.width/2+2)*scale,h=(label.height/2+2)*scale;
   const x=g.clamp(anchor[0]+dx,bounds[0]+w,bounds[2]-w);
   const y=g.clamp(anchor[1]+dy,bounds[1]+h,bounds[3]-h);
   const {color}=label;
   label.glyphs.forEach((glyph,i)=>{
    const at=[x+glyph.x*scale,y+glyph.y*scale],key=label.target;
    if(glyph.rule){
     const half=glyph.width*scale/2;
     g.line([at[0]-half,at[1]],[at[0]+half,at[1]],color,{key,w:1});
    }else g.text(at,glyph.text,color,{key,id:'symbol-'+label.name+'-'+i,size:glyph.size,italic:true,fixed:true});
   });
  }
 }
 return {replaced,draw};
}

module.exports=constructionSymbols;
