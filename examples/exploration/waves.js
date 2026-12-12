// Static instants of real wave equations. All three can be scrubbed by hand.
(()=>{
const {PI:π,sin,cos,acos,abs,atan2,hypot,exp,sqrt,max,min}=Math,τ=2*π;
const sample=(n,a,b,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n));
const plus=([x,y],[u,v])=>[x+u,y+v];
const fmt=(g,x)=>g.f(x,g.zoom>=2.5?4:g.zoom>=1.5?3:2);
const radians=(g,t)=>fmt(g,t/π)+'π';
const ray=(r,t)=>[r*cos(t),-r*sin(t)];
const soft={w:1.15,opacity:.8};
const dash={w:1.25,opacity:.62,dash:'4 4'};
const phase=(g,p,origin,r)=>{
 const x=p[0]-origin[0],y=origin[1]-p[1];
 if(hypot(x,y)<4)return;
 const angle=(atan2(y,x)+τ)%τ;
 return g.snap(angle,sample(8,0,τ,t=>t),3.5/(g.zoom*r),'Eighth turn')%τ;
};
function arrow(g,a,b,color,key,w=2.6){
 const [x,y]=a,[u,v]=b;
 const r=hypot(u-x,v-y),h=min(r*.45,11/g.zoom**.58);
 if(r<.001)return;
 const t=atan2(y-v,u-x);
 g.line(a,b,color,{w,key});
 g.poly([b,plus(b,ray(-h,t+.4)),plus(b,ray(-h,t-.4))],color,{closed:true,w:1,fill:color,key});
}
function timeGrid(g,start,end,zero,step,n,minY,maxY){
 const divisions=g.zoom>=2.5?4:g.zoom>=1.5?2:1;
 for(let i=0;i<=n*divisions;i++){
  const t=i/divisions,x=start+(end-start)*t/n;
  g.line([x,zero-step*maxY],[x,zero-step*minY],i?'light':'muted',{w:i?1:1.3});
 }
 for(let j=minY*divisions;j<=maxY*divisions;j++){
  const v=j/divisions,y=zero-step*v;
  g.line([start,y],[end,y],j?'light':'muted',{w:j?1:1.3});
  if(j%divisions===0)g.text([start-9,y],String(v).replace('-','−'),'muted',{anchor:'end',size:14});
 }
}
add({
 id:'interference',group:'Waves',title:'When waves cancel',
 hint:'Turn the gold vector. Make the sum vanish, then align both vectors. Drag the point on the graph to change the time.',
 note:'Both waves have amplitude 1. Their sum has amplitude 2|cos(δ/2)|. Opposite phases cancel at every instant.',
 initial:{a:π/4,b:.94*π,t:.32*π},
 presets:[['Constructive',{a:π/4,b:π/4}],['Opposite',{a:π/4,b:1.25*π}],['Quarter turn',{a:π/4,b:.75*π}],['Nearly silent',{a:.25*π,b:1.2*π}]],
 draw(s,g){
  const O=[166,171],r=67,A=plus(O,ray(r,s.a)),B=plus(O,ray(r,s.b)),C=plus(A,ray(r,s.b));
  const d=acos(g.clamp(cos(s.b-s.a),-1,1)),amp=2*cos(d/2);
  const left=350,right=602,Y=171,unit=54;
  const F=t=>sin(t+s.a),H=t=>sin(t+s.b),S=t=>F(t)+H(t);
  const Q=(t,f)=>[left+t*(right-left)/τ,Y-unit*f(t)];
  g.link('a','First phase','The vertical component of the fixed blue vector after a rotation by t gives the first wave.');
  g.link('b','Relative phase','Rotate the gold vector. The angle between the two directions sets the strength of the sum.');
  g.link('sum','Resultant amplitude','The green vector is the diagonal of the parallelogram. Its length is the amplitude.');
  g.link('time','Instantaneous sum','The green curve adds the two signed heights at each time.');
  g.line([314,43],[314,302],'light',{w:1});
  g.line([32,171],[300,171],'muted',soft);g.line([166,37],[166,305],'muted',soft);
  g.circle(O,r,'muted',{...dash});
  if(g.zoom>=1.5){
   g.circle(O,2*r,'light',{w:1});
   const count=g.zoom>=2.5?24:8;
   for(let i=0;i<count;i++)g.line(plus(O,ray(r-3,τ*i/count)),plus(O,ray(r+3,τ*i/count)),'muted',{w:1});
   const δ=atan2(sin(s.b-s.a),cos(s.b-s.a));
   g.poly(sample(40,s.a,s.a+δ,t=>plus(O,ray(22,t))),'gold',{key:'b',w:1.8});
   if(abs(δ)>.4)g.text(plus(O,ray(31,s.a+δ/2)),'δ','gold',{italic:true,key:'b'});
  }
  g.line(A,C,'gold',{...dash,key:'b'});g.line(B,C,'blue',{...dash,key:'a'});
  arrow(g,O,C,'green','sum',3);arrow(g,O,A,'blue','a',2.6);
  arrow(g,O,B,'gold','b',2.5);
  g.dot(O,'ink',{r:3});g.dot(C,'green',{r:4.5,key:'sum'});g.dot(B,'gold',{key:'b'});
  const turn=p=>({b:phase(g,p,O,r)??s.b});
  g.handle('b',B,'Rotate the gold vector',turn);
  g.target('b',[O,B],'Change the phase',turn);
  timeGrid(g,left,right,Y,unit,4,-2,2);
  ['0','π/2','π','3π/2','2π'].forEach((v,i)=>g.text([left+(right-left)*i/4,298],v,'muted',{size:15}));
  for(const [fn,key,color]of [[F,'a','blue'],[H,'b','gold'],[S,'sum','green']]){
   const line=sample(160,0,τ,t=>Q(t,fn));
   g.poly(line,color,{w:fn===S?2.9:1.8,key,...(fn===H?{dash:'6 4'}:{})});
  }
  const pt=Q(s.t,S);
  g.line([pt[0],Y-2*unit],[pt[0],Y+2*unit],'muted',{...dash,key:'time'});
  for(const f of [F,H,S])g.dot(Q(s.t,f),f===F?'blue':f===H?'gold':'green',{r:f===S?5:3.4,key:f===S?'time':f===F?'a':'b'});
  const slide=(p,start,b)=>({t:g.snap(g.clamp(b.t+(p[0]-start[0])*τ/(right-left),0,τ),sample(8,0,τ,t=>t),.08/g.zoom,'Eighth turn')});
  g.handle('time',pt,'Inspect one instant',slide,{cursor:'ew-resize'});
  g.target('time',[[pt[0],Y-2*unit],[pt[0],Y+2*unit]],'Scrub time',slide,{cursor:'ew-resize'});
  g.text([166,330],'Phasors at t = 0','muted',{size:16});g.text([476,330],'One period','muted',{size:16});
  g.formula(['a','a₁ = a₂ = 1','blue'],'   ',['b','δ ≈ '+radians(g,d),'gold'],'   ',['sum','A ≈ '+fmt(g,amp),'green'],'   ',['time','y(t) ≈ '+fmt(g,S(s.t)),'green']);
 }
});
add({
 id:'standing-wave',group:'Waves',title:'Nodes on a string',
 hint:'Pick a mode below the string and turn the phase dial. Click the string to show the two travelling waves.',
 note:'A string fixed at both ends has n half-wavelengths in mode n. Its n + 1 nodes stay still even when the travelling waves pass through them.',
 initial:{n:3,t:π/4,parts:0},
 presets:[['Fundamental',{n:1,t:0}],['Flat string',{n:4,t:π/2}],['Two waves',{n:3,parts:1,t:π/3}],['Eighth mode',{n:8,t:π}]],
 draw(s,g){
  const start=54,end=586,dy=73,y=123,O=[525,274],r=46,n=s.n;
  const P=(u,v)=>[start+u*(end-start),y-dy*v],F=u=>sin(n*π*u),W=u=>F(u)*cos(s.t);
  const path=f=>sample(32*n,0,1,u=>P(u,f(u)));
  g.link('mode','Mode number','Increasing the integer mode by one adds half a wavelength along the string.');
  g.link('nodes','Fixed nodes','Neighbouring nodes are separated by 1/n of the string length.');
  g.link('phase','Time phase','The horizontal component of this unit vector sets the signed displacement factor cos t.');
  g.link('wave','Standing wave','Click the string to split it into two waves of amplitude one half, moving in opposite directions.');
  g.line([start,y],[end,y],'muted',soft);
  for(const h of [-1,1])g.poly(path(u=>h*F(u)),'blue',{...dash,opacity:.45,key:'mode'});
  if(g.zoom>=1.5){
   for(let i=0;i<n;i++){
    const u=(i+.5)/n;
    g.line(P(u,1),P(u,-1),'light',{w:1,dash:'3 4'});
    if(g.zoom>=2.5)g.text(P(u,1.15),'A'+(i+1),'muted',{size:14,key:'mode'});
   }
  }
  if(s.parts)for(const k of [-1,1]){
   g.poly(path(u=>.5*sin(n*π*u+k*s.t)),k===1?'green':'gold',{key:'wave',w:1.8,dash:k===1?'6 4':null});
  }
  const string=path(W);
  g.poly(string,'blue',{key:'wave',w:3});
  g.target('wave',string,'Toggle travelling waves',null,{click:b=>({parts:1-b.parts})});
  for(let i=0;i<=n;i++){
   const q=P(i/n,0);
   g.dot(q,'ink',{r:4,key:'nodes'});
   if(i===0||i===n)g.line([q[0],y-15],[q[0],y+15],'ink',{w:2,key:'nodes'});
  }
  g.line([40,218],[600,218],'light',{w:1});
  const at=k=>[64+46*(k-1),274];
  g.line(at(1),at(8),'light',{w:2});
  const choose=p=>({n:g.clamp(Math.round((p[0]-64)/46)+1,1,8)});
  for(let k=1;k<=8;k++){
   const p=at(k);
   g.text(plus(p,[0,-23]),String(k),k===n?'blue':'muted',{size:16,key:'mode'});
   g.dot(p,k===n?'blue':'muted',{r:k===n?5:2.6,key:'mode'});
   g.target('mode'+k,[plus(p,[0,-22]),p],'Select mode '+k,choose,{click:()=>({n:k})});
   g.link('mode'+k,'Mode '+k,'Choose a pattern with '+(k+1)+' fixed nodes.');
  }
  g.handle('mode',at(n),'Choose an integer mode',choose,{cursor:'ew-resize',step:46});
  g.text([225,315],'Mode number','muted',{size:16});
  const T=plus(O,ray(r,s.t));
  g.circle(O,r,'muted',{w:1.4});
  g.line(plus(O,[-r,0]),plus(O,[r,0]),'light',soft);g.line(plus(O,[0,-r]),plus(O,[0,r]),'light',soft);
  g.line(O,[T[0],O[1]],'gold',{key:'phase',w:3});g.line(T,[T[0],O[1]],'gold',{...dash,key:'phase'});
  g.line(O,T,'ink',{w:1.8});g.dot(T,'gold',{key:'phase',r:4.5});
  const turn=p=>({t:phase(g,p,O,r)??s.t});
  g.handle('phase',T,'Turn the phase dial',turn);g.target('phase',[O,T],'Change the phase',turn);
  g.text([450,274],'t','muted',{italic:true,size:19});
  g.formula(['mode','n = '+n,'blue'],'    ',['nodes',(n+1)+' nodes','ink'],'    ',['phase','t ≈ '+radians(g,s.t),'gold']);
  g.formula(['wave',s.parts?'½ sin(nπx + t) + ½ sin(nπx − t)':'y = sin(nπx) cos t','blue']);
 }
});
// x(0) = 1, v(0) = 0. The exact critical solution avoids division by zero.
function oscillator(t,z){
 const k=sqrt(abs(1-z*z));
 if(z===1)return [(1+t)*exp(-t),-t*exp(-t)];
 const h=k*t,e=exp(-z*t);
 const c=z<1?cos(h):Math.cosh(h),u=z<1?sin(h)/k:Math.sinh(h)/k;
 return [e*(c+z*u),-e*u];
}
add({
 id:'damping',group:'Waves',title:'From ringing to rest',
 hint:'Move the damping ratio through 1. Scrub time on the blue curve and watch the point in the phase plane.',
 note:'The oscillator starts at x = 1 with zero velocity. Critical damping is the fastest return without overshoot for this initial condition.',
 initial:{z:.15,t:3.75},
 presets:[['No damping',{z:0,t:π/2}],['Underdamped',{z:.35,t:3.2}],['Critical',{z:1,t:2}],['Overdamped',{z:1.8,t:4}]],
 draw(s,g){
  const {z,t}=s,left=55,right=353,Y=128,scale=86,duration=12,O=[502,Y];
  const H=u=>oscillator(u,z),Q=u=>[left+(right-left)*u/duration,Y-scale*H(u)[0]];
  const phase=u=>{const [x,v]=H(u);return plus(O,[scale*x,-scale*v])};
  const [x,v]=H(t),q=Q(t),p=phase(t);
  g.link('ratio','Damping ratio','Oscillations disappear at ζ = 1. A still larger damping ratio makes the return slower.');
  g.link('time','Elapsed time','The initial displacement is 1 and the initial velocity is 0.');
  g.link('position','Displacement','The blue trace is x(t) for a unit mass and a spring of unit stiffness.');
  g.link('velocity','Velocity','In the phase plane, velocity is the vertical coordinate and displacement is the horizontal coordinate.');
  timeGrid(g,left,right,Y,scale,4,-1,1);
  for(let i=0;i<=4;i++)g.text([left+(right-left)*i/4,231],String(i*3),'muted',{size:15});
  g.text([right+12,Y],'t','muted',{italic:true});
  g.line([385,35],[385,244],'light',{w:1});
  g.line([405,Y],[599,Y],'muted',soft);g.line([O[0],34],[O[0],221],'muted',soft);
  g.text([610,Y],'x','muted',{italic:true});g.text([489,35],'v','muted',{italic:true});
  g.circle(O,scale,'light',{w:1.15});
  if(g.zoom>=1.5){
   for(let i=1;i<4;i++)g.circle(O,scale*i/4,'light',{w:1});
   if(z>0&&z<.95)for(const sign of [-1,1])g.poly(sample(100,-Math.log1p(-z*z)/(2*z),duration,u=>[Q(u)[0],Y-sign*scale*exp(-u*z)/sqrt(1-z*z)]),'muted',{...dash,opacity:.55});
  }
  const steps=g.zoom>=2.5?400:220;
  const a=sample(steps,0,duration,Q),b=sample(steps,0,duration,phase);
  g.poly(a,'blue',{w:2.5,key:'position'});
  g.poly(b,'green',{w:2.5,key:'velocity'});
  if(g.zoom>=2.5)for(let i=0;i<=duration;i++){
   g.dot(Q(i),'blue',{r:2.4,key:'position'});g.dot(phase(i),'green',{r:2.4,key:'velocity'});
  }
  g.line([q[0],Y-scale],[q[0],Y+scale],'gold',{...dash,key:'time'});
  g.line([q[0],Y],q,'blue',{w:2,key:'position'});
  g.line([p[0],Y],p,'gold',{...dash,key:'velocity'});
  g.line([O[0],p[1]],p,'gold',{...dash,key:'position'});
  g.dot(q,'gold',{r:5,key:'time'});g.dot(p,'gold',{r:5,key:'time'});
  const slide=(p,start,b)=>({t:g.snap(g.clamp(b.t+(p[0]-start[0])*duration/(right-left),0,duration),[0,π/2,π,τ,3*π,duration],.13/g.zoom)});
  g.handle('time',q,'Move through time',slide,{cursor:'ew-resize'});
  g.target('position',a,'Scrub the displacement curve',slide,{cursor:'ew-resize'});
  const choose=(p,start,b)=>{
   let t=b.t,score=Infinity;
   for(let i=0;i<=500;i++){
    const u=i*duration/500,[x,y]=phase(u),d=(x-p[0])**2+(y-p[1])**2+.3*(u-b.t)**2;
    if(d<score){score=d;t=u}
   }
   return {t};
  };
  g.handle('velocity',p,'Follow the phase curve',choose);
  g.target('velocity',b,'Follow the phase curve',choose);
  g.text([O[0],239],'Phase plane','muted',{size:16});
  const rail=u=>[123+221*u,294];
  g.text([87,294],'ζ','ink',{size:21,italic:true});
  g.line(rail(0),rail(2),'light',{w:3,key:'ratio'});
  g.line(rail(0),rail(z),'gold',{w:2.6,key:'ratio'});
  for(const i of [0,.5,1,1.5,2]){
   g.line(plus(rail(i),[0,-5]),plus(rail(i),[0,5]),'muted',{w:1.3});
   g.text(plus(rail(i),[0,22]),i===1?'1 · critical':String(i),'muted',{size:15});
  }
  const drag=(p,start,b)=>({z:g.snap(g.clamp(b.z+(p[0]-start[0])/221,0,2),[0,.25,.5,1,1.5,2],.016/g.zoom)});
  g.dot(rail(z),'gold',{key:'ratio',r:5});g.handle('ratio',rail(z),'Set the damping ratio',drag,{cursor:'ew-resize'});
  g.target('ratio',[rail(0),rail(2)],'Change the damping ratio',drag,{cursor:'ew-resize'});
  g.formula(['ratio','ζ ≈ '+fmt(g,z),'gold'],'    ',['time','t ≈ '+fmt(g,t),'ink'],'    ',['position','x ≈ '+fmt(g,x),'blue'],'    ',['velocity','v ≈ '+fmt(g,v),'green']);
  g.formula(['position','x″ + 2ζx′ + x = 0','blue'],'    ',['ratio',z===0?'Undamped':z===1?'Critical':z<1?'Underdamped':'Overdamped','gold']);
 }
});
})();
