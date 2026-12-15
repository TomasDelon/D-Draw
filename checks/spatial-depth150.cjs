#!/usr/bin/env node
// Independent orthographic projection and pointwise triangle depth checks on SVG faces.
const assert = require('node:assert/strict');
const sdk = require(process.env.DDRAW_SDK||'../sdk');
const {sin,cos,sinh,cosh,PI,hypot} = Math, T=2*PI;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const right=[-sin(-.92),cos(-.92),0], up=[-sin(.42)*cos(-.92),-sin(.42)*sin(-.92),cos(.42)], toward=[cos(.42)*cos(-.92),cos(.42)*sin(-.92),sin(.42)];
const cases=[
 {id:'cylindrical-helix', values:[1,1.4], domain:[-1.25,1.25], surface:(r,u,v)=>[r*cos(u),r*sin(u),v], curves:r=>[t=>[r*cos(t),r*sin(t),t/T-1.25]], ranges:[[0,5*PI]], source:r=>`r=${r}; S=surface(r*cos(u),r*sin(u),v,0,2*pi,-1.25,1.25); C=curve3(r*cos(t),r*sin(t),t/(2*pi)-1.25,0,5*pi); show(S,C)`},
 {id:'hyperboloid',values:[1,1.4],domain:[-1.1,1.1],surface:(r,u,v)=>[r*cosh(v)*cos(u),r*cosh(v)*sin(u),r*sinh(v)],curves:r=>[t=>[r,r*t,r*t],t=>[r,-r*t,r*t]],ranges:[[-1.3,1.3],[-1.3,1.3]],source:r=>`r=${r}; S=surface(r*cosh(v)*cos(u),r*cosh(v)*sin(u),r*sinh(v),0,2*pi,-1.1,1.1); A=curve3(r,r*t,r*t,-1.3,1.3); B=curve3(r,-r*t,r*t,-1.3,1.3); show(S,A,B)`},
 {id:'klein',values:[1,1.3],domain:[0,T],surface:(s,u,v)=>[s*(2.2+cos(u/2)*sin(v)-sin(u/2)*sin(2*v))*cos(u),s*(2.2+cos(u/2)*sin(v)-sin(u/2)*sin(2*v))*sin(u),s*(sin(u/2)*sin(v)+cos(u/2)*sin(2*v))],curves:()=>[],ranges:[],source:s=>`surface(${s}*(2.2+cos(u/2)*sin(v)-sin(u/2)*sin(2*v))*cos(u),${s}*(2.2+cos(u/2)*sin(v)-sin(u/2)*sin(2*v))*sin(u),${s}*(sin(u/2)*sin(v)+cos(u/2)*sin(2*v)),0,2*pi,0,2*pi)`}
];
const key=pts=>pts.map(p=>p.map(x=>Number(x.toFixed(3)).toFixed(3)).join(',')).join(';');
function depth(p,a,b,c) { const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y); if(Math.abs(den)<1e-8)return null; const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den, v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den, w=1-u-v; return Math.min(u,v,w)>0.015 ? u*a.z+v*b.z+w*c.z : null; }
function run(c,r,transparent) {
 const source=c.source(r); const input=transparent ? source.replace('); C=',' ).translucent; C=').replace('); A=',' ).translucent; A=')+(c.id==='klein'?'.translucent':'') : source;
 const svg=sdk.sampleDrawing(input,0).svg;
 const grid=Array.from({length:37},(_,i)=>Array.from({length:25},(_,j)=>c.surface(r,T*i/36,c.domain[0]+(c.domain[1]-c.domain[0])*j/24)));
 const samples=grid.flat(); c.curves(r).forEach((fn,k)=>{const [a,b]=c.ranges[k];for(let i=0;i<=240;i++)samples.push(fn(a+(b-a)*i/240));});
 const center=[0,1,2].map(k=>(Math.min(...samples.map(p=>p[k]))+Math.max(...samples.map(p=>p[k])))/2);
 const radius=Math.max(...samples.map(p=>hypot(...p.map((x,k)=>x-center[k])))), scale=132/radius;
 const project=p=>({x:260+scale*dot(p.map((x,i)=>x-center[i]),right),y:150-scale*dot(p.map((x,i)=>x-center[i]),up),z:dot(p,toward)});
 const faces=[];for(let i=0;i<36;i++)for(let j=0;j<24;j++) faces.push({i,j,p:[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]].map(project)});
 const paths=[...svg.matchAll(/<path\b([^>]*)><\/path>/g)].map((m,index)=>({index,attrs:m[1],points:[...m[1].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(x=>[+x[1],+x[2]])})).filter(x=>x.points.length===4);
 const byKey=new Map(paths.map(p=>[key(p.points),p])); let matched=0;
 for(const f of faces){const hit=byKey.get(key(f.p.map(p=>[p.x,p.y])));if(hit){f.order=hit.index;matched++;}}
 assert.equal(matched,faces.length,`${c.id} SVG face mapping ${matched}/${faces.length}`);
 assert.ok(paths.every(p=>p.attrs.includes(`data-material="${transparent?'translucent':'shaded'}"`) && p.attrs.includes(`fill-opacity="${transparent?'0.24':'1'}"`)));
 let pairs=0, wrong=0, seamPairs=0, seamWrong=0;
 for(const f of faces){const p={x:f.p.reduce((s,x)=>s+x.x,0)/4,y:f.p.reduce((s,x)=>s+x.y,0)/4};let z=depth(p,...[f.p[0],f.p[1],f.p[2]]) ?? depth(p,...[f.p[0],f.p[2],f.p[3]]); // Center lies on diagonal; use off-center interior sample.
 p.x=.2*f.p[0].x+.3*f.p[1].x+.4*f.p[2].x+.1*f.p[3].x;p.y=.2*f.p[0].y+.3*f.p[1].y+.4*f.p[2].y+.1*f.p[3].y;
 z=depth(p,f.p[0],f.p[1],f.p[2]) ?? depth(p,f.p[0],f.p[2],f.p[3]);if(z===null)continue;
 for(const g of faces){if(g===f)continue;const q=depth(p,g.p[0],g.p[1],g.p[2]) ?? depth(p,g.p[0],g.p[2],g.p[3]);if(q===null || Math.abs(z-q)<.01*r)continue;pairs++;const bad=(z>q)!==(f.order>g.order);if(bad)wrong++;if(f.i===0||f.i===35||g.i===0||g.i===35){seamPairs++;if(bad)seamWrong++;}}
 }
 assert.ok(pairs>0 && seamPairs>0,'Need overlapping samples including seam faces');
 let curvePairs=0, curveWrong=0, curveMatched=0;
 const lines=[...svg.matchAll(/<line\b([^>]*)><\/line>/g)].map((m,index)=>({index:svg.slice(0,m.index).match(/<path\b/g)?.length ?? 0, attrs:m[1]})).filter(x=>x.attrs.includes('stroke="#528ebc"'));
 const lineKey=a=>key(a.map(p=>[p.x,p.y]));
 const rendered=new Map(lines.map(l=>{const attr=n=>+new RegExp(n+'="([^"]+)"').exec(l.attrs)[1];return [lineKey([{x:attr('x1'),y:attr('y1')},{x:attr('x2'),y:attr('y2')}]),l];}));
 c.curves(r).forEach((fn,k)=>{const [a,b]=c.ranges[k];for(let i=0;i<240;i++){
   const p0=project(fn(a+(b-a)*i/240)),p1=project(fn(a+(b-a)*(i+1)/240));const l=rendered.get(lineKey([p0,p1]));if(!l)continue;curveMatched++;
   const p={x:(p0.x+p1.x)/2,y:(p0.y+p1.y)/2},z=(p0.z+p1.z)/2;
   for(const f of faces){const q=depth(p,f.p[0],f.p[1],f.p[2]) ?? depth(p,f.p[0],f.p[2],f.p[3]);if(q===null || Math.abs(z-q)<.01*r)continue;curvePairs++;if((z>q)!==(l.index>f.order))curveWrong++;}
 }});
 assert.equal(curveMatched,c.curves(r).length*240,'SVG curve segment mapping');
 if(c.curves(r).length)assert.ok(curvePairs>0,'Need occluded curve samples');
 let seamError=0; for(let j=0;j<=24;j++){const v=c.domain[0]+(c.domain[1]-c.domain[0])*j/24; const b=c.id==='klein'?(T-v)%T:v; const a=c.surface(r,0,v),d=c.surface(r,T,b); seamError=Math.max(seamError,hypot(...a.map((x,k)=>x-d[k])));}
 assert.ok(seamError<1e-8,`seam mismatch ${seamError}`);
 return {id:c.id,r,material:transparent?'translucent':'shaded',matched,pairs,wrong,seamPairs,seamWrong,curveMatched,curvePairs,curveWrong,seamError};
}
let failures=0;for(const c of cases)for(const r of c.values)for(const transparent of [false,true]){try{const result=run(c,r,transparent);if(result.wrong || result.curveWrong)failures++;console.log(JSON.stringify(result));}catch(e){failures++;console.log(JSON.stringify({id:c.id,r,transparent,error:e.message}));}}if(failures){console.error(`FAIL ${failures} cases`);process.exitCode=1;}else console.error('PASS all cases');
