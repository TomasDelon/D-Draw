import {parse,compile,derivative,format} from './symbolic.mjs';
import {contours,isosurface,parametricSurface,meshSection,integrateFlow,sublevel,circleIntersections,graphLayout} from './geometry.mjs';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const num=n=>Number(n.toFixed(2));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pointsOn=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const palette={dark:{ink:'#e6edf5',soft:'#a1b3c5',faint:'#657c94',accent:'#87d4d0',second:'#e7b789',bg:'#14202d'},light:{ink:'#203446',soft:'#496172',faint:'#778b99',accent:'#086e73',second:'#965123',bg:'#fafbf8'}};
const themeOf=o=>o.theme==='light'||o.dark===false?palette.light:palette.dark;
const DEFAULT={axes:false};
const TAU=Math.PI*2;
function niceBounds(points){
  if(!points.length)return [-3,3,-2,2];
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const [a,b,c,d]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
  const h=Math.max(b-a,.9)*.12,v=Math.max(d-c,.9)*.16;
  return [a-h,b+h,c-v,d+v];
}
const expressionCache=new Map(),meshCache=new Map();
function expr(s) {
  if(typeof s==='number')return ()=>s;
  if(!expressionCache.has(s)){
    if(expressionCache.size>360)expressionCache.clear();
    expressionCache.set(s,compile(parse(s)));
  }
  return expressionCache.get(s);
}
function size(value,fallback,max=100){const n=Number(value??fallback);if(!Number.isInteger(n)||n<2||n>max)throw Error('Sample count must be an integer between 2 and '+max);return n;}
function validatedBounds(box,len=4){
  if(!Array.isArray(box)||box.length!==len||box.some(n=>!Number.isFinite(n)))throw Error('Invalid bounds.');
  for(let i=0;i<len;i+=2)if(box[i]>=box[i+1])throw Error('Bounds must increase.');
  return box;
}
function setupPanel(panel,locals,diagnostics,styles,defaults,functions) {
  const marks=[],anchor=new Map(),circles=new Map(),points=[], seen=new Set();
  let mesh, current;
  const val=s=>expr(s)(locals), valPoint=p=>{
    if(typeof p==='string'){if(!anchor.has(p))throw Error('Unknown point '+p);return anchor.get(p);}
    if(!Array.isArray(p)||p.length!==2)throw Error('A point needs two coordinates or a semantic reference.');
    const q=p.map(val);if(!q.every(Number.isFinite))throw Error('Point is undefined at these parameter values.');return q;
  };
  const add=(kind,data,style={})=>marks.push({kind,id:current,...data,style:{...baseStyle,...style}});
  const samplePts=ps=>{if(!panel.bounds)for(const p of ps)if(p.every(Number.isFinite)&&points.length<12000)points.push(p);};
  const chain=(pts,style={})=>{samplePts(pts);add('path',{pts},style);};
  const dot=(at,style={})=>{samplePts([at]);add('dot',{at},style);};
  const label=(at,text,opts={})=>{if(text==null)return;samplePts([at]);add('label',{at,text:String(text),...opts});};
  const eField=(source)=>{
    const evaluate=expr(source), scope={...locals,x:0,y:0,z:0};
    return (x,y,z)=>{scope.x=x;scope.y=y;scope.z=z;return evaluate(scope);};
  };
  const baseBounds=panel.bounds?validatedBounds(panel.bounds):[-3,3,-2,2];
  let baseStyle={};
  if(!Array.isArray(panel.objects)||panel.objects.length>120)throw Error('Each panel needs an objects array, up to 120 entries.');
  for(const o of panel.objects){
    current=o.id||o.type;baseStyle={...defaults.style,...panel.style,...styles[o.class],...o.style};
    try{
      const formula=()=>{
        if(o.exprRef!=null){
          if(!own(functions,o.exprRef)||typeof functions[o.exprRef]!=='string')throw Error('Unknown named expression '+o.exprRef);
          return functions[o.exprRef];
        }
        return o.expr;
      };
      if(o.id){if(seen.has(o.id))throw Error('Duplicate object ID '+o.id);seen.add(o.id);}
      if(o.whenNonnegative!=null && val(o.whenNonnegative)<-1e-12)continue;
      const dom=(o.domain||[baseBounds[0],baseBounds[1]]).map(val);
      switch(o.type){
        case 'point':{
          const p=valPoint(o.at);anchor.set(current,p);dot(p);label(p,o.label,{tex:o.tex});break;
        }
        case 'midpoint':{
          const a=valPoint(o.a),b=valPoint(o.b),p=a.map((v,i)=>(v+b[i])/2);anchor.set(current,p);dot(p);label(p,o.label,{tex:o.tex});break;
        }
        case 'projection':case 'lineIntersection':{
          const a=valPoint(o.a),b=valPoint(o.b),u=[b[0]-a[0],b[1]-a[1]],len=u[0]**2+u[1]**2;
          if(len<1e-15)throw Error('The reference line requires distinct points.');
          let p;
          if(o.type==='projection'){
            const q=valPoint(o.point),t=((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1])/len;
            p=[a[0]+t*u[0],a[1]+t*u[1]];
          }else{
            const c=valPoint(o.c),d=valPoint(o.d),v=[d[0]-c[0],d[1]-c[1]],det=u[0]*v[1]-u[1]*v[0];
            if(Math.abs(det)<1e-10)throw Error('The lines have no unique intersection.');
            const t=((c[0]-a[0])*v[1]-(c[1]-a[1])*v[0])/det;p=[a[0]+t*u[0],a[1]+t*u[1]];
          }
          anchor.set(current,p);dot(p);label(p,o.label,{tex:o.tex});break;
        }
        case 'segment':case 'arrow':{
          const a=valPoint(o.a),b=valPoint(o.b);chain([a,b],{arrow:o.type==='arrow'});break;
        }
        case 'polyline':case 'polygon':{
          const ps=o.points.map(valPoint);chain(o.type==='polygon'?[...ps,ps[0]]:ps);break;
        }
        case 'circle':{
          const c=valPoint(o.center),r=val(o.radius);
          if(!(r>0))throw Error('Circle radius must be positive.');
          circles.set(current,{c,r});samplePts([[c[0]-r,c[1]-r],[c[0]+r,c[1]+r]]);
          add('circle',{c,r});break;
        }
        case 'diskBoolean':case 'circleIntersections':{
          const A=circles.get(o.a),B=circles.get(o.b);
          if(!A||!B)throw Error('The two circles must be declared before this construction.');
          if(o.type==='diskBoolean'){if(!['intersection','difference','union','xor'].includes(o.operation))throw Error('Unknown disk Boolean operation.');add('boolean',{A,B,operation:o.operation});}
          else {
            const hits=circleIntersections(A.c,A.r,B.c,B.r);
            if(!hits.length)diagnostics.push({level:'info',message:Math.hypot(A.c[0]-B.c[0],A.c[1]-B.c[1])<1e-9&&Math.abs(A.r-B.r)<1e-9?'Coincident circles have infinitely many common points.':'Circle boundaries have no common point.'});
            hits.forEach((p,i)=>{anchor.set((o.names||[])[i]||current+i,p);dot(p);label(p,(o.labels||[])[i]);});
          } break;
        }
        case 'label':label(valPoint(o.at),o.text,{tex:o.tex,fixed:o.fixed,offset:o.offset});break;
        case 'dimension':case 'brace':{
          const a=valPoint(o.a),b=valPoint(o.b);if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9)throw Error('A dimension requires two distinct points.');
          samplePts([a,b]);add(o.type,{a,b,dist:o.offset??19,text:o.text||num(Math.hypot(a[0]-b[0],a[1]-b[1])),tex:o.tex});break;
        }
        case 'angle':{const a=valPoint(o.a),c=valPoint(o.vertex),b=valPoint(o.b);if([a,b].some(p=>Math.hypot(p[0]-c[0],p[1]-c[1])<1e-8))throw Error('An angle needs two nonzero rays.');add('angle',{a,b,c,text:o.text,tex:o.tex,r:o.radius??24});break;}
        case 'function':case 'derivative':{
          const ast=parse(formula()),tree=o.type==='derivative'?derivative(ast):ast,f=compile(tree),[l,r]=dom;
          if(!(l<r))throw Error('Domain must increase.');
          if(o.type==='derivative')diagnostics.push({level:'info',message:'Symbolic derivative: '+format(tree)});
          const breaks=(o.breaks||[]).map(val).filter(v=>v>l&&v<r).sort((a,b)=>a-b);
          const cuts=[l,...new Set(breaks),r];
          const n=size(o.samples,220,1200),mag=(baseBounds[3]-baseBounds[2]);
          for(let i=1;i<cuts.length;i++){
            const delta=(cuts[i]-cuts[i-1])*1e-6;
            const a=cuts[i-1]+(i>1?delta:0),b=cuts[i]-(i+1<cuts.length?delta:0);
            const samples=pointsOn(a,b,n,x=>[x,f({...locals,x})]);let run=[];
            for(const p of samples){
              if(!p.every(Number.isFinite)){if(run.length>1)chain(run);run=[];continue;}
              if(run.length){const last=run.at(-1);if(Math.abs(p[1]-last[1])>2.2*mag){if(run.length>1)chain(run);run=[];}}
              run.push(p);
            }
            if(run.length>1)chain(run);
          }break;
        }
        case 'functionPoint':{
          let tree=parse(formula());
          if(!Number.isInteger(o.order??0)||(o.order??0)<0||(o.order??0)>3)throw Error('A function point supports derivative orders 0 to 3.');
          for(let i=0;i<(o.order??0);i++)tree=derivative(tree);
          const x=val(o.at),y=compile(tree)({...locals,x});if(!Number.isFinite(y))throw Error('The function point is undefined.');
          const p=[x,y];anchor.set(current,p);dot(p);label(p,o.label,{tex:o.tex});break;
        }
        case 'tangent':{
          const tree=parse(formula()),x=val(o.at), y=compile(tree)({...locals,x}),m=compile(derivative(tree))({...locals,x});
          if(!Number.isFinite(y)||!Number.isFinite(m))throw Error('Undefined tangent.');
          chain(dom.map(t=>[t,y+m*(t-x)]));dot([x,y]);label([x,y],o.label,{tex:o.tex});break;
        }
        case 'polar':case 'parametric':{
          const n=size(o.samples,320,1600),f=expr(o.type==='polar'?o.r:o.x),g=o.type==='parametric'&&expr(o.y);
          let run=[];for(const t of pointsOn(dom[0],dom[1],n,t=>t)){
            const env={...locals,t},p=o.type==='polar'?[f(env)*Math.cos(t),f(env)*Math.sin(t)]:[f(env),g(env)];
            if(!p.every(Number.isFinite)){if(run.length>1)chain(run);run=[];}else run.push(p);
          }
          if(run.length>1)chain(run);break;
        }
        case 'implicit':case 'contours':case 'slice':{
          const f=eField(o.expr),z=o.type==='slice'?val(o.z):0;
          const levels=(o.levels||[o.level??0]).map(val), box=validatedBounds(o.bounds||baseBounds);
          if(levels.length>30)throw Error('Use at most 30 contour levels.');
          const paths=contours((x,y)=>f(x,y,z),box,levels,size(o.samples,38,120));
          paths.forEach((segments,i)=>{
            add('segments',{segments},{...((o.levelStyles||[])[i]||{})});if(segments.length)samplePts(segments.flat());
          });break;
        }
        case 'region':{
          const fs=(o.fields||[o.expr]).map(eField),box=validatedBounds(o.bounds||baseBounds),operation=o.operation||'intersection';
          if(!fs.length||fs.length>8||!['union','intersection','difference','xor'].includes(operation))throw Error('Region operations accept 1–8 fields with union, intersection, difference, or xor.');
          if((operation==='difference'||operation==='xor')&&fs.length!==2)throw Error('Difference and xor require exactly two fields.');
          const f=(x,y)=>{const s=fs.map(g=>g(x,y,0));switch(operation){
            case 'difference':return Math.max(s[0],-s[1]);case 'xor':return Math.min(Math.max(s[0],-s[1]),Math.max(-s[0],s[1]));
            case 'union':return Math.min(...s);default:return Math.max(...s);
          }};
          const polys=sublevel(f,box,size(o.samples,36,100));for(const poly of polys)samplePts(poly);add('region',{polys});break;
        }
        case 'trajectory':{
          const U=expr(o.u),V=expr(o.v),box=validatedBounds(o.bounds||baseBounds),duration=val(o.duration??7),n=size(o.steps,220,1500);
          const f=(x,y)=>{const env={...locals,x,y};return [U(env),V(env)];};
          if(!Array.isArray(o.seeds)||o.seeds.length>30||!Number.isFinite(duration))throw Error('Provide up to 30 seeds and a finite integration time.');
          for(const seed of o.seeds){
            const start=valPoint(seed),forward=integrateFlow(f,start,duration/n,n,box);
            const initial=o.bothDirections?integrateFlow(f,start,-duration/n,n,box).slice(1).reverse():[];
            const pts=[...initial,...forward];if(pts.length>1)chain(pts);if(o.showSeeds)dot(start);
          }break;
        }
        case 'field':{
          const U=expr(o.u),V=expr(o.v),n=size(o.density,12,32),[x0,x1,y0,y1]=validatedBounds(o.bounds||baseBounds);
          const pitch=(x1-x0)/n;const ny=Math.max(1,Math.round((y1-y0)/pitch));
          if(ny>120)throw Error('Vector field bounds are too narrow for this density.');
          for(let i=0;i<n;i++)for(let j=0;j<ny;j++){
            const x=x0+(i+.5)*pitch,y=y0+(j+.5)*(y1-y0)/ny,e={...locals,x,y},u=U(e),v=V(e),len=Math.hypot(u,v);
            if(!Number.isFinite(len)||len<1e-8)continue;
            const factor=.7*Math.min(pitch,(y1-y0)/ny)*(o.normalize===false?1/Math.max(1,val(o.scale??1)):1/len);
            chain([[x-u*factor*.5,y-v*factor*.5],[x+u*factor*.5,y+v*factor*.5]],{arrow:true});
          }break;
        }
        case 'isosurface':{
          const bounds=validatedBounds(o.bounds||[-1.6,1.6,-1.6,1.6,-1.6,1.6],6);
          const variables=String(o.expr).match(/[A-Za-z_][A-Za-z0-9_]*/g)||[];
          const key=JSON.stringify([o.expr,bounds,val(o.level??0),o.samples,variables.filter(k=>own(locals,k)).map(k=>locals[k])]);
          if(!meshCache.has(key)){
            if(meshCache.size>12)meshCache.clear();
            meshCache.set(key,isosurface(eField(o.expr),bounds,val(o.level??0),size(o.samples,13,30)));
          }
          mesh=meshCache.get(key);
          if(!mesh.indices.length){diagnostics.push({level:'warning',message:'No isosurface at this level inside the sample box.'});break;}
          add('mesh',{mesh,yaw:val(o.yaw??.65),pitch:val(o.pitch??.45),section:o.section==null?null:val(o.section),sectionField:eField(o.expr),sectionRadii:o.sectionRadii?.map(val).filter(Number.isFinite),sectionBounds:bounds,level:val(o.level??0),closed:o.closed});break;
        }
        case 'parametricSurface':{
          const u=validatedBounds((o.u||[-1,1]).map(val),2),v=validatedBounds((o.v||[-1,1]).map(val),2);
          const fx=expr(o.x),fy=expr(o.y),fz=expr(o.z),n=size(o.samples,20,48);
          const vars=[o.x,o.y,o.z].join(' ').match(/[A-Za-z_][A-Za-z0-9_]*/g)||[];
          const key=JSON.stringify(['parametric',o.x,o.y,o.z,u,v,n,vars.filter(k=>own(locals,k)).map(k=>locals[k])]);
          if(!meshCache.has(key)){
            if(meshCache.size>12)meshCache.clear();
            const scope={...locals,u:0,v:0};
            meshCache.set(key,parametricSurface((u,v)=>{scope.u=u;scope.v=v;return [fx(scope),fy(scope),fz(scope)];},u,v,n,n));
          }
          mesh=meshCache.get(key);
          if(!mesh.indices.length){diagnostics.push({level:'warning',message:'The parameterization has no finite triangles.'});break;}
          add('mesh',{mesh,yaw:val(o.yaw??.65),pitch:val(o.pitch??.45),section:o.section==null?null:val(o.section),closed:o.closed});break;
        }
        case 'graph':{
          const ids=o.nodes,edges=o.edges||[];if(edges.length>300)throw Error('Use at most 300 edges.');
          const at=graphLayout(ids,edges,o.layout,o.initial||o.root||ids[0]);samplePts([...at.values()]);
          at.forEach((p,id)=>anchor.set(id,p));add('graph',{at,edges,nodes:ids,initial:o.initial,accept:o.accept||[],directed:o.directed!==false,labels:o.labels||{},selected:o.selected||[]});break;
        }
        default:throw Error('Unknown object type '+o.type);
      }
    }catch(e){diagnostics.push({level:'error',message:current+': '+e.message});}
  }
  for(const m of marks.filter(m=>m.kind==='mesh')){
    m.sectionPaths=sectionPolylines(m);
    const sectionLines=[];
    for(const p of m.sectionPaths)for(let i=1;i<p.length;i++)sectionLines.push(...p[i-1],...p[i]);
    mesh={...m.mesh,sectionLines};
  }
  return {marks,mesh,bounds:panel.bounds||niceBounds(points)};
}
function sectionPolylines(m){
  if(m.section==null)return [];
  if(m.sectionRadii)return m.sectionRadii.filter((r,i,all)=>i===0||Math.abs(r-all[i-1])>1e-9).map(r=>pointsOn(0,TAU,120,a=>[r*Math.cos(a),r*Math.sin(a),m.section]));
  if(m.sectionField)return contours((x,y)=>m.sectionField(x,y,m.section),m.sectionBounds.slice(0,4),[m.level],36)[0].map(seg=>seg.map(([x,y])=>[x,y,m.section]));
  return meshSection(m.mesh,m.section);
}
// Cache only the immutable projected surface. Section curves depend on the current parameter.
const projectedSurfaces=new WeakMap();
let nextLayerId=0;
function projectSurface(m,frame,col,color,head){
  const {x,y,w,h}=frame;
  const key=JSON.stringify([x,y,w,h,head,m.yaw,m.pitch,!!m.closed,m.section!=null,color,col.bg]);
  let entries=projectedSurfaces.get(m.mesh);
  if(!entries){entries=new Map();projectedSurfaces.set(m.mesh,entries);}
  if(entries.has(key))return entries.get(key);
  const {positions,indices}=m.mesh, projected=[], cs=Math.cos(m.yaw),ss=Math.sin(m.yaw),cp=Math.cos(m.pitch),sp=Math.sin(m.pitch);
  const rotate=([a,b,c])=>[a*cs-b*ss,-(c*cp-(a*ss+b*cs)*sp),(a*ss+b*cs)*cp+c*sp];
  for(let i=0;i<positions.length;i+=3)projected.push(rotate(positions.slice(i,i+3)));
  const extent=niceBounds(projected),ux=(w-40)/(extent[1]-extent[0]),uy=(h-head-15)/(extent[3]-extent[2]),unit=Math.min(ux,uy);
  const screen=p=>[x+w/2+(p[0]-(extent[0]+extent[1])/2)*unit,y+head+(h-head)/2+(p[1]-(extent[2]+extent[3])/2)*unit];
  const faces=[];
  for(let i=0;i<indices.length;i+=3){
    const p=indices.slice(i,i+3).map(k=>projected[k]),[a,b,c]=p;
    const ab=b.map((v,j)=>v-a[j]),ac=c.map((v,j)=>v-a[j]);
    const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
    if(m.closed&&nz<=0)continue;
    const light=clamp((-.25*nx-.6*ny+.6*nz)/(Math.hypot(nx,ny,nz)||1),-1,1);
    const projectedFace=p.map(v=>[...screen(v),v[2]]);
    faces.push({z:(a[2]+b[2]+c[2])/3,d:projectedFace.map((q,i)=>(i?'L':'M')+num(q[0])+' '+num(q[1])).join('')+'Z',light,points:projectedFace});
  }
  faces.sort((a,b)=>a.z-b.z);
  const bcol=col.bg,blend=(t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*t+parseInt(bcol.slice(i,i+2),16)*(1-t)).toString(16).padStart(2,'0')).join('');
  let surface='';
  for(const f of faces){const ink=blend(.55+.27*f.light);surface+='<path d="'+f.d+'" fill="'+ink+'" stroke="'+ink+'" stroke-width="1.05"/>';}
  const stride=2,gw=Math.ceil(w/stride)+2,gh=Math.ceil(h/stride)+2;
  const depth=m.section==null?null:new Float32Array(gw*gh).fill(-Infinity);
  if(depth){
    for(const face of faces){
      const [a,b,c]=face.points,dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
      if(Math.abs(det)<1e-8)continue;
      const gx=q=>clamp(Math.floor((q-x)/stride),0,gw-1),gy=q=>clamp(Math.floor((q-y)/stride),0,gh-1);
      const xmin=gx(Math.min(a[0],b[0],c[0])),xmax=gx(Math.max(a[0],b[0],c[0]));
      const ymin=gy(Math.min(a[1],b[1],c[1])),ymax=gy(Math.max(a[1],b[1],c[1]));
      for(let j=ymin;j<=ymax;j++)for(let i=xmin;i<=xmax;i++){
        const vx=x+(i+.5)*stride-a[0],vy=y+(j+.5)*stride-a[1],u=(vx*ey-vy*ex)/det,v=(dx*vy-dy*vx)/det;
        if(u<0||v<0||u+v>1)continue;
        const at=j*gw+i;depth[at]=Math.max(depth[at],a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
      }
    }
  }
  function inFront(p,z){
    const gx=(p[0]-x)/stride-.5,gy=(p[1]-y)/stride-.5;
    const i=Math.floor(gx),j=Math.floor(gy),dx=gx-i,dy=gy-j;
    let weighted=0,sum=0;
    for(let b=0;b<2;b++)for(let a=0;a<2;a++){
      const u=i+a,v=j+b;if(u<0||u>=gw||v<0||v>=gh)continue;
      const d=depth[v*gw+u];if(!Number.isFinite(d))continue;
      const weight=(a?dx:1-dx)*(b?dy:1-dy);sum+=weight;weighted+=weight*d;
    }
    return sum < .01 ? .05 : z-weighted/sum+.05;
  }
  const entry={key:'surface-'+(++nextLayerId),surface,rotate,screen,inFront};
  // Keep both desktop and phone views without retaining every intermediate resize.
  if(entries.size>=4)entries.delete(entries.keys().next().value);
  entries.set(key,entry);
  return entry;
}
function renderPanel(panel,model,frame,col,prefix,options,diagnostics) {
  const {x,y,w,h}=frame,debug=!!options.debug,head=panel.title?29:5,pad=panel.axes?31:23;
  const [x0,x1,y0,y1]=model.bounds;
  const unit=Math.min((w-2*pad)/(x1-x0),(h-head-2*pad)/(y1-y0));
  const to=([a,b])=>[x+w/2+(a-(x0+x1)/2)*unit,y+head+(h-head)/2-(b-(y0+y1)/2)*unit];
  const inner=[x+3,y+head,x+w-3,y+h-3];
  const rgb=v=>col[v]||(/^#[0-9a-f]{3,8}$/i.test(v)?v:col.ink);
  const commands=p=>p.map((q,i)=>(i?'L':'M')+num(q[0])+' '+num(q[1])).join('');
  const path=(d,attrs='')=>'<path d="'+d+'" '+attrs+'/>';
  const line=(a,b,attrs='')=>path(commands([a,b]),attrs);
  const circle=(p,r,attrs='')=>'<circle cx="'+num(p[0])+'" cy="'+num(p[1])+'" r="'+num(r)+'" '+attrs+'/>';
  const text=(p,t,attrs='',tex)=>'<text x="'+num(p[0])+'" y="'+num(p[1])+'" stroke="none" '+attrs+(tex?' data-tex="'+esc(tex)+'"':'')+'>'+esc(t)+'</text>';
  const clips='<clipPath id="'+prefix+'clip"><rect x="'+inner[0]+'" y="'+inner[1]+'" width="'+(inner[2]-inner[0])+'" height="'+(inner[3]-inner[1])+'"/></clipPath>';
  let result='<defs>'+clips+'</defs>', geometry='',labels='',extraDefs='', counter=0;
  const boxes=[],pending=[],obstacles=[],clipped=new Set(),overlap=new Set(),overflow=new Set();
  let guides='';
  const debugRect=(b,color,dash='')=>'<rect x="'+num(b[0])+'" y="'+num(b[1])+'" width="'+num(b[2]-b[0])+'" height="'+num(b[3]-b[1])+'" fill="none" stroke="'+color+'" stroke-width=".9" '+dash+'/>';
  const out=p=>p[0]<inner[0]||p[0]>inner[2]||p[1]<inner[1]||p[1]>inner[3];
  const arrow=(a,b,len=5)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.1)return '';
    const ux=dx/l,uy=dy/l,s=Math.min(len,l*.4);
    return path(commands([[b[0]-s*ux-.45*s*uy,b[1]-s*uy+.45*s*ux],b,[b[0]-s*ux+.45*s*uy,b[1]-s*uy-.45*s*ux]]));
  };
  function strokes(style){
    const ink=rgb(style.color||'ink'), fill=style.fill?rgb(style.fill):'none';
    return 'stroke="'+ink+'" fill="'+fill+'" stroke-width="'+clamp(Number(style.width??1.7)||1.7,.2,8)+'" opacity="'+clamp(Number(style.opacity??1),0,1)+'"'+(style.fill?' fill-opacity="'+clamp(Number(style.fillOpacity??.16),0,1)+'"':'')+(style.dash?' stroke-dasharray="5 5"':'');
  }
  if(panel.title)result+=text([x+14,y+18],panel.title,'fill="'+col.soft+'" font-size="12" font-weight="600"');
  if(panel.axes){
    const [lo,hi]=[to([x0,y0]),to([x1,y1])],origin=to([0,0]),xAxis=y0<=0&&y1>=0,yAxis=x0<=0&&x1>=0;
    const niceStep=span=>{const guess=span/5,power=10**Math.floor(Math.log10(guess)),v=guess/power;return (v<1.5?1:v<3?2:v<7?5:10)*power;};
    for(const [isX,start,end] of [[true,x0,x1],[false,y0,y1]]){
      if(isX&&!xAxis||!isX&&!yAxis)continue;
      const st=niceStep(end-start);
      for(let i=Math.ceil(start/st);i<=Math.floor(end/st);i++){
        const v=i*st;if(Math.abs(v)<1e-9)continue;
        const [px,py]=to(isX?[v,0]:[0,v]);
        geometry+=line(isX?[px,py-2.6]:[px-2.6,py],isX?[px,py+2.6]:[px+2.6,py],'stroke="'+col.faint+'"');
        geometry+=text(isX?[px,py+15]:[px-6,py+4],num(v),'fill="'+col.soft+'" text-anchor="'+(isX?'middle':'end')+'" font-size="10"');
      }
    }
    if(xAxis)geometry+=line([lo[0],origin[1]],[hi[0],origin[1]],'stroke="'+col.faint+'"');
    if(yAxis)geometry+=line([origin[0],lo[1]],[origin[0],hi[1]],'stroke="'+col.faint+'"');
  }
  for(const mark of model.marks){
    const m=mark,st=m.style;
    const active=options.highlight||options.focus||'',faded=active&&active!==m.id;
    let s='';
    const queue=(at,t,opts={})=>{if(t!=null)pending.push({at,t:String(t),color:rgb(st.color||'ink'),id:m.id,faded,...opts});};
    switch(m.kind){
      case 'path':{
        let start=true,d='';
        for(const p of m.pts){
          const q=to(p);if(out(q))clipped.add(m.id);if(q.some(v=>!Number.isFinite(v)||Math.abs(v)>1e7)){start=true;continue;}
          d+=(start?'M':'L')+num(q[0])+' '+num(q[1]);start=false;
        }
        s=path(d);if(st.arrow&&m.pts.length>1)s+=arrow(to(m.pts.at(-2)),to(m.pts.at(-1)));break;
      }
      case 'region':s=path(m.polys.map(poly=>commands(poly.map(to))+'Z').join(''),'stroke="none" fill="'+rgb(st.fill||st.color||'accent')+'" fill-opacity="'+Number(st.fillOpacity??.38)+'"');break;
      case 'segments':s=path(m.segments.map(ps=>{const qs=ps.map(to);if(qs.some(out))clipped.add(m.id);return commands(qs);}).join(''));break;
      case 'dot':{const q=to(m.at);s=circle(q,st.radius||3.6,'fill="'+rgb(st.color||'ink')+'"');obstacles.push([q[0]-4,q[1]-4,q[0]+4,q[1]+4]);break;}
      case 'circle':{const q=to(m.c),r=m.r*unit;if(out([q[0]-r,q[1]-r])||out([q[0]+r,q[1]+r]))clipped.add(m.id);s=circle(q,r);break;}
      case 'label':queue(to(m.at),m.text,{tex:m.tex,fixed:m.fixed,offset:m.offset});break;
      case 'boolean':{
        const id=prefix+'mask'+counter++,a=to(m.A.c),b=to(m.B.c),r=m.A.r*unit,t=m.B.r*unit;
        const circ=(c,r,f)=>circle(c,r,'fill="'+f+'" stroke="none"');
        const A=circ(a,r,'white'),B=circ(b,t,'white'),b0=circ(b,t,'black'),a0=circ(a,r,'black');
        const base='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="black"/>';
        const mask=(s,id)=>'<mask id="'+id+'" maskUnits="userSpaceOnUse" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'">'+base+s+'</mask>';
        const fill=(id)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+rgb(st.color||'accent')+'" stroke="none" opacity=".42" mask="url(#'+id+')"/>';
        if(m.operation==='intersection'){extraDefs+=mask(A,id);s=circle(b,t,'mask="url(#'+id+')" stroke="none" fill="'+rgb(st.color||'accent')+'" opacity=".42"');}
        else if(m.operation==='union'){extraDefs+=mask(A+B,id);s=fill(id);}
        else {extraDefs+=mask(A+b0,id);s=fill(id);if(m.operation==='xor'){extraDefs+=mask(B+a0,id+'b');s+=fill(id+'b');}}
        break;
      }
      case 'dimension':case 'brace':{
        const a=to(m.a),b=to(m.b),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],normal=[-u[1],u[0]];
        const p=(t,n)=>[a[0]+t*dx+n*normal[0],a[1]+t*dy+n*normal[1]],d=m.dist;
        if(m.kind==='dimension'){
          s=line(p(0,d),p(1,d))+line(p(0,d-4),p(0,d+4))+line(p(1,d-4),p(1,d+4));
        }else {
          const q=p=>p.map(num).join(' '),sg=Math.sign(d)||1;
          s=path('M'+q(p(0,d-5*sg))+'Q'+q(p(0,d))+' '+q(p(.12,d))+'L'+q(p(.41,d))+'Q'+q(p(.49,d))+' '+q(p(.5,d+5*sg))+'Q'+q(p(.51,d))+' '+q(p(.59,d))+'L'+q(p(.88,d))+'Q'+q(p(1,d))+' '+q(p(1,d-5*sg)));
        }
        queue(p(.5,d+15*(Math.sign(d)||1)),m.text,{tex:m.tex,fixed:true});break;
      }
      case 'angle':{
        const a=to(m.a),c=to(m.c),b=to(m.b),theta=Math.atan2(a[1]-c[1],a[0]-c[0]),end=Math.atan2(b[1]-c[1],b[0]-c[0]);
        let sweep=(end-theta+3*Math.PI)%TAU-Math.PI;
        const polar=(r,t)=>[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)];
        s=path(commands(pointsOn(0,1,26,f=>polar(m.r,theta+sweep*f))));
        queue(polar(m.r+14,theta+sweep/2),m.text||num(Math.abs(sweep)*180/Math.PI)+'°',{fixed:true,tex:m.tex});break;
      }
      case 'graph':{
        const nodes=new Map([...m.at].map(([n,p])=>[n,to(p)])),r=14;
        const gs='stroke="'+col.soft+'" stroke-width="1.35"';
        for(const [a,b,lab] of m.edges){
          const p=nodes.get(a),q=nodes.get(b);
          if(a===b){
            const u=[p[0]+r*.66,p[1]-r*.75],v=[p[0]-r*.66,p[1]-r*.75],c1=[p[0]+r*1.65,p[1]-r*2.65],c2=[p[0]-r*1.65,p[1]-r*2.65];
            s+=path('M'+u.map(num).join(' ')+' C'+[c1,c2,v].map(c=>c.map(num).join(' ')).join(' '),gs);
            if(m.directed)s+=arrow(c2,v,5);queue([p[0],p[1]-r*2.45],lab,{fixed:true});continue;
          }
          const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
          const bend=m.edges.some(([i,j])=>i===b&&j===a)?Math.min(l*.2,26):0;
          const c=[(p[0]+q[0])/2+nx*bend,(p[1]+q[1])/2+ny*bend];
          const toward=(p,c)=>{const d=Math.hypot(c[0]-p[0],c[1]-p[1]);return [p[0]+r*(c[0]-p[0])/d,p[1]+r*(c[1]-p[1])/d];};
          const u=toward(p,c),v=toward(q,c);
          s+=path('M'+u.map(num).join(' ')+'Q'+[c,v].map(q=>q.map(num).join(' ')).join(' '),gs);
          if(m.directed)s+=arrow(c,v);queue([c[0]+nx*7,c[1]+ny*7],lab,{fixed:true});
        }
        if(m.initial){
          const p=nodes.get(m.initial),a=[p[0]-r-18,p[1]],b=[p[0]-r,p[1]];s+=line(a,b)+arrow(a,b);
        }
        for(const [id,p] of nodes){
          const selected=m.selected.includes(id),stroke=selected?col.accent:col.ink;
          s+=circle(p,r,'fill="'+col.bg+'" stroke="'+stroke+'" stroke-width="'+(selected?2.2:1.4)+'"');
          if(m.accept.includes(id))s+=circle(p,r-3.4,'fill="none" stroke="'+stroke+'" stroke-width="1"');
          s+=text([p[0],p[1]+4],m.labels[id]||id,'fill="'+stroke+'" text-anchor="middle" font-size="12"');
        }break;
      }
      case 'mesh':{
        const {surface,rotate,screen,inFront,key}=projectSurface(m,frame,col,rgb(st.color||'accent'),head);
        options.nextLayers.add(key);
        const layer=options.staticLayers?.has(key)?'':surface;
        s+=options.staticLayers?'<g data-static-layer="'+key+'">'+layer+'</g>':layer;
        if(m.section!=null){
          const plane=m.sectionPaths;
          const visible=[],hidden=[];
          for(const curve of plane){
            let last,mode=null,run=[];
            const flush=()=>{if(run.length>1)(mode?visible:hidden).push(commands(run));};
            for(const p of curve){
              const p3=rotate(p),p2=screen(p3);
              const distance=inFront(p2,p3[2]);
              if(last){
                if((distance>=0)!==(last.distance>=0)){
                  const f=last.distance/(last.distance-distance);
                  const cut=last.q.map((v,i)=>v+f*(p2[i]-v));
                  run.push(cut);flush();run=[cut];
                }
                mode=distance>=0;run.push(p2);
              }else{mode=distance>=0;run=[p2];}
              last={q:p2,distance};
            }
            flush();
          }
          s+=path(hidden.join(''),'fill="none" stroke="'+col.second+'" stroke-opacity=".63" stroke-width="1.4" stroke-dasharray="3 4"');
          s+=path(visible.join(''),'fill="none" stroke="'+col.second+'" stroke-width="2"');
        }break;
      }
    }
    if(s)geometry+='<g data-object="'+esc(m.id)+'" '+strokes(st)+(faded?' style="opacity:.19"':'')+'>'+s+'</g>';
  }
  const hit=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  for(const m of pending.sort((a,b)=>Number(!!b.fixed)-Number(!!a.fixed))){
    const [cx,cy]=m.at,fs=13,width=Math.max(9,String(m.t).length*7.5);
    const dirs=m.offset?[m.offset]:m.fixed?[[0,0]]:[[10,-9],[10,15],[-width-10,-9],[-width-10,15],[-width/2,-14],[-width/2,22]];
    let best,score=Infinity;
    for(const [dx,dy] of dirs){
      const xx=cx+dx-(m.fixed?width/2:0), yy=cy+dy,box=[xx-2,yy-fs,xx+width+2,yy+3];
      const v=[...boxes,...obstacles].reduce((r,t)=>r+hit(t,box),0)+2*((box[2]-box[0])*(box[3]-box[1])-hit(box,inner));
      if(v<score){score=v;best={xx,yy,box};}if(v===0)break;
    }
    if(boxes.some(b=>hit(b,best.box)>1))overlap.add(m.id);
    if(out(best.box.slice(0,2))||out(best.box.slice(2,4)))overflow.add(m.id);
    boxes.push(best.box);
    if(debug){
      guides+=debugRect(best.box,score>0?col.second:col.accent);
      guides+=circle([cx,cy],2.2,'fill="'+col.second+'" stroke="none"');
      guides+=line([cx,cy],[best.xx,best.yy],'stroke="'+col.faint+'" stroke-width=".6" stroke-dasharray="2 2"');
    }
    labels+=text([m.fixed?cx+(m.offset?.[0]||0):best.xx,best.yy],m.t,'fill="'+m.color+'" font-size="'+fs+'" text-anchor="'+(m.fixed?'middle':'start')+'" data-object="'+esc(m.id)+'"'+(m.faded?' opacity=".22"':''),m.tex);
  }
  if(clipped.size)diagnostics.push({level:'info',message:'Geometry clipped at the viewport: '+[...clipped].join(', ')+'.'});
  if(overlap.size)diagnostics.push({level:'warning',message:'Labels still overlap: '+[...overlap].join(', ')+'.'});
  if(overflow.size)diagnostics.push({level:'warning',message:'Labels extend outside the viewport: '+[...overflow].join(', ')+'.'});
  if(debug){guides+=debugRect(inner,col.faint,'stroke-dasharray="3 3"');for(const b of obstacles)guides+=debugRect(b,col.second);}
  return result+'<defs>'+extraDefs+'</defs><g clip-path="url(#'+prefix+'clip)">'+geometry+labels+'</g>'+ (debug?'<g data-debug="label-bounds-and-anchors">'+guides+'</g>':'');
}
let instanceCount=0;
export function buildConstruction(spec,values={},options={}){
  const diagnostics=[],objectIds=new Set(),col=themeOf(options),prefix=String(options.idPrefix||'cx'+(++instanceCount)).replace(/[^a-zA-Z0-9_-]/g,'')+'-';
  let panels=[],spatial;
  options={...options,nextLayers:new Set()};
  try{
    if(!Array.isArray(spec.panels)||!spec.panels.length||spec.panels.length>4)throw Error('A construction needs between one and four panels.');
    const env=Object.create(null);
    for(const [id,param] of Object.entries(spec.params||{})){
      if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(id)||['x','y','z','t','pi','e','__proto__','constructor'].includes(id))throw Error('Invalid parameter name '+id);
      const n=Number(values[id]??param.value);if(!Number.isFinite(n))throw Error('Invalid value for '+id);
      env[id]=clamp(n,Number(param.min??-Infinity),Number(param.max??Infinity));
    }
    panels=spec.panels.map(p=>{
      const panel={...DEFAULT,...(spec.template||{}),...p};
      if(options.spatialOnly && !panel.objects?.some(o=>o.type==='parametricSurface'||o.type==='isosurface'))return null;
      const model=setupPanel(panel,env,diagnostics,spec.styles||{},spec.template||{},spec.functions||{});
      for(const m of model.marks)objectIds.add(m.id);if(model.mesh?.indices.length)spatial=model.mesh;
      return {panel,model};
    }).filter(Boolean);
  }catch(e){diagnostics.push({level:'error',message:e.message});}
  if(options.spatialOnly)return {svg:null,diagnostics,spatial,objectIds:[...objectIds],staticLayers:options.nextLayers};
  const w=Number.isFinite(options.width)?clamp(options.width,240,1600):740;
  const stacked=panels.length>1 && (options.stacked===true||w<550),h=Number.isFinite(options.height)?clamp(options.height,140,1400):stacked?255*panels.length:320;
  const cols=stacked?1:Math.min(2,Math.max(1,panels.length)),rows=Math.ceil(panels.length/cols)||1;
  const panelW=w/cols,panelH=h/rows;
  let content='';
  panels.forEach(({panel,model},i)=>{
    try{content+=renderPanel(panel,model,{x:(i%cols)*panelW,y:Math.floor(i/cols)*panelH,w:panelW,h:panelH},col,prefix+i+'-',options,diagnostics);}
    catch(e){diagnostics.push({level:'error',message:'Panel '+(i+1)+': '+e.message});}
  });
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-labelledby="'+prefix+'title '+prefix+'desc" fill="none" stroke-linecap="round" stroke-linejoin="round" font-family="system-ui,sans-serif"><title id="'+prefix+'title">'+esc(spec.title||'Construction')+'</title><desc id="'+prefix+'desc">'+esc(spec.description||'')+'</desc>'+content+'</svg>';
  return {svg,diagnostics,spatial,objectIds:[...objectIds],staticLayers:options.nextLayers};
}
export {parse,compile,derivative,format,contours,isosurface,parametricSurface,meshSection,integrateFlow,sublevel,circleIntersections,graphLayout};
