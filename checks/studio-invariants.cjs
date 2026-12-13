// Independent mathematical oracles for the delivered studies. Reuse an SDK
// sampler per drawing. None of the equations below call its geometry helpers.
const assert=require('node:assert/strict');
const {drawingSampler}=require('../sdk/motion.cjs');
const {readStudy,keys}=require('../sdk/studies.cjs');
const {cos,sin,PI,hypot,sqrt,abs}=Math;
const sub=([x,y],[a,b])=>[x-a,y-b];
const dot=([x,y],[a,b])=>x*a+y*b;
const length=p=>hypot(...p);
const distance=(a,b)=>length(sub(a,b));
const sum=(...v)=>v.reduce(([x,y],[a,b])=>[x+a,y+b],[0,0]);
const scale=([x,y],k)=>[x*k,y*k];
const area=(a,b,c)=>abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
const profiles={
 sphere:h=>sqrt(Math.max(0,4-h*h)),cylinder:()=>2,cone:h=>1-h/2,
 bicone:abs,paraboloid:h=>sqrt(2+h),hyperboloid:h=>sqrt(2+h*h/2),
 frustum:h=>1.5-h/4,barrel:h=>2-h*h/4,waist:h=>1+h*h/4,horn:h=>(2-h)**2/8
};
let comparisons=0,worst=0,frames=0;
function near(actual,expected){
 if(Array.isArray(expected)){
  assert.equal(actual.length,expected.length);
  return expected.forEach((v,i)=>near(actual[i],v));
 }
 const error=abs(actual-expected);
 assert.ok(error<1e-8,actual+' differs from '+expected);
 worst=Math.max(worst,error);
 comparisons++;
}
function check(key,q,t){
 if(Object.hasOwn(profiles,key)){
  const r=profiles[key](q.height);
  near(q.radius,r);near(q.area,PI*r*r);
  return;
 }
 const {A,B,C,D,E,F,G,H,M,O,P,Q,U,V}=q.points||{};
 switch(key){
  case 'altitude':near(H,[C[0],-1]);break;
  case 'median':near(G,scale(sum(A,B,C),1/3));near(distance(C,G),2*distance(G,D));break;
  case 'varignon':near(sum(E,G),sum(F,H));near(area(E,F,G)+area(E,G,H),(area(A,B,C)+area(A,C,D))/2);break;
  case 'thales':near(dot(sub(A,P),sub(B,P)),0);break;
  case 'chord':near(dot(sub(A,B),sub(M,O)),0);near(distance(A,M),distance(B,M));break;
  case 'similar':near(area(O,D,E),area(O,A,B)*.55**2);break;
  case 'perpendicular':near(sum(P,Q),A);near(dot(P,Q),0);break;
  case 'division':near(distance(P,B),3*distance(A,P));break;
  case 'mirror':near(M[0],3*M[1]);near(dot(sub(P,Q),sub(B,A)),0);near(distance(P,A),distance(Q,A));break;
  case 'rotation':near(dot(P,Q),0);near(Q,[-P[1],P[0]]);break;
  case 'shear':near(area(O,A,P),area(O,A,Q));near(Q[0]-P[0],P[1]);break;
  case 'ellipse':near((Q[0]/3.2)**2+(Q[1]/1.3)**2,1);break;
  case 'inversion':near(length(P)*length(Q),4);near(dot(P,Q),4);break;
  case 'translate':near(sub(F,C),[3,1]);near(area(A,B,C),area(D,E,F));break;
  case 'projection':case 'oblique':
   near(sum(q.projection,q.residual),q.v);near(dot(q.u,q.residual),0);near(length(q.u),1);break;
  case 'addition':near(sub(C,B),A);break;
  case 'difference':near(sum(A,D),B);break;
  case 'components':near(sum(U,V),P);near(dot(U,V),0);break;
  case 'tangent':case 'normal':near(P[1],P[0]**2/2);near(q.slopes.P,P[0]);break;
  case 'limit':near(q.secantSlopes[1],Q[0]?sin(Q[0])/Q[0]:1);break;
  case 'cubic':near(q.slopes.P,1.5*P[0]**2-1.2);break;
  case 'cosine':near(q.slopes.P,-sin(P[0]));break;
  case 'chord-slope':near(q.secantSlopes[1],(P[0]+Q[0])/2);break;
  case 'pendulum':near(distance(P,O),3);near(P[0],-3*sin(25*PI/180*cos(t)));break;
  case 'flight':near(P[1],2.5*(1-(P[0]/3)**2));break;
  case 'lissajous':near(P,[3*sin(2*t),2*sin(3*t)]);break;
  case 'orbit':near(distance(A,P)+distance(B,P),5);break;
  case 'phasor':near(H,[2*cos(t+PI*50/180),0]);break;
  case 'midline':near(sub(E,D),scale(sub(B,A),.5));break;
  case 'bishop':near(distance(A,Q),distance(B,Q));near(Q[0],0);break;
  case 'equilateral':near(distance(O,P),distance(P,Q));near(distance(O,Q),2);break;
  case 'square':near(dot(P,Q),0);near(length(P),length(Q));near(C,sum(P,Q));break;
  case 'diameter':near(sum(P,Q),[0,0]);near(distance(P,Q),4);break;
  case 'trapezoid':near(2*distance(E,F),distance(A,B)+distance(C,D));near(E[1],F[1]);break;
  case 'kite':near(distance(A,P),distance(A,Q));near(distance(B,P),distance(B,Q));break;
  case 'parallelogram':near(scale(M,2),sum(A,P));near(scale(M,2),Q);break;
  case 'exterior':near(sub(Q,P),scale(P,.5));break;
  case 'nine':near(4*area(D,E,F),area(A,B,C));break;
  case 'origin':near(sum(P,Q),scale(O,2));break;
  case 'glide':near(C,[P[0]+3,-P[1]]);break;
  case 'stretch':near(area(O,A,P),area(O,B,Q));break;
  case 'dilation':near(Q,scale(P,-2));break;
  case 'swap':near(Q,[P[1],P[0]]);break;
  case 'fold':near(C,scale(P,-1));break;
  case 'flatten':near(Q,[P[0],P[0]/2]);break;
  case 'skew':near((Q[0]-.75*Q[1])**2+Q[1]**2,4);break;
  case 'pivot':near(distance(O,P),distance(O,Q));near(dot(sub(P,O),sub(Q,O)),-.5*distance(P,O)**2);break;
  case 'reciprocal':near(length(P),3);near(length(Q),4/3);near(dot(P,Q),4);break;
  case 'triangle-law':near(sub(Q,P),[-1,2]);break;
  case 'closed':near(sum(A,sub(P,A),sub(O,P)),O);near(A,[3,0]);near(P,[1.5+.5*cos(t),2.5-.5*cos(t)]);break;
  case 'basis':near(dot(B,P),0);near(length(C),sqrt(5));break;
  case 'average':near(scale(M,2),sum(P,A));break;
  case 'relative':near(sum(Q,P),A);break;
  case 'tangent-field':near(dot(P,sub(B,P)),0);near(distance(P,B),1.2);break;
  case 'radial':near(distance(P,Q),1.2);near(dot(P,Q),1.6);break;
  case 'couple':near(sub(A,P),sub(Q,B));near(sum(P,Q),O);break;
  case 'work':case 'incline':
   near(q.projection,scale(q.u,dot(q.u,q.v)));near(dot(q.u,q.residual),0);break;
  case 'harmonic':near(H,[0,2*sin(t+35*PI/180)]);break;
  case 'phase':near(sum(A,B),P);near(length(P),2);break;
  case 'figure-eight':near(P,[3*sin(t),2*sin(2*t)]);break;
  case 'bow':near(P[1],2*(P[0]-4*(P[0]/3)**3));break;
  case 'beats':near(Q,[sin(3*t)+sin(4*t),sin(3*t)-sin(4*t)]);break;
  case 'polarization':near(P,[3*cos(t),sin(t)]);break;
  case 'wheel':near(length(M),1);near(P,scale(M,2));break;
  case 'spring':near(sum(P,Q),O);near(P[0],1.35+.65*cos(t));break;
  case 'rocker':near(sum(P,scale(Q,2)),O);near(length(Q),1.5);break;
  case 'fall':{const k=1-abs(1-t/PI);near(P,[0,.15+12*k*(1-k)]);break}
  case 'line-slope':near(q.slopes.P,.5);near(P[1],1+.5*P[0]);break;
  case 'maximum':near(q.slopes.P,-P[0]);break;
  case 'quartic':near(q.slopes.P,P[0]**3);break;
  case 'inflection':near(q.slopes.P,1.5*P[0]**2);break;
  case 'sine-normal':near(q.slopes.P,cos(P[0]));break;
  case 'cubic-normal':near(q.slopes.P,1+.6*P[0]**2);break;
  case 'symmetric':near(Q[0],-P[0]);near(q.secantSlopes[1],sin(Q[0])/Q[0]);break;
  case 'even':near(P[1],Q[1]);near(q.secantSlopes[1],0);break;
  case 'cubic-rate':near(q.secantSlopes[1],.5*(1+Q[0]+Q[0]**2));break;
  case 'double-well':near(q.slopes.P,4*P[0]*(P[0]**2-1));break;
  case 'light':near(C,[-P[0],P[1]]);break;
  case 'shadow':near(H,[P[0],0]);near(length(P),3);break;
  case 'balance':near(distance(M,P),3*distance(A,M));break;
  case 'bridge':near(dot(A,B),0);near(sum(A,B),scale(M,2));break;
  case 'survey':near(dot(sub(P,H),sub(B,A)),0);near(H[0],3*H[1]);break;
  case 'bearing':near(Q,[P[1],-P[0]]);break;
  case 'lens':near(Q,scale(P,-.5));near(sub(Q,B),scale(sub(P,A),-.5));break;
  case 'ramp':near(area(O,H,P),P[0]*P[1]/2);near(dot(H,sub(P,H)),0);break;
  case 'river':near(sub(Q,P),[2,0]);break;
  case 'range':near(P[1],(3-P[0])/6+2*(1-(P[0]/3)**2));break;
  default:throw Error('Missing oracle for '+key);
 }
}
for(const key of keys){
 const sampler=drawingSampler(readStudy(key));
 assert.ok(sampler.moving);
 const start=sampler.sample(0);
 assert.deepEqual(sampler.sample(1),start);
 let changed=false;
 // Deliberately sample between the SVG's keyframes too.
 for(let i=0;i<=200;i++){
  const phase=i/200;
  const {svg,observations}=sampler.sample(phase);
  assert.doesNotMatch(svg,/<script|<animate|NaN|Infinity|undefined/);
  changed ||= svg!==start.svg;
  try{check(key,observations,phase*2*PI)}catch(e){throw Error(key+' at phase '+phase+': '+e.message)}
  frames++;
 }
 assert.ok(changed,key+' has no visual motion');
}
console.log(JSON.stringify({studies:keys.length,frames,comparisons,worst}));
