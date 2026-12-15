// Standalone spatial vector fields. Expressions are parsed, never executed as JavaScript.
const api=require('./lab-api.cjs')('light');
function expression(s,watch){
 const f=api.expr(s,['x','y','z'],watch);
 return p=>f(...p);
}
const split=api.args;
function number(s){const n=expression(s)([0,0,0]);if(/\b[xyz]\b/.test(s)||!Number.isFinite(n)||Math.abs(n)>1000)throw RangeError('Expected finite constant within ±1000');return n}
function parse(source){
 if(typeof source!=='string'||source.length>1024)throw TypeError('Expected field3 source up to 1024 characters');
 const m=/^\s*field3\s*\(/.exec(source);if(!m)throw TypeError('Expected field3(fx,fy,fz)');let d=1,i=m[0].length;for(;i<source.length&&d;i++){if(source[i]==='(')d++;if(source[i]===')')d--}if(d)throw TypeError('Unbalanced parentheses');
 const coords=split(source.slice(m[0].length,i-1));if(coords.length!==3)throw TypeError('Expected three field components');coords.forEach(s=>expression(s));
 const state={coords,domain:[[-2,2],[-2,2],[-2,2]],grid:5,seeds:[],step:.08,steps:250,camera:{azimuth:-.92,elevation:.42}};const seen=new Set();let rest=source.slice(i).trim();
 while(rest){const mod=/^\.([a-z]+)\s*\(([^()]*)\)/.exec(rest);if(!mod)throw TypeError('Invalid field3 modifier');const [,name,body]=mod;if(name!=='seed'&&seen.has(name))throw TypeError('Duplicate modifier '+name);seen.add(name);const a=split(body).map(number);
 if(name==='domain'&&a.length===6){state.domain=[[a[0],a[1]],[a[2],a[3]],[a[4],a[5]]];if(state.domain.some(([lo,hi])=>hi-lo<1e-5))throw RangeError('Expected increasing domain bounds')}
 else if(name==='grid'&&a.length===1&&Number.isInteger(a[0])&&a[0]>=2&&a[0]<=9)state.grid=a[0];
 else if(name==='seed'&&a.length===3&&state.seeds.length<32)state.seeds.push(a);
 else if(name==='trace'&&a.length===2&&a[0]>0&&a[0]<=1&&Number.isInteger(a[1])&&a[1]>=1&&a[1]<=2000){state.step=a[0];state.steps=a[1]}
 else if(name==='view'&&a.length===2)state.camera={azimuth:a[0]*Math.PI/180,elevation:a[1]*Math.PI/180};
 else throw TypeError('Invalid field3 modifier '+name);rest=rest.slice(mod[0].length).trim()}
 if(state.seeds.some(p=>!inside(p,state.domain)))throw RangeError('Seed outside domain');
 return {spec:{kind:'field3',state},seconds:0};
}
function inside(p,domain){return p.every((v,i)=>Number.isFinite(v)&&v>=domain[i][0]&&v<=domain[i][1])}
function renderer({state},theme,zoom){
 const watch=[],fs=state.coords.map(s=>expression(s,watch)),domain=state.domain,center=domain.map(([a,b])=>(a+b)/2),radius=Math.hypot(...domain.map(([a,b])=>(b-a)/2));
 const value=p=>{const v=fs.map(f=>f(p));return v.every(Number.isFinite)&&v.every(n=>Math.abs(n)<1e8)?v:null};
 const direction=p=>{if(!inside(p,domain))return null;const v=value(p),n=v&&Math.hypot(...v);return n>1e-10?v.map(x=>x/n):null};
 const lines=[],arrows=[];const grid=state.grid,spacing=Math.min(...domain.map(([a,b])=>(b-a)/(grid-1)));
 for(let x=0;x<grid;x++)for(let y=0;y<grid;y++)for(let z=0;z<grid;z++){const p=[x,y,z].map((v,i)=>domain[i][0]+v*(domain[i][1]-domain[i][0])/(grid-1)),v=direction(p);if(v)arrows.push([p,p.map((n,i)=>n+v[i]*spacing*.32)])}
 const traces=state.seeds.map(seed=>{const both=[];for(const sign of [-1,1]){let p=seed.slice(),points=[p],reason='steps';for(let j=0;j<state.steps;j++){const v=direction(p);if(!v){reason='singularity';break}const h=state.step*sign,mid=p.map((n,i)=>n+h*v[i]/2);if(!inside(mid,domain)){reason='domain';break}const w=direction(mid);if(!w){reason='singularity';break}const q=p.map((n,i)=>n+h*w[i]);if(!inside(q,domain)){reason='domain';break}if(watch.some(f=>api.zeroBetween(t=>f(...p.map((x,i)=>x+t*(q[i]-x))),0,1)!==null)||!direction(q)){reason='singularity';break}points.push(q);p=q}both.push({points,reason})}return both});
 for(const pair of traces)for(const trace of pair)if(trace.points.length>1)lines.push(trace.points);
 const data={center,scale:132/radius,lines,arrows};
 const body=project(data,state.camera);
 const {ink,bg:paper}=require('./lab-api.cjs')(theme);
 const svg=`<svg tabindex="0" style="touch-action:none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300" color="${ink}"><title>field3</title><rect width="520" height="300" fill="${paper}"/><g data-field="" fill="none" stroke="${ink}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
 function render(format,phase=0){if(!Number.isFinite(phase)||phase<0||phase>1)throw RangeError('Expected phase in [0,1]');if(!['static-svg','interactive-svg'].includes(format))throw TypeError('field3 supports static-svg and interactive-svg');const output=format==='interactive-svg'?svg.replace('</svg>',()=>'<script><![CDATA[;('+orbit+')('+project+','+JSON.stringify(data)+','+JSON.stringify(state.camera)+');]]></script></svg>'):svg;
 return {svg:output,title:'field3',id:'field3',observations:{...state,traces}}}
 return {seconds:0,moving:false,render,sample:t=>render('static-svg',t)};
}
module.exports={parse,renderer,orbit};

function project({center,scale,lines,arrows},{azimuth:a,elevation:b}){
 const right=[-Math.sin(a),Math.cos(a),0],up=[-Math.sin(b)*Math.cos(a),-Math.sin(b)*Math.sin(a),Math.cos(b)];const project=p=>[260+scale*p.reduce((s,n,i)=>s+(n-center[i])*right[i],0),150-scale*p.reduce((s,n,i)=>s+(n-center[i])*up[i],0)];
 const fmt=n=>String(+n.toFixed(3));const point=p=>project(p).map(fmt).join(',');
 let body='';for(const [p,q] of arrows){const P=project(p),Q=project(q),dx=Q[0]-P[0],dy=Q[1]-P[1],n=Math.hypot(dx,dy);if(n<.01)continue;const ux=dx/n,uy=dy/n,h=Math.min(5,n*.4);body+=`<path data-field-arrow="true" d="M${point(p)} L${point(q)} M${fmt(Q[0]-h*ux-h*.5*uy)},${fmt(Q[1]-h*uy+h*.5*ux)} L${point(q)} L${fmt(Q[0]-h*ux+h*.5*uy)},${fmt(Q[1]-h*uy-h*.5*ux)}"/>`}
 for(const pts of lines)body+=`<polyline data-streamline="true" points="${pts.map(point).join(' ')}" stroke="#ce934e" stroke-width="2"/>`;

 return body;
}
function orbit(project,data,original){
 const root=document.currentScript.ownerSVGElement;
 const layer=root.querySelector('[data-field]');
 let camera={...original},start,frame;
 function paint(){frame=0;layer.innerHTML=project(data,camera)}
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 root.onpointerdown=e=>{
  if(start||e.button!==0)return;
  root.focus();root.setPointerCapture(e.pointerId);
  start={id:e.pointerId,x:e.clientX,y:e.clientY,...camera};
 };
 root.onpointermove=e=>{
  if(start?.id!==e.pointerId)return;
  camera.azimuth=start.azimuth-(e.clientX-start.x)/110;
  camera.elevation=start.elevation+(e.clientY-start.y)/105;
  schedule();
 };
 root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>{if(start?.id===e.pointerId)start=null};
 root.onkeydown=e=>{
  if(e.key==='Home'){start=null;camera={...original}}
  else if(['ArrowRight','ArrowLeft'].includes(e.key))camera.azimuth+=(e.key==='ArrowRight'?-1:1)*Math.PI/12;
  else if(['ArrowUp','ArrowDown'].includes(e.key))camera.elevation+=(e.key==='ArrowUp'?-1:1)*Math.PI/12;
  else return;
  e.preventDefault();schedule();
 };
}
