import test from 'node:test';
import assert from 'node:assert/strict';
import {draw,list} from '../catalog.mjs';
import {triangleGeometry,riemannData,projectionData,binomialMass,paraboloidIntersection,RightAngle,RiemannStudy,svg,LinearMapStudy,SecantStudy} from '../index.mjs';
import {componentReference,describeComponent} from '../component-reference.mjs';
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const cases=[
 ['triangle-study',{apexX:-.8,construction:'altitudes'}],['triangle-study',{apexX:4,apexY:2,construction:'altitudes'}],['triangle-study',{construction:'angles'}],['triangle-study',{apexX:4.7,apexY:4}],
 ['riemann-study',{n:2,method:'left'}],['riemann-study',{n:16,method:'right'}],['riemann-study',{n:40,method:'midpoint'}],['riemann-study',{n:12,method:'midpoint'}],
 ['secant-study',{a:-1.6,h:1.9}],['secant-study',{a:0,h:.1}],['secant-study',{a:2,h:1}],['secant-study',{a:-.8,h:.4}],
 ['vector-projection-study',{angle:-1.2}],['vector-projection-study',{angle:1.4}],['vector-projection-study',{angle:0}],['vector-projection-study',{angle:.785}],
 ['binomial-study',{n:1,probability:0,highlight:0}],['binomial-study',{n:24,probability:.1,highlight:2}],['binomial-study',{n:12,probability:1,highlight:12}],['binomial-study',{n:15,probability:.5,highlight:8}],
 ['paraboloid-section-study',{a:0,b:0,c:.5,layout:'stack'}],['paraboloid-section-study',{a:-1.3,b:.9,c:.3}],['paraboloid-section-study',{a:1.5,b:-1.5,c:1.5,elevation:1.2}],['paraboloid-section-study',{azimuth:.1,elevation:.2,layout:'stack'}],
 ['linear-map-study',{a:1,b:1,c:0,d:1}],['linear-map-study',{a:0,b:-1,c:1,d:0,layout:'stack'}],['linear-map-study',{a:1,b:0,c:0,d:0}],['linear-map-study',{a:0,b:0,c:0,d:0}],['linear-map-study',{a:-2,b:.5,c:1,d:1}],['linear-map-study',{a:2,b:2,c:2,d:-2,layout:'stack'}]
];
for(const [i,[id,props]] of cases.entries())test(`New variation ${i+1}: ${id}`,()=>{
 for(const theme of ['light','dark']){const xml=draw(id,props,{theme});assert.match(xml,/^<svg\b/);assert.doesNotMatch(xml,/NaN|Infinity|merror|<script|<foreignObject/);const ids=[...xml.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const [,r] of xml.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(r),r);}
});
test('Triangle feet are perpendicular and centroid lies on all medians',()=>{for(const C of [[1,3],[-1,2],[4,2]]){const g=triangleGeometry([0,0],[4,0],C);g.vertices.forEach((v,i)=>{const a=g.vertices[(i+1)%3],b=g.vertices[(i+2)%3],h=g.feet[i];close((v[0]-h[0])*(b[0]-a[0])+(v[1]-h[1])*(b[1]-a[1]),0);const m=g.midpoints[i],w=g.centroid;close((m[0]-v[0])*(w[1]-v[1])-(m[1]-v[1])*(w[0]-v[0]),0)})}assert.throws(()=>triangleGeometry([0,0],[1,1],[2,2]));assert.throws(()=>RightAngle([0,0],[1,0],[1,1]));});
test('Riemann sum of a linear function is exact at midpoints',()=>{for(const n of [1,3,12,60])close(riemannData(x=>2*x-3,[-1,3],n).sum,-4);assert.match(svg(RiemannStudy({f:x=>x-1,domain:[0,2],formula:'f(x)=x-1'})),/data-tex/)});
test('Orthogonal decomposition',()=>{for(const [v,u] of [[[2,3],[1,1]],[[-2,1],[1,0]],[[0,0],[2,1]]]){const {parallel:p,perpendicular:e}=projectionData(v,u);close(e[0]*u[0]+e[1]*u[1],0);close(p[0]+e[0],v[0]);close(p[1]+e[1],v[1]);}assert.throws(()=>projectionData([1,1],[0,0]));});
test('Binomial mass is normalized and has correct mean',()=>{for(const n of [1,12,40])for(const p of [0,.001,.3,.5,.999,1]){const m=binomialMass(n,p);close(m.reduce((s,x)=>s+x,0),1);close(m.reduce((s,x,i)=>s+i*x,0),n*p);}});
test('Every section point belongs to both surfaces; projection is a circle',()=>{for(const [a,b,c] of [[0,0,1],[.8,.35,.75],[-1.3,.9,.3],[1.5,-1.5,1.5]]){const I=paraboloidIntersection(a,b,c);for(let i=0;i<80;i++){const [x,y,z]=I.curve(2*Math.PI*i/80);close(z,a*x+b*y+c);close(z,x*x+y*y);close((x-I.center[0])**2+(y-I.center[1])**2,I.radius**2)}}assert.throws(()=>paraboloidIntersection(0,0,-1));});
test('JS callback API and reference match exported functions',async()=>{const api=await import('../index.mjs');for(const c of componentReference)if(!c.name.includes(' / '))assert.equal(typeof api[c.name],'function',c.name);assert.equal(describeComponent('plot2d').name,'Plot2D');assert.throws(()=>describeComponent('unknown'));assert.match(svg(SecantStudy({a:1,h:-.4})),/data-tex/);assert.match(svg(LinearMapStudy({matrix:[[2,1],[0,0]],layout:'stack'})),/viewBox/);});
