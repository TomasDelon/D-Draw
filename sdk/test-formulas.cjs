const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const pairs=[
 ['param(a,-2);f(x)=a^2*x;fn(f(x))','fn(4*x)'],
 ['f(x)=x^2;fn(f(x)).tangent(1)','fn(x^2).tangent(1)'],
 ['f(t)=t^2;g(x,y)=f(x)-f(y);surface(g(x,y),-2,2)','surface(x^2-y^2,-2,2)'],
 ['param(a,2);f(x)=a*x;fn(f(x+1))','fn(2*(x+1))'],
 ['param(a,3);A=(0,0);P=drag(a,1,0,5,0,5);segment(A,P);move(P,1,a)','A=(0,0);P=drag(3,1,0,5,0,5);segment(A,P);move(P,1,3)']
];
for(const [source,plain] of pairs){
 const render=s=>sdk.generateDiagram(s,{format:'static-svg'}).svg;
 assert.ok(render(source)===render(plain),source);
 const r=sdk.createRevision(source,{format:'interactive-svg'});
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
}
assert.throws(()=>sdk.expandDrawing('f(x)=f(x);fn(f(x))'),/recursive|unknown/i);
assert.throws(()=>sdk.expandDrawing('f(x)=x;fn(f(x,1))'),/expects 1/);
assert.throws(()=>sdk.expandDrawing('f(x)=x+x;fn('+'f('.repeat(20)+'x'+')'.repeat(21)),/limit/i);
const saddle=sdk.sampleDrawing('f(x,y)=(x^2-y^2)/2;tangentPlane(f(x,y),-2,2,-2,2,1,1,45)',0).observations;
assert.ok(Math.hypot(saddle.gradient[0]-1,saddle.gradient[1]+1)<1e-8);
const helix=sdk.sampleDrawing('f(x)=2*cos(x);g(x)=2*sin(x);frenet(f(t),g(t),t,0,2*pi,0)',0).observations;
assert.ok(Math.abs(helix.curvature-.4)<1e-7);
const panels=sdk.sampleDrawing('param(a,2);f(x)=a*x;panels()\nfn(f(x))\n---\nfn(f(x)+1)',0).observations;
assert.equal(panels.panels.length,2);
