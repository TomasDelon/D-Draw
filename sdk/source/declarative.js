// The only executable authoring path for a data-only curve study. The source
// compiler validates and normalizes every field before embedding the spec.
function registerCurveStudy(s,ranges){
 const [xmin,xmax]=s.viewport.x,[ymin,ymax]=s.viewport.y,frame=coordinateFrame(s.viewport),box=frame.bounds,project=frame.P;
 const unproject=p=>frame.inverse(p)[0];
 const fn=s.curve;
 function poly(c,x){let v=0;for(let i=c.length-1;i>=0;i--)v=v*x+c[i];return v}
 const coefficients=fn.coefficients,derived=coefficients?.slice(1).map((v,i)=>v*(i+1));
 const value=x=>fn.type==='polynomial'?poly(coefficients,x):fn.offset+fn.amplitude*Math[fn.type](fn.frequency*x+fn.phase);
 const slope=x=>fn.type==='polynomial'?poly(derived,x):fn.amplitude*fn.frequency*(fn.type==='sin'?Math.cos(fn.frequency*x+fn.phase):-Math.sin(fn.frequency*x+fn.phase));
 function secant(a,b){
  if(a===b)return slope(a);
  if(coefficients){let v=0;for(let k=1;k<coefficients.length;k++)for(let j=0;j<k;j++)v+=coefficients[k]*a**(k-1-j)*b**j;return v}
  const mid=fn.frequency*(a+b)/2+fn.phase,t=fn.frequency*(b-a)/2;
  return fn.amplitude*fn.frequency*(fn.type==='sin'?Math.cos(mid):-Math.sin(mid))*(t===0?1:Math.sin(t)/t);
 }
 function clipped(p,d,lo=-Infinity,hi=Infinity){
  for(const [i,a,b]of [[0,xmin,xmax],[1,ymin,ymax]]){
   if(Math.abs(d[i])<1e-12){if(p[i]<a||p[i]>b)return;continue}
   const q=(a-p[i])/d[i],r=(b-p[i])/d[i];lo=Math.max(lo,Math.min(q,r));hi=Math.min(hi,Math.max(q,r));if(lo>hi)return;
  }
  if(!Number.isFinite(lo)||!Number.isFinite(hi))return;
  return [project(p.map((v,i)=>v+lo*d[i])),project(p.map((v,i)=>v+hi*d[i]))];
 }
 // Join clipped curve segments into persistent polylines. No path is rebuilt
 // while a point moves, and the same projection is used for inverse dragging.
 const paths=[];
 for(let i=1;i<s.samples.length;i++){
  const a=s.samples[i-1],b=s.samples[i],seg=clipped(a,b.map((v,j)=>v-a[j]),0,1);if(!seg)continue;
  const prev=paths.at(-1);if(prev&&dist(prev.at(-1),seg[0])<1e-6)prev.push(seg[1]);else paths.push(seg);
 }
 const params=Object.fromEntries(s.points.map(p=>[p.id,p.x.initial]));
 ranges[s.id]=Object.fromEntries(s.readouts.map(r=>[r.id,[r.range]]));
 const visible=(k,auto)=>design?.[k]==='always'||(design?.[k]!=='never'&&auto);
 const ticks=(lo,hi)=>{const span=(hi-lo)/6,base=10**Math.floor(Math.log10(span)),step=[1,2,5,10].map(v=>v*base).find(v=>v>=span);return Array.from({length:Math.min(16,Math.floor(hi/step)-Math.ceil(lo/step)+1)},(_,i)=>(Math.ceil(lo/step)+i)*step)};
 const tickText=v=>String(+v.toFixed(5)).replace('-','−');
 const point=id=>s.points.find(p=>p.id===id);
 const labelOrder=[...s.points].sort((a,b)=>Number(b.fixed)-Number(a.fixed));
 add({id:s.id,title:s.title,group:'Custom',initial:params,presets:s.presets??[],spec:s,smoothSnap:true,
  observe(p){return {points:Object.fromEntries(s.points.map(q=>[q.id,[p[q.id],value(p[q.id])]])),slopes:Object.fromEntries(s.points.map(q=>[q.id,slope(p[q.id])])),
   secantSlopes:Object.fromEntries(s.constructions.flatMap((q,i)=>q.type==='secant'?[[i,secant(p[q.from],p[q.to])]]:[]))}},
  validate(p){for(const q of s.points)if(!Number.isFinite(p[q.id])||p[q.id]<q.x.min||p[q.id]>q.x.max)throw RangeError('Curve point outside domain: '+q.id)},
  staticDraw(g){
   const x0=clamp(0,xmin,xmax),y0=clamp(0,ymin,ymax);
   for(const x of ticks(xmin,xmax)){const p=project([x,y0]);if(visible('grid',true))g.line(project([x,ymin]),project([x,ymax]),'light',{w:.75});if(visible('ticks',true))g.text([p[0],box.bottom+16],tickText(x),'muted',{size:13,fixed:true})}
   for(const y of ticks(ymin,ymax)){const p=project([x0,y]);if(visible('grid',true))g.line(project([xmin,y]),project([xmax,y]),'light',{w:.75});if(visible('ticks',true))g.text([box.left-12,p[1]],tickText(y),'muted',{anchor:'end',size:13,fixed:true})}
   if(visible('axes',true)){g.line(project([xmin,y0]),project([xmax,y0]),'muted',{w:1.2});g.line(project([x0,ymin]),project([x0,ymax]),'muted',{w:1.2})}
   g.text([320,26],fn.label,fn.color,{size:21,italic:true,key:'curve',fixed:true,id:'curve-title'});
   for(const p of paths)g.poly(p,fn.color,{w:2.5,key:'curve'});
  },
  draw(p,g){
   const x=id=>p[id],at=id=>[x(id),value(x(id))],lines=[],fixedLines=[];
   const origin=project([clamp(0,xmin,xmax),clamp(0,ymin,ymax)]);
   for(const q of s.constructions){
    const a=at(q.at??q.from),m=q.type==='secant'?secant(x(q.from),x(q.to)):slope(a[0]),dir=q.type==='normal'?[-m,1]:[1,m];
    const segment=clipped(a,dir);if(segment){
     lines.push(segment);
     if(q.type==='secant'?point(q.from).fixed&&point(q.to).fixed:point(q.at).fixed)fixedLines.push(segment);
     g.line(...segment,q.color,{key:q.id,w:2.2,...(q.type==='normal'?{dash:'5 4'}:{})});
    }
    g.link(q.id,q.label,q.type==='normal'?'Perpendicular to the tangent':q.type==='secant'?'Line through the two points; derivative at coincidence':'Line with the exact derivative at the point');
    // The line may be inspected; it moves only through its mathematical point.
   }
   const labels=[];
   // A movable handle cannot displace a fixed label.
   for(const q of labelOrder){
    const a=at(q.id),P=project(a);g.dot(P,q.color,{r:4,key:q.id});
    const dx=P[0]>box.right-28?-16:16,dy=P[1]<box.top+25?18:-14;
    const half=Math.max(8,Array.from(q.label).length*5);
    // Retain the usual offset unless it covers the curve or another label.
    // Use the same deterministic placement for live and script-free artwork.
    const candidates=[[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy],[0,-24],[0,24],[-30,0],[30,0]];
    let pos,best=Infinity;
    for(const [u,v] of candidates){
     const X=P[0]+u,Y=P[1]+v;
     const clash=labels.some(([x,y,w])=>Math.abs(X-x)<half+w+3&&Math.abs(Y-y)<19);
     const outside=X-half<box.left-3||X+half>box.right+3||Y<box.top-3||Y>box.bottom+3;
     const nearCurve=[-half,0,half].some(d=>Math.abs(Y-project([0,value(unproject([X+d,Y]))])[1])<9);
     const nearLine=(q.fixed?fixedLines:lines).some(seg=>lineDistance([X,Y],...seg)<Math.max(11,half));
     const axis=visible('axes',true)&&(Math.abs(X-origin[0])<half+1||Math.abs(Y-origin[1])<10);
     const cost=8*clash+4*outside+Number(nearCurve)+Number(nearLine)+Number(axis);
     if(cost<best){best=cost;pos=[X,Y];if(!cost)break}
    }
    labels.push([...pos,half]);
    g.text(pos,q.label,q.color,{italic:true,size:17,key:q.id,follow:P,fixed:q.fixed,id:'point-'+q.id});
    g.link(q.id,'Point '+q.label,'Constrained to '+fn.label);
    if(!q.fixed)g.handle(q.id,P,'Move '+q.label+' along the curve',v=>({[q.id]:g.snap(clamp(unproject(v),q.x.min,q.x.max),q.snap,(xmax-xmin)*.012)}),{cursor:'ew-resize'});
   }
   g.link('curve',fn.label,'Fixed function graph');
   const terms=[];
   for(const r of s.readouts){
    const q=s.constructions[r.construction],v=r.kind==='x'?x(r.point):r.kind==='y'?value(x(r.point)):r.kind==='slope'?slope(x(r.point)):r.kind==='gap'?x(q.to)-x(q.from):secant(x(q.from),x(q.to));
    const tangent=r.kind==='slope'?s.constructions.find(q=>q.type==='tangent'&&q.at===r.point):null;
    const color=tangent?.color??(r.point?point(r.point).color:q.color),key=tangent?.id??r.key;
    // The fourth field carries its range and link alias. Numeric formatting
    // is fixed before rendering; no geometry is rounded to match the readout.
    if(terms.length)terms.push('  ·  ');terms.push([key,r.label+' ≈ '+g.f(v,r.decimals),color,[r.range]]);
   }
   if(terms.length)g.formula(...terms);
  }
 });
}
