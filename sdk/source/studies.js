{
// Singular configurations and multi-object picking.
const {PI,cos,sin,hypot,atan2,abs,sqrt}=Math,deg=a=>a*180/PI;
function grid(g,[x,y],r,unit){
 const n=g.zoom>=2.5?5:g.zoom>=1.5?2:1;
 for(let i=-r*n;i<=r*n;i++){
  const d=i*unit/n,m=i%n===0;
  const opts={w:i?1:1.3,opacity:m?1:.52};
  g.line([x+d,y-r*unit],[x+d,y+r*unit],i?'light':'muted',opts);
  g.line([x-r*unit,y+d],[x+r*unit,y+d],i?'light':'muted',opts);
 }
}
function ray(g,o,p,c,key){
 const a=atan2(p[1]-o[1],p[0]-o[0]);
 g.line(o,p,c,{w:2.6,key});
 if(dist(o,p)>13)g.poly([-.42,0,.42].map((q,i)=>i===1?p:[p[0]-10*cos(a+q),p[1]-10*sin(a+q)]),c,{w:2.6,key});
 g.dot(p,c,{key,r:3.5});
}
const at=(o,a,r)=>[o[0]+r*cos(a),o[1]-r*sin(a)], arc=(o,a,r)=>Array.from({length:65},(_,i)=>at(o,a*i/64,r));
const num=(v,g)=>f(v,2);
add({id:'turn',group:'Geometry',title:'A right angle by feel',
 hint:'Sweep B along the arc. Try stopping just short of 90° with Snap on, then hold Alt and try again.',
 note:'At 90° the projection vanishes. The dot product changes sign as the angle passes through a right angle.',
 initial:{a:PI*.34},presets:[['Acute',{a:PI/6}],['Right angle',{a:PI/2}],['Obtuse',{a:PI*2/3}],['Opposite',{a:PI}]],
 draw({a},g){
  const O=[305,270],r=185,B=at(O,a,r),A=at(O,0,r),H=[B[0],270],k='angle';
  const move=p=>({a:g.snap(atan2(Math.max(0,270-p[1]),p[0]-305),[0,30,45,60,90,120,135,150,180].map(v=>PI*v/180),.055,'special angle')});
  g.poly(arc(O,PI,r),'light',{w:1.5});
  const n=g.zoom>=2.5?90:g.zoom>=1.5?36:12;
  for(let i=0;i<=n;i++){
   const t=i*PI/n,big=abs(Math.sin(6*t))<1e-7;
   g.line(at(O,t,r+3),at(O,t,r+(big?11:7)),'muted',{w:1});
   if(big)g.text(at(O,t,r+32),Math.round(deg(t))+'°','muted',{size:14});
  }
  if(abs(a-PI/2)<1e-7)g.poly([[305,250],[325,250],[325,270]],'gold',{key:k});
  else g.poly(arc(O,a,40),'gold',{key:k});
  g.line(H,B,'green',{dash:'5 5',key:'proj'});g.line([110,270],O,'muted',{w:1});
  ray(g,O,A,'ink','base');ray(g,O,B,'blue',k);
  g.line(O,H,'green',{w:4,key:'proj'});g.dot(H,'green',{key:'proj'});g.dot(O,'ink');
  g.text([305,298],'O','ink',{italic:true});g.text([490,298],'A','ink',{italic:true});
  if(abs(a)>.2&&a<PI-.14)g.text(at(O,a+(a>PI/2?.105:-.105),r-23),'B','blue',{key:k,italic:true});
  g.text([305,330],abs(cos(a))<1e-8?'Perpendicular':cos(a)>0?'Positive projection':'Negative projection','green',{key:'proj',id:'angle-projection-status',caption:true,fixed:true});
  g.target(k,[O,B],'Rotate OB',move);g.handle(k,B,'Slide B on the semicircle',move);
  g.target('proj',[H,B],'Read the projection',null);
  g.link(k,'Angle θ','The moving vector has unit length.');g.link('proj','Dot product','The signed length of the projection is cos θ.');
  g.formula([k,'θ ≈ '+f(deg(a),1)+'°','blue'],['proj','cos θ ≈ '+num(cos(a),g),'green']);
 }});
add({id:'intersections',group:'Geometry',title:'When two circles touch',
 hint:'Drag the orange center along the line. Pause at each tangency, then vary the distance between the circles.',
 note:'The circles have radii 2 and 1. They intersect twice when 1 < d < 3. At d = 1 or d = 3 the two intersection points merge.',
 initial:{d:2.25},presets:[['Inside',{d:0}],['Internal touch',{d:1}],['Two crossings',{d:2}],['External touch',{d:3}],['Separate',{d:4}]],
 draw({d},g){
  const O=[220,178],u=64,P=[220+d*u,178],slide=([x])=>({d:g.snap(clamp((x-220)/u,0,4),[0,1,2,3,4],.10)});
  const main='center',cross='cross',n=d<1||d>3?0:d===1||d===3?1:2;
  g.line([58,178],[580,178],'light');g.circle(O,128,'blue',{fill:'blue',fillOpacity:.037,key:cross});g.circle(P,64,'gold',{fill:'gold',fillOpacity:.055,key:main});
  g.line(O,P,'gold',{w:2.8,key:main});g.dot(O,'blue');g.dot(P,'gold',{key:main});
  if(g.zoom>=1.5)for(let i=0;i<=4;i+=g.zoom>=2.5?.125:.5)g.line([220+64*i,175],[220+64*i,181],'muted',{w:1});
  if(n){
   const x=(d*d+3)/(2*d),h=sqrt(Math.max(0,4-x*x)),A=[220+u*x,178-u*h],B=[A[0],178+u*h];
   if(n===2)g.line(A,B,'green',{dash:'4 4',key:cross});
   for(const p of [A,B]){
    if(g.zoom>=1.5){g.line(O,p,'blue',{w:1,dash:'4 4'});g.line(P,p,'gold',{w:1,dash:'4 4'})}
    g.dot(p,'green',{key:cross,r:5});
   }
   if(g.zoom>=2.5)g.text([A[0],A[1]-14],'('+f(x,3)+', '+f(h,3)+')','green',{key:cross});
  }
  g.text([220,202],d<.45?'O = C'.replace(' = ',d===0?' = ':' ≈ '):'O','blue',{italic:true,id:'circle-center-name',caption:true});
  if(d>=.45)g.text([P[0],202],'C','gold',{italic:true,key:main});
  g.text([320,329],n===1?'Tangent circles':n===2?'Two intersections':d<1?'One circle lies inside the other':'Disjoint circles','green',{key:cross,id:'circle-status',caption:true,fixed:true});
  g.target(main,arc(P,2*PI,64),'Move the smaller circle',(p,start,b)=>slide([220+64*b.d+p[0]-start[0]]),{cursor:'ew-resize'});
  g.handle(main,P,'Set the center distance',slide,{cursor:'ew-resize'});
  g.target(cross,arc(O,2*PI,128),'Inspect the crossing count',null);
  g.link(main,'Distance d','The small circle moves horizontally, with fixed radius.');g.link(cross,'Common points','The critical distances are the sum and difference of the radii.');
  g.formula([main,'d ≈ '+num(d,g),'gold'],[cross,n+' common point'+(n===1?'':'s'),'green']);
 }});
add({id:'determinant',group:'Vectors',title:'Area and orientation',
 hint:'Drag either column vector. Make the two arrows coincide, then use Tab and the arrow keys to separate them.',
 note:'The determinant gives the signed area of the parallelogram. Collinear vectors collapse it to a segment, and reversing the orientation changes the sign.',
 initial:{a:1.5,b:.5,c:-.5,d:1.5},presets:[['Identity',{a:1,b:0,c:0,d:1}],['Shear',{a:1,b:0,c:1,d:1}],['Coincident',{a:1,b:1,c:1,d:1}],['Reflection',{a:-1,b:0,c:0,d:1}],['Zero column',{a:0,b:0}]],
 draw({a,b,c,d},g){
  const O=[267,180],u=42,p=(x,y)=>[267+u*x,180-u*y],A=p(a,b),B=p(c,d),D=p(a+c,b+d),v=a*d-b*c;
  grid(g,O,4,u);g.poly([O,A,D,B],v<0?'red':'green',{key:'area',closed:true,fill:v<0?'red':'green',fillOpacity:.11,w:1.5});
  for(const [key,tip,ink,x,y,other] of [['v',A,'blue','a','b',B],['w',B,'gold','c','d',A]]){
   const move=(q,start,s)=>{
    const snap=v=>g.snap(clamp(v,-2,2),[-2,-1,0,1,2],.08);
    let a=snap(s[x]+(q[0]-start[0])/u),b=snap(s[y]-(q[1]-start[1])/u);
    if(dist(p(a,b),other)<4){a=g.snap(a,[(other[0]-267)/u],.1,'coincident');b=g.snap(b,[(180-other[1])/u],.1,'coincident')}
    return {[x]:a,[y]:b};
   };
   ray(g,O,tip,ink,key);
   g.handle(key,tip,'Move vector '+key,move);g.target(key,[O,tip],'Translate the tip of '+key,move);
   if(g.zoom>=1.5)g.poly([O,[tip[0],180],tip],ink,{w:1,dash:'5 4',key});
   g.link(key,'Column '+key,key==='v'?'First column of the matrix.':'Second column of the matrix.');
  }
  g.dot(O,'ink');g.target('area',[A,D,B],'Inspect signed area',null);
  g.text([529,137],'det M','ink',{size:21,key:'area'});
  g.text([529,181],num(v,g),v<0?'red':'green',{size:32,key:'area'});
  g.text([529,224],abs(v)<1e-9?'Singular':v>0?'Positive':'Negative','muted',{size:16,id:'determinant-status',caption:true,fixed:true});
  g.link('area','Signed area','Its magnitude is the area of the image of a unit square.');
  g.formula(['v','v ≈ ('+num(a,g)+', '+num(b,g)+')','blue'],['w','w ≈ ('+num(c,g)+', '+num(d,g)+')','gold'],['area','det M ≈ '+num(v,g),v<0?'red':'green']);
 }});
add({id:'complex-square',group:'Vectors',title:'Squaring a complex number',
 hint:'Drag z inside the unit disk. Click the blue radius to switch to −z and watch the image on the right.',
 note:'Squaring doubles the angle and squares the distance from the origin. Opposite points have the same square. At zero the angle is undefined.',
 initial:{x:.68,y:.52},presets:[['Imaginary unit',{x:0,y:1}],['Opposite',{x:-.68,y:-.52}],['Zero',{x:0,y:0}],['Unit circle',{x:Math.SQRT1_2,y:Math.SQRT1_2}]],
 draw({x,y},g){
  const r=hypot(x,y),a=atan2(y,x),O=[167,173],C=[474,173],R=118,A=at(O,a,r*R),B=at(C,2*a,r*r*R);
  for(const [o,p,t,c,k,label] of [[O,A,a,'blue','z','z'],[C,B,2*a,'gold','w','z²']]){
   grid(g,o,g.zoom>=2.5?4:2,R/(g.zoom>=2.5?4:2));g.circle(o,R,'muted',{w:1.3});ray(g,o,p,c,k);
   if(r>.08)g.poly(arc(o,t,22),c,{w:1.3,key:k});
   g.text([o[0],327],label,c,{size:21,italic:true,key:k});
  }
  const move=([u,v])=>{
   const l=g.snap(Math.min(1,hypot(u-167,v-173)/R),[0,.5,1],.04);
   const t=g.snap(atan2(173-v,u-167),Array.from({length:9},(_,i)=>(i-4)*PI/4),.04,'standard angle');
   return {x:l*cos(t),y:l*sin(t)};
  };
  g.target('z',[O,A],'Switch to the opposite point',null,{click:s=>({x:-s.x,y:-s.y})});g.handle('z',A,'Drag within the unit disk',move);
  g.target('w',[C,B],'Inspect the image',null);
  g.link('z','Input','The unit disk constrains the radius to 1 or less.');g.link('w','Square','Real part x² − y², imaginary part 2xy.');
  const complex=(x,y)=>num(x,g)+(y<-1e-9?' − ':' + ')+num(abs(y),g)+'i';
  g.formula(['z','z ≈ '+complex(x,y),'blue'],'→',['w','z² ≈ '+complex(x*x-y*y,2*x*y),'gold']);
  if(g.zoom>=1.5)g.formula(['z','|z| ≈ '+num(r,g),'blue'],r?'arg z ≈ '+f(deg(a),1)+'°':'Undefined angle',['w','|z²| ≈ '+num(r*r,g),'gold']);
 }});
}
