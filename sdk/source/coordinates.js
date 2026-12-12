// Shared equal-scale coordinates, axes, ticks and vector appearance for data studies.
function coordinateFrame(viewport,{width=520,height=248,cx=320,cy=182}={}){
 const [xmin,xmax]=viewport.x,[ymin,ymax]=viewport.y,u=Math.min(width/(xmax-xmin),height/(ymax-ymin));
 const P=([x,y])=>[cx+(x-(xmin+xmax)/2)*u,cy-(y-(ymin+ymax)/2)*u];
 const inverse=([x,y])=>[(x-cx)/u+(xmin+xmax)/2,(cy-y)/u+(ymin+ymax)/2];
 const bounds={left:P([xmin,0])[0],right:P([xmax,0])[0],top:P([0,ymax])[1],bottom:P([0,ymin])[1]};
 function clip(a,b,lo=0,hi=1){const d=b.map((v,i)=>v-a[i]);for(const [i,l,h]of [[0,xmin,xmax],[1,ymin,ymax]]){if(Math.abs(d[i])<1e-12){if(a[i]<l||a[i]>h)return;continue}const q=(l-a[i])/d[i],r=(h-a[i])/d[i];lo=Math.max(lo,Math.min(q,r));hi=Math.min(hi,Math.max(q,r));if(lo>hi)return}if(!Number.isFinite(lo)||!Number.isFinite(hi))return;return [P(a.map((v,i)=>v+lo*d[i])),P(a.map((v,i)=>v+hi*d[i]))]}
 return {P,inverse,u,bounds,viewport,clip};
}
function configuredCoordinates(g,frame,auto){
 const {P,viewport:{x:[xmin,xmax],y:[ymin,ymax]},bounds}=frame;
 const show=(k,def)=>design?.[k]==='always'||(design?.[k]!=='never'&&def);
 const ticks=(lo,hi)=>{const span=(hi-lo)/6,base=10**Math.floor(Math.log10(span)),step=[1,2,5,10].map(v=>v*base).find(v=>v>=span);return Array.from({length:Math.min(16,Math.floor(hi/step)-Math.ceil(lo/step)+1)},(_,i)=>(Math.ceil(lo/step)+i)*step)};
 const label=v=>String(+v.toFixed(5)).replace('-','−');
 for(const x of ticks(xmin,xmax)){if(show('grid',auto))g.line(P([x,ymin]),P([x,ymax]),'grid',{w:.75});if(show('ticks',auto))g.text([P([x,0])[0],bounds.bottom+16],label(x),'muted',{size:12,fixed:true})}
 for(const y of ticks(ymin,ymax)){if(show('grid',auto))g.line(P([xmin,y]),P([xmax,y]),'grid',{w:.75});if(show('ticks',auto))g.text([bounds.left-12,P([0,y])[1]],label(y),'muted',{size:12,fixed:true,anchor:'end'})}
 if(show('axes',auto)){if(ymin<=0&&ymax>=0)g.line(P([xmin,0]),P([xmax,0]),'muted',{w:1.15});if(xmin<=0&&xmax>=0)g.line(P([0,ymin]),P([0,ymax]),'muted',{w:1.15})}
}
function configuredArrow(g,A,B,c,key,dash){
 const d=dist(A,B);if(d<1e-8)return;g.line(A,B,c,{w:2.2,key,dash});
 const style=design?.vectors.arrowhead??'open';if(style==='none'||d<5)return;
 const u=[(B[0]-A[0])/d,(B[1]-A[1])/d],n=[-u[1],u[0]],l=Math.min((design?.vectors.arrowSize??10)/g.zoom**.72,d*.42);
 const L=B.map((b,i)=>b-l*u[i]+l*.45*n[i]),R=B.map((b,i)=>b-l*u[i]-l*.45*n[i]);g.poly([L,B,R],c,{w:1.55,key,closed:style==='filled',fill:style==='filled'?c:'none'});
}
