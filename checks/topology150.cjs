#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const dir = path.join(__dirname, '../sdk/examples/verification/topology150');
const tau = 2 * Math.PI;
const {sin, cos, hypot, PI, sqrt, atan2} = Math;
const near = (a,b,eps=1e-8) => assert.ok(Number.isFinite(a) && Math.abs(a-b)<eps, `${a} != ${b}`);
const vector = (a,b) => { assert.equal(a.length,b.length); a.forEach((v,i)=>near(v,b[i])); };
const svg = s => { assert.match(s,/<svg\b/); assert.match(s,/<\/svg>\s*$/); assert.doesNotMatch(s.split('<script')[0],/\b(?:NaN|Infinity)\b/); };
const cases = {
  trefoil: ['r=1','r=.6', (o,p,r) => {
    const c=p(o.geometry.objects[0]); vector(c(0),c(tau));
    for(let k=0;k<3;k++) { const t=PI/6+k*PI/3,a=c(t),b=c(t+PI); vector(a.slice(0,2),b.slice(0,2)); near(a[2]-b[2],2*r*(-1)**k); }
  },[1,.6]],
  mobius: ['w=1','w=.65',(o,p,w) => {
    const [s,e]=o.geometry.objects.map(p);
    for(const v of [-w,0,w]) vector(s(0,v),s(tau,-v));
    for(const t of [0,.7,4]) {vector(e(t),s(t,w)); vector(e(t+tau),s(t,-w));}
    near(hypot(...e(0).map((v,i)=>v-e(tau)[i])),2*w); vector(e(0),e(2*tau));
  },[1,.65]],
  'torus-cycles': ['torus(2,.7)','torus(2,.45)',(o,p,r) => {
    const g=o.geometry; assert.deepEqual(g.lines,[['u',.85],['v',0]]); const s=p(g);
    vector(s(.85,0),s(.85,tau)); vector(s(0,0),s(tau,0));
    for(const t of [0,.7,PI,4]) {const a=s(.85,t); near(hypot(a[0]-2*cos(.85),a[1]-2*sin(.85),a[2]),r); near(hypot(...s(t,0)),2+r);}
  },[.7,.45]],
  'torus-knot': ['r=.7','r=.45',(o,p,r) => {
    const c=p(o.geometry.objects[1]); vector(c(0),c(tau)); let prev,wind=[0,0];
    for(let i=0;i<=120;i++){const [x,y,z]=c(i*tau/120); const rad=hypot(x,y); near(hypot(rad-2,z),r); const a=[atan2(y,x),atan2(z,rad-2)]; if(prev) a.forEach((v,j)=>wind[j]+=atan2(sin(v-prev[j]),cos(v-prev[j]))); prev=a; } vector(wind,[2*tau,3*tau]);
  },[.7,.45]],
  klein: ['s=1','s=1.3',(o,p,s) => {
    const f=p(o.geometry.objects[0]); for(const v of [0,.4,1.8,PI,4.2]) vector(f(0,v),f(tau,-v));
    for(const u of [.2,2,5]) vector(f(u,0),f(u,PI)); near(hypot(...f(0,0)),2.2*s);
  },[1,1.3]],
  'triangulated-sphere': ['r=1','r=1.4',(o,p,r) => {
    const [surface]=o.geometry.objects, f=p(surface);
    const mesh=new Scene3D();
    const [nu,nv]=surface.mesh;
    mesh.addSurface(f,{u:surface.u,v:surface.v,nu,nv,triangles:surface.triangles});
    const vertices=new Set(),edges=new Map();
    for(const face of mesh.faces){
      assert.equal(face.points.length,3);
      const keys=face.points.map(point=>{
        near(hypot(...point),r);
        const key=point.map(x=>Math.round(x*1e7)).join(',');
        vertices.add(key);return key;
      });
      for(let i=0;i<3;i++){
        const key=[keys[i],keys[(i+1)%3]].sort().join('/');
        edges.set(key,(edges.get(key)||0)+1);
      }
    }
    assert.equal(mesh.faces.length,224);
    assert.ok([...edges.values()].every(count=>count===2));
    assert.equal(vertices.size-edges.size+mesh.faces.length,2);
  },[1,1.4]],
  'torus-slice': ['),.1)', '),-.22)',(o,p,h) => {
    near(o.height,h); const d=sqrt(.36**2-h*h); vector(o.radii,[1-d,1+d]); near(o.area,4*PI*d);
  },[.1,-.22]]
};
let Scene3D;
async function main(){
  ({Scene3D}=await import('../engine/src/geometry3d.js'));
  const load=Module._load, attempts=[];
  Module._load=function(request,...args){if(/^(?:studies|originals|original-scenes)\.cjs$/.test(path.basename(request))){attempts.push(request); throw Error('gallery lookup: '+request);} return load.call(this,request,...args);};
  try {
    const {parameterization}=await import('../engine/src/equations.js'); const sdk=require('../sdk');
    for(const [id,[from,to,verify,values]] of Object.entries(cases)) {
      const input=fs.readFileSync(path.join(dir,id+'.dd'),'utf8').trim(); assert.ok(input.includes(from),id);
      const edited=input.replace(from,to); assert.notEqual(input,edited);
      for(const [source,value] of [[input,values[0]],[edited,values[1]]]) {
        const frame=sdk.sampleDrawing(source,0); svg(frame.svg); verify(frame.observations,parameterization,value);
        svg(sdk.generateDiagram(source,{format:'static-svg'}).svg);
        const revision=sdk.createRevision(source,{format:'interactive-svg'}); svg(revision.artifact);
        assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact)).manifest.source.input,source);
      }
      assert.notDeepEqual(sdk.sampleDrawing(input,0).observations,sdk.sampleDrawing(edited,0).observations,id+' edit');
      console.log('PASS '+id);
    }
    assert.deepEqual(attempts,[]);
  } finally { Module._load=load; }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
