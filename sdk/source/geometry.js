{
// Shared helpers for cartesian diagrams. Coordinates are in viewBox units.
const {PI:pi,cos,sin,atan2,abs,hypot}=Math, tau=2*pi;
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const polar=(c,r,a)=>[c[0]+r*cos(a),c[1]-r*sin(a)];
const arc=(c,r,a,b)=>seq(60,t=>polar(c,r,a+(b-a)*t));
const frac=(g)=>2;
const dash={w:1.4,dash:'5 5'};
const click=(name)=>({click:s=>({[name]:1-s[name]})});
const slide={cursor:'ew-resize'};
function arrow(g,a,b){
  const t=atan2(a[1]-b[1],b[0]-a[0]);
  g.line(a,b,'muted',{w:1.2});
  g.poly([polar(b,7,t+pi-.4),b,polar(b,7,t+pi+.4)],'muted',{w:1.2});
}
function relation(g,t,d=frac(g)){
  const value=g.f(t,d);
  return (Math.abs(t-Number(value.replace('−','-')))<1e-9?' = ':' ≈ ')+value;
}
function degrees(g,t){return relation(g,t*180/pi,frac(g)-1)+'°'}
function familiarAngles(g,t){
  const a=[],parts=[0,pi/6,pi/4,pi/3];
  for(let k=0;k<4;k++)for(const p of parts)a.push(p+k*pi/2);
  return g.snap(t,[...a,tau],.045,'standard angle');
}
function piTicks(g,origin,length,baseline,labelsAt){
  const n=g.zoom>=2.5?24:g.zoom>=1.5?12:4;
  for(let i=0;i<=n;i++){
    const x=origin+length*i/n, major=i%(n/4)===0;
    const l=major?5:3;
    g.line([x,baseline-l],[x,baseline+l],'muted',{w:1});
    if(major)g.text([x,labelsAt],['0','π/2','π','3π/2','2π'][4*i/n],'muted',{size:16});
    else if(g.zoom>=2.5&&i%2===0){
      const j=i/2,k=j%2?6:3;
      g.text([x,labelsAt],(j*k/6===1?'':j*k/6)+'π/'+k,'muted',{size:14});
    }
  }
}

add({
  id:'unit-wave',group:'Geometry',title:'A circle draws a wave',
  hint:'Move P around the circle or drag Q along the wave. Click the curve to switch between sine and cosine.',
  note:'The height of P gives sin θ and its horizontal coordinate gives cos θ. A full turn traces one period.',
  initial:{theta:pi/3,cosine:0},
  presets:[['Quarter turn',{theta:pi/2}],['Half turn',{theta:pi}],['Third quadrant',{theta:5*pi/4}],['Cosine',{cosine:1,theta:5*pi/3}]],
  draw(s,g){
    const t=s.theta,u=s.cosine?cos:sin,name=s.cosine?'cos':'sin',val=u(t);
    const C=[148,178],R=98,P=polar(C,R,t),x=a=>319+a/tau*266,y=a=>178-R*u(a);
    const foot=s.cosine?[P[0],178]:[148,P[1]],Q=[x(t),y(t)],wave=seq(144,h=>[x(h*tau),y(h*tau)]);
    const angleAt=p=>{let a=atan2(C[1]-p[1],p[0]-C[0]);if(a<0)a+=tau;return {theta:familiarAngles(g,a)}};
    const onGraph=p=>({theta:familiarAngles(g,g.clamp((p[0]-319)/266,0,1)*tau)});
    g.text([148,37],'Unit circle','ink',{size:19});
    g.text([452,37],name+' θ','blue',{size:21,italic:true,key:'wave',id:'wave-heading',caption:true,fixed:true});
    arrow(g,[29,178],[272,178]);arrow(g,[148,295],[148,60]);
    g.circle(C,R,'ink',{w:1.8,key:'theta'});
    if(g.zoom>=1.5)for(let i=0,n=g.zoom>=2.5?72:24;i<n;i++){
      const a=i*tau/n;
      g.line(polar(C,R-3,a),polar(C,R+3,a),'muted',{w:1});
    }
    arrow(g,[302,178],[608,178]);arrow(g,[319,293],[319,59]);
    for(let sign of [-1,1]){
      const b=178-R*sign;
      g.text([304,b],sign===1?'1':'−1','muted',{anchor:'end',size:16});
      g.line([319,b],[585,b],'light',dash);
    }
    piTicks(g,319,266,178,309);
    g.poly(wave,'blue',{w:2.4,key:'wave'});
    g.poly(arc(C,29,0,t),'gold',{w:2.2,key:'theta'});
    g.line(C,P,'gold',{w:2.5,key:'theta'});
    g.line(foot,P,'muted',dash);
    g.line(C,foot,'blue',{w:3.5,key:'wave'});
    if(!s.cosine)g.line(P,Q,'blue',{...dash,key:'sample',opacity:.6});
    g.line([Q[0],178],Q,'blue',{key:'sample',w:3});
    g.dot(C,'ink');g.dot(foot,'blue',{r:3,key:'wave'});g.dot(P,'gold',{key:'theta'});g.dot(Q,'blue',{key:'sample'});
    const labelP=polar(C,R+18,t);
    if(Math.abs(labelP[0]-C[0])<11)labelP[0]+=labelP[0]<C[0]?-14:14;
    if(Math.abs(labelP[1]-C[1])<10)labelP[1]+=labelP[1]<C[1]?-14:14;
    g.text(labelP,'P','gold',{italic:true,key:'theta'});
    const slope=s.cosine?-sin(t):cos(t);
    const labelSide=Q[0]<344?1:val*slope>0?-1:1;
    g.text([Q[0]+12*labelSide,Q[1]+(val<0?17:-17)],'Q','blue',{italic:true,key:'sample'});
    if(g.zoom>=2.5)g.text([452,285],'θ ≈ '+g.f(t,4)+' rad','gold',{size:15,key:'theta'});
    g.link('theta','Angle θ','The radius makes a counterclockwise angle from the positive horizontal axis.');
    g.link('wave','The '+(s.cosine?'cosine':'sine')+' function','The blue coordinate on the circle becomes a height on the graph.');
    g.link('sample','Point Q','The graph uses the same angle as P, measured in radians.');
    g.target('wave',wave,s.cosine?'Show sine':'Show cosine',null,click('cosine'));
    g.handle('theta',P,'Move P around the circle',angleAt);
    g.handle('sample',Q,'Slide Q along the wave',onGraph,slide);
    g.formula(['theta','θ'+degrees(g,t),'gold'],'    ',['wave',name+' θ','blue'],' ≈ ',['sample',g.f(val,frac(g)),'blue']);
  }
});

add({
  id:'slope-map',group:'Calculus',title:'Where slopes become heights',
  hint:'Drag either point through x = 0. Click the tangent to show its rise and run.',
  note:'For f(x) = x² the slope is 2x. The tangent is horizontal where the derivative crosses zero.',
  initial:{x:.8,show:0},
  presets:[['Falling',{x:-1.25,show:1}],['Flat',{x:0,show:1}],['Rising',{x:1.5,show:1}]],
  draw(s,g){
    const a=s.x,m=2*a,X=x=>166+57*x,Y=y=>245-44*y,U=x=>469+57*x,V=y=>177-27*y;
    const P=[X(a),Y(a*a)],Q=[U(a),V(m)],T=x=>[X(x),Y(m*x-a*a)];
    const slope=seq(140,h=>T(4*h-2)).filter(p=>p[1]>=57&&p[1]<=287);
    const curve=seq(96,h=>{const z=4*h-2;return [X(z),Y(z*z)]});
    const coords=(p,c)=>({x:g.snap(g.clamp((p[0]-c)/57,-2,2),[-2,-1.5,-1,-.5,0,.5,1,1.5,2],.07)});
    g.text([166,33],'f(x) = x²','blue',{size:20,italic:true,key:'point',fixed:true});
    g.text([469,33],'f ′(x) = 2x','green',{size:20,italic:true,key:'derivative',fixed:true});
    for(const [x,y,k] of [[X,Y,44],[U,V,27]]){
      arrow(g,[x(-2)-13,y(0)],[x(2)+19,y(0)]);arrow(g,[x(0),298],[x(0),53]);
      const n=g.zoom>=2.5?4:g.zoom>=1.5?2:1;
      for(let j=-2*n;j<=2*n;j++){
        const b=j/n,px=x(b);
        g.line([px,y(0)-3],[px,y(0)+3],'muted',{w:1});
        if(j%n===0&&j)g.text([px,314],String(b),'muted',{size:16});
      }
      for(let j=-4*n;j<=4*n;j++){
        const py=y(0)-k*j/n;
        if(py<60||py>286||!j)continue;
        g.line([x(0)-3,py],[x(0)+3,py],'muted',{w:1});
        if(j%(n*2)===0)g.text([x(-2)-12,py],String(j/n).replace('-','−'),'muted',{size:14,anchor:'end'});
      }
    }
    g.poly(curve,'blue',{w:2.6,key:'point'});
    g.line([U(-2),V(-4)],[U(2),V(4)],'green',{w:2.6,key:'derivative'});
    g.line([P[0],Y(0)],P,'blue',{...dash,key:'point'});
    g.line([Q[0],V(0)],Q,'green',{...dash,key:'derivative'});
    g.line([U(0),Q[1]],Q,'green',{...dash,key:'derivative'});
    g.poly(slope,'gold',{w:2.3,key:'slope'});
    if(s.show){
      const dx=a>0?-1:1,B=T(a+dx),D=[B[0],P[1]];
      g.poly([P,D,B],'gold',{...dash,fill:'gold',fillOpacity:.09,key:'slope'});
      g.text([(D[0]+P[0])/2,P[1]-15],dx>0?'+1':'−1','gold',{key:'slope'});
      g.text([B[0]+dx*9,B[1]+14],g.f(dx*m,frac(g)),'gold',{anchor:dx>0?'start':'end',key:'slope'});
    }
    g.dot(P,'blue',{key:'point'});g.dot(Q,'green',{key:'derivative'});
    g.link('point','Input and value','The blue point has coordinates (x, x²).');
    g.link('slope','Slope of the tangent','Divide the signed vertical change by the signed horizontal change.');
    g.link('derivative','Derivative at x','This height records the tangent slope on the left.');
    g.target('slope',slope,s.show?'Hide rise and run':'Show rise and run',null,click('show'));
    g.handle('point',P,'Slide along the parabola',p=>coords(p,166),slide);
    g.handle('derivative',Q,'Move along the derivative',p=>coords(p,469),slide);
    g.formula(['point','x'+relation(g,a),'blue'],'    ',['slope','slope','gold'],' = ',['derivative','f ′(x)'+relation(g,m),'green']);
  }
});

add({
  id:'accumulation',group:'Calculus',title:'When area cancels out',
  hint:'Drag the boundary past π. Click the lower curve to compare signed and total area.',
  note:'The integral of sine over a full turn is zero. Adding the two areas without their signs gives four.',
  initial:{t:1.48*pi,total:0},
  presets:[['First half',{t:pi}],['Full period',{t:tau}],['Unsigned',{t:tau,total:1}]],
  draw(s,g){
    const X=a=>80+a/tau*481,Y=a=>112-43*sin(a),t=s.t;
    const A=a=>s.total&&a>pi?3+cos(a):1-cos(a),B=a=>299-A(a)*(s.total?20:40);
    const chart=(a,b,y)=>seq(96,u=>[X(a+(b-a)*u),y(a+(b-a)*u)]);
    const subarea=(a,b,col,key)=>g.poly([[X(a),112],...chart(a,b,Y),[X(b),112]],'none',{closed:true,fill:col,fillOpacity:.24,key});
    const P=[X(t),Y(t)],Q=[X(t),B(t)],curve=chart(0,tau,B),line=[[X(t),56],[X(t),302]];
    const move=p=>({t:familiarAngles(g,g.clamp((p[0]-80)/481,0,1)*tau)});
    g.text([80,34],'sin x','blue',{anchor:'start',italic:true,size:19,key:'boundary',fixed:true});
    g.text([80,191],s.total?'Total area':'Signed area','green',{anchor:'start',size:18,key:'area',fixed:true,id:'area-heading',caption:true});
    for(const [y,lo,hi] of [[112,164,54],[299,305,213]]){
      arrow(g,[67,y],[584,y]);arrow(g,[80,lo],[80,hi]);
    }
    for(const b of [1,-1])g.text([60,112-43*b],b<0?'−1':'1','muted',{size:15});
    for(let j=1;j<=(s.total?4:2);j++)g.text([60,299-j*(s.total?20:40)],String(j),'muted',{size:15});
    piTicks(g,80,481,299,324);
    g.line([X(pi),64],[X(pi),299],'light',dash);
    subarea(0,Math.min(t,pi),'blue','positive');
    if(t>pi)subarea(pi,t,'gold','negative');
    else g.dot([X(pi),112],'gold',{r:2.2,key:'negative'});
    g.poly(chart(0,tau,Y),'blue',{w:2.4,key:'boundary'});
    g.poly(curve,'green',{w:2.4,key:'area'});
    g.poly(line,'ink',{...dash,key:'boundary'});
    if(g.zoom>=1.5){
      for(let j=1;j<=3;j++){
        g.line([X(j*pi/2),62],[X(j*pi/2),299],'muted',{...dash,opacity:.3});
      }
      if(g.zoom>=2.5){
        const m=(s.total?abs(sin(t)):sin(t))*(s.total?20:40)*tau/481;
        g.line([Q[0]-30,Q[1]+30*m],[Q[0]+30,Q[1]-30*m],'gold',{key:'area'});
      }
    }
    g.dot(P,'blue',{key:'boundary'});g.dot(Q,'green',{key:'area'});
    g.link('positive','Above the axis','This region contributes positively under either convention.');
    g.link('negative','Below the axis','The integral subtracts this area. Total area adds its magnitude.');
    g.link('boundary','Upper limit','Both graphs use the same upper limit t.');
    g.link('area','Accumulated area','The slope here equals '+(s.total?'|sin t|.':'sin t.'));
    g.target('boundary',line,'Move the upper bound',move,slide);
    g.target('area',curve,s.total?'Show signed area':'Show total area',null,click('total'));
    g.handle('boundary',P,'Slide the boundary',move,slide);
    g.handle('area',Q,'Trace accumulated area',move,slide);
    const f=v=>g.f(v,frac(g));
    g.formula(['boundary','t ≈ '+f(t),'blue'],'    ',['positive',f(1-cos(Math.min(t,pi))),'blue'],s.total?' + ':' − ',['negative',f(t>pi?1+cos(t):0),'gold'],' ≈ ',['area',f(A(t)),'green']);
  }
});

add({
  id:'riemann',group:'Calculus',title:'How rectangles estimate an area',
  hint:'Drag the sample point on the number line to adjust n. Click the curve to cycle through sampling rules.',
  note:'On [0, 2], left endpoints underestimate the integral of x². Right endpoints overestimate it. Try both with just two rectangles.',
  initial:{n:6,method:0},
  presets:[['Left, n = 2',{n:2}],['Right, n = 2',{n:2,method:2}],['Midpoints',{method:1}],['Fine mesh',{n:32,method:1}]],
  draw(s,g){
    const X=x=>74+174*x,Y=y=>244-y*46,n=s.n,h=2/n,m=s.method/2;
    const curve=seq(90,u=>[X(2*u),Y(4*u*u)]),rule=['Left','Midpoint','Right'][s.method];
    const A=[74,312],B=[557,312],P=lerp(A,B,(n-1)/31);
    arrow(g,[60,244],[446,244]);arrow(g,[74,258],[74,37]);
    for(let k=0;k<=4;k++)g.text([53,Y(k)],String(k),'muted',{size:15});
    for(let k=1;k<=2;k++)g.text([X(k),261],String(k),'muted',{size:15});
    let sum=0;
    for(let i=0;i<n;i++){
      const a=X(i*h),b=X((i+1)*h),v=((i+m)*h)**2,y=Y(v);
      sum+=v*h;
      g.poly([[a,Y(0)],[a,y],[b,y],[b,Y(0)]],'blue',{closed:true,w:1.1,fill:'blue',fillOpacity:.13,key:'sum'});
      g.dot([X((i+m)*h),y],'gold',{r:n>16?2:3,key:'sample'});
      if(g.zoom>=1.5)g.line([X((i+m)*h),y],[X((i+m)*h),Y(0)],'gold',{...dash,key:'sample'});
      if(g.zoom>=2.5&&n<=16&&v>.6)g.text([(a+b)/2,(y+244)/2],g.f(v,2),'blue',{key:'sum',size:14});
    }
    g.poly(curve,'gold',{w:2.3,key:'sample'});
    g.text([525,61],'f(x) = x²','gold',{italic:true,size:22,key:'sample'});
    g.text([525,99],rule+' rule','gold',{size:18,key:'sample',id:'riemann-rule',caption:true,fixed:true});
    g.text([525,150],'Exact area','ink');g.text([525,177],'8 / 3','ink',{size:22});
    g.text([525,220],'Estimate','blue',{key:'sum'});g.text([525,247],g.f(sum,4),'blue',{size:22,key:'sum'});
    g.line(A,B,'light',{w:3});g.line(A,P,'blue',{w:3,key:'n'});
    for(const k of [1,4,8,16,24,32]){
      const x=lerp(A,B,(k-1)/31)[0];
      g.line([x,307],[x,317],'muted',{w:1.3});g.text([x,331],String(k),'muted',{size:14});
    }
    g.text([44,312],'n','ink',{italic:true});g.dot(P,'blue',{key:'n'});
    g.link('sample','Sampling rule','The orange dots show where each rectangle gets its height.');
    g.link('sum','Sum of areas','Each rectangle has width 2/n and height equal to the square of its sample point.');
    g.link('n','Number of rectangles','This count takes whole values from 1 through 32.');
    const count=p=>({n:Math.round(g.snap(g.clamp(1+(p[0]-74)*31/483,1,32),[1,2,4,8,16,32],.65))});
    g.handle('n',P,'Adjust the partition count',count,{...slide,step:15.58});
    g.target('sample',curve,'Change the sampling rule',null,{click:s=>({method:(s.method+1)%3})});
    g.formula(['n','n = '+n,'blue'],'    ',['sample',rule,'gold'],'    ',['sum','error ≈ '+g.f(sum-8/3,4),'blue']);
  }
});

add({
  id:'pythagoras',group:'Geometry',title:'Squares on a right triangle',
  hint:'Drag the blue and green vertices. Click the hypotenuse to hide or reveal the squares.',
  note:'Each square has area equal to the square of its side length. Try a 3, 4, 5 triangle, then change one side.',
  initial:{a:5,b:4,show:1},
  presets:[['3, 4, 5',{a:3,b:4}],['Isosceles',{a:6,b:6}],['Long base',{a:6,b:2}],['Bare triangle',{show:0}]],
  draw(s,g){
    const u=16.5,x=208,y=228,a=s.a*u,b=s.b*u,c=hypot(s.a,s.b);
    const O=[x,y],A=[x+a,y],B=[x,y-b];
    const squares=[
      ['a','blue',[O,A,[x+a,y+a],[x,y+a]]],
      ['b','green',[O,B,[x-b,y-b],[x-b,y]]],
      ['c','gold',[B,A,[x+a+b,y-a],[x+b,y-b-a]]]
    ];
    if(s.show)for(const [key,color,points] of squares){
      g.poly(points,color,{closed:true,fill:color,fillOpacity:.12,key});
      const center=lerp(points[0],points[2],.5);
      const n=key==='c'?c:s[key];
      if(g.zoom>=1.5){
        const step=g.zoom>=2.5?.5:1;
        for(let i=step;i<n-1e-8;i+=step)for(let j of [0,1]){
          g.line(lerp(points[j],points[j+1],i/n),lerp(points[(j+3)%4],points[(j+2)%4],i/n),color,{w:.7,opacity:.5,key});
        }
      }
      g.text(center,key+'²',color,{size:21,italic:true,key});
    }
    g.poly([[x,y-12],[x+12,y-12],[x+12,y]],'ink',{w:1.3});
    g.line(O,A,'blue',{key:'a',w:3});g.line(O,B,'green',{key:'b',w:3});g.line(A,B,'gold',{key:'c',w:3});
    g.dot(O,'ink');g.dot(A,'blue',{key:'a'});g.dot(B,'green',{key:'b'});
    for(const [i,key,v,col] of [[0,'a',s.a,'blue'],[1,'b',s.b,'green'],[2,'c',c,'gold']])
      g.text([485,124+46*i],key+relation(g,v),col,{size:21,anchor:'start',key});
    g.link('a','Horizontal leg','The blue square has area a².');
    g.link('b','Vertical leg','The green square has area b².');
    g.link('c','Hypotenuse','The orange square covers the same area as the other two combined.');
    const length=v=>g.snap(g.clamp(v,2,6),[2,3,4,5,6],.16);
    g.handle('a',A,'Adjust the horizontal leg',p=>({a:length((p[0]-x)/u)}),slide);
    g.handle('b',B,'Adjust the vertical leg',p=>({b:length((y-p[1])/u)}),{cursor:'ns-resize'});
    g.target('c',[A,B],s.show?'Hide the squares':'Reveal the squares',null,click('show'));
    g.formula(['a','a²','blue'],' + ',['b','b²','green'],' = ',['c','c²','gold']);
    g.formula(['a',g.f(s.a*s.a,frac(g)),'blue'],' + ',['b',g.f(s.b*s.b,frac(g)),'green'],abs(s.a%1)+abs(s.b%1)<1e-9?' = ':' ≈ ',['c',g.f(c*c,frac(g)),'gold']);
  }
});

add({
  id:'ellipse-foci',group:'Geometry',title:'Two distances, one constant',
  hint:'Move P around the ellipse, then drag F₂ inward. Watch how the two lengths share the same total.',
  note:'The focal distances always add up to twice the semi-major axis. Here that total is ten units, even when the two foci coincide.',
  initial:{angle:pi/3,c:3.8},
  presets:[['Top',{angle:pi/2}],['Circle',{c:0}],['Narrow ellipse',{c:4.7,angle:pi*.84}],['Vertex',{angle:pi,c:3}]],
  draw(s,g){
    const X=210,Y=162,u=24,a=5*u,b=u*Math.sqrt(25-s.c*s.c),c=s.c*u;
    const p=t=>[X+a*cos(t),Y-b*sin(t)],P=p(s.angle),L=[X-c,Y],R=[X+c,Y];
    const d=5+s.c*cos(s.angle),E=[X-a,319],F=[X+a,319],M=lerp(E,F,d/10);
    g.line([X-a,Y],[X+a,Y],'light',dash);
    g.line([X,Y-b],[X,Y+b],'light',dash);
    g.poly(seq(180,t=>p(t*tau)),'ink',{closed:true,key:'point',w:2});
    if(g.zoom>=1.5){
      const m=g.zoom>=2.5?.25:1;
      for(let i=-5;i<=5;i+=m)g.line([X+i*u,Y-4],[X+i*u,Y+4],'muted',{w:.8});
    }
    for(const [q,key,col] of [[L,'first','blue'],[R,'focus','green']]){
      g.line(q,P,col,{w:2.6,key});g.dot(q,col,{key});
    }
    g.dot(P,'ink',{key:'point'});
    const theta=atan2(Y-P[1],P[0]-X);
    g.text(polar(P,17,theta),'P','ink',{italic:true,key:'point',follow:P,id:'ellipse-P'});
    const dy=P[1]>Y?-19:19;
    if(c<16)g.text([X,Y+dy],c===0?'F₁ = F₂':'F₁  F₂','ink',{key:'focus'});
    else {
      g.text([L[0],Y+dy],'F₁','blue',{italic:true,key:'first',follow:L,id:'ellipse-F1'});
      g.text([R[0],Y+dy],'F₂','green',{italic:true,key:'focus',follow:R,id:'ellipse-F2'});
    }
    g.line(E,M,'blue',{w:6,key:'first'});g.line(M,F,'green',{w:6,key:'focus'});
    g.dot(M,'ink',{key:'point'});
    g.text([467,75],'Major axis','muted',{key:'point',fixed:true});
    g.text([467,103],'2a = 10','ink',{key:'point',size:21,fixed:true});
    g.text([467,151],'Minor axis','muted',{key:'point',fixed:true});
    g.text([467,179],'2b'+relation(g,2*b/u),'ink',{key:'point',size:21,fixed:true,id:'ellipse-minor-value'});
    g.text([467,227],'Distance between foci','muted',{key:'focus',fixed:true});
    g.text([467,255],'2c'+relation(g,2*s.c),'green',{key:'focus',size:21,fixed:true,id:'ellipse-focus-value'});
    g.link('first','Distance to F₁','The blue segment and the blue portion of the bar have the same length.');
    g.link('focus','Distance to F₂','Moving F₂ also moves F₁ by symmetry. The major axis stays fixed.');
    g.link('point','Point on the ellipse','A taut string from one focus to the other traces this curve.');
    g.handle('point',P,'Trace the ellipse',q=>{let t=atan2((Y-q[1])/b,(q[0]-X)/a);if(t<0)t+=tau;return {angle:familiarAngles(g,t)}});
    g.handle('focus',R,'Move both foci symmetrically',q=>({c:g.snap(g.clamp((q[0]-X)/u,0,4.7),[0,1,2,3,4,4.7],.10)}),slide);
    g.formula(['first','PF₁'+relation(g,d),'blue'],'    ',['focus','PF₂'+relation(g,10-d),'green']);
    g.formula(['point','PF₁ + PF₂ = 10','ink']);
  }
});

add({
  id:'inscribed',group:'Geometry',title:'Two angles on one arc',
  hint:'Move P along its arc. Drag B to change the chord or click the chord to switch sides.',
  note:'The inscribed angle is half the central angle on the arc opposite P. A diameter always gives a right angle at P.',
  initial:{half:pi/3,phase:.18,other:0},
  presets:[['Diameter',{half:pi/2}],['Opposite arc',{other:1}],['Small angle',{half:pi/6,phase:-.52}],['Symmetry',{phase:0}]],
  draw(s,g){
    const O=[209,180],R=125,h=s.half,alpha=s.other?pi-h:h;
    const start=-pi/2-h,end=-pi/2+h,mid=s.other?-pi/2:pi/2;
    // Leave enough room between P and the two ends of the chord.
    const spread=pi-alpha-.22,theta=mid+spread*s.phase;
    const A=polar(O,R,start),B=polar(O,R,end),P=polar(O,R,theta);
    const ray=(c,q)=>atan2(c[1]-q[1],q[0]-c[0]);
    const u=ray(P,A),v=ray(P,B),dv=atan2(sin(v-u),cos(v-u));
    const a=s.other?end:start,b=s.other?start+tau:end;
    const rp=Math.min(29,hypot(P[0]-A[0],P[1]-A[1])*.55,hypot(P[0]-B[0],P[1]-B[1])*.55);
    g.circle(O,R,'muted',{w:1.5});
    g.poly(arc(O,R,a,b),'gold',{w:3.4,key:'central'});
    if(g.zoom>=1.5){
      const n=g.zoom>=2.5?72:24;
      for(let i=0;i<n;i++){
        const angle=tau*i/n;
        g.line(polar(O,R-3,angle),polar(O,R+3,angle),'muted',{w:1});
      }
    }
    g.line(A,B,'ink',{w:1.7,key:'chord'});
    g.poly([A,O,B],'gold',{key:'central',w:1.9});
    g.poly([A,P,B],'blue',{key:'vertex',w:2.3});
    g.poly([O,...arc(O,31,a,b)],'gold',{key:'central',fill:'gold',fillOpacity:.2,w:1.4});
    g.poly([P,...arc(P,rp,u,u+dv)],'blue',{key:'vertex',fill:'blue',fillOpacity:.17,w:1.4});
    g.dot(O,'gold',{key:'central'});g.dot(A,'ink',{key:'chord'});
    g.dot(B,'ink',{key:'chord'});g.dot(P,'blue',{key:'vertex'});
    for(const [t,name,col,key] of [[start,'A','ink','chord'],[end,'B','ink','chord'],[theta,'P','blue','vertex']])
      g.text(polar(O,R+17,t),name,col,{italic:true,key});
    g.text([O[0]-12,O[1]-17],'O','gold',{italic:true,key:'central'});
    g.text([481,100],'Central angle','gold',{key:'central',size:19});
    g.text([481,139],'∠AOB'+degrees(g,2*alpha),'gold',{key:'central',size:21});
    g.text([481,210],'Inscribed angle','blue',{key:'vertex',size:19});
    g.text([481,249],'∠APB'+degrees(g,alpha),'blue',{key:'vertex',size:21});
    g.link('vertex','Inscribed angle','P can move along its arc while its angle stays fixed.');
    g.link('central','Central angle','The orange arc excludes P. Its central angle can exceed 180°.');
    g.link('chord','Chord AB','Switching sides replaces the inscribed angle by its supplement.');
    g.target('chord',[A,B],'Move P to the other arc',null,click('other'));
    g.handle('vertex',P,'Move P along its arc',p=>{
      const dt=ray(O,p)-mid;
      return {phase:g.snap(g.clamp(atan2(sin(dt),cos(dt))/spread,-1,1),[0],.04,'arc midpoint')};
    });
    g.handle('chord',B,'Vary the chord symmetrically',p=>({
      half:g.snap(g.clamp(atan2(p[0]-O[0],p[1]-O[1]),pi/6,pi/2),[pi/6,pi/4,pi/3,pi/2],.04,'standard angle')
    }));
    g.formula(['central','∠AOB','gold'],' = 2 × ',['vertex','∠APB','blue']);
  }
});

add({
  id:'bezier',group:'Geometry',title:'Constructing a Bézier curve',
  hint:'Bend the curve by moving B. Drag the orange point or the lower marker to vary t. Click the curve to toggle the construction.',
  note:'U and V divide AB and BC in the same proportion. Dividing UV by that proportion again gives the curve point P.',
  initial:{x:265,y:52,t:.4,show:1},
  presets:[['Midpoint',{t:.5}],['Collinear',{x:320,y:213}],['Second half',{x:469,y:62,t:.76}],['Endpoint',{t:1}]],
  draw(s,g){
    const A=[80,243],B=[s.x,s.y],C=[560,183],t=s.t;
    const curvePoint=r=>lerp(lerp(A,B,r),lerp(B,C,r),r);
    const U=lerp(A,B,t),V=lerp(B,C,t),P=curvePoint(t),curve=seq(100,curvePoint);
    const L=[80,306],R=[560,306],T=lerp(L,R,t);
    const snap=v=>g.snap(g.clamp(v,0,1),[0,.25,.5,.75,1],.018);
    g.poly([A,B,C],'muted',{...dash,key:'bend'});
    g.poly(curve,'blue',{w:2.7,key:'curve'});
    if(g.zoom>=1.5){
      const n=g.zoom>=2.5?20:10;
      for(let i=1;i<n;i++)g.dot(curvePoint(i/n),'blue',{r:2.2,key:'curve'});
    }
    if(s.show){
      g.line(A,U,'green',{key:'t',w:2});g.line(B,V,'green',{key:'t',w:2});
      g.line(U,V,'gold',{key:'sample',w:2.1});
      if(g.zoom>=2.5){
        const dx=(V[0]-U[0])*.08,dy=(V[1]-U[1])*.08;
        g.line([U[0]-dx,U[1]-dy],[V[0]+dx,V[1]+dy],'gold',{...dash,key:'sample'});
      }
      for(const [p,name] of [[U,'U'],[V,'V']]){
        g.dot(p,'green',{key:'t'});
        if(t>.09&&t<.91&&hypot(p[0]-P[0],p[1]-P[1])>27)
          g.text([p[0],p[1]-16],name,'green',{italic:true,key:'t'});
      }
    }
    for(const [p,name] of [[A,'A'],[B,'B'],[C,'C']]){
      g.dot(p,'ink',{key:'bend'});
      g.text([p[0],p[1]+(name==='B'?-17:18)],name,'ink',{italic:true,key:'bend'});
    }
    g.dot(P,'gold',{key:'sample'});
    if(t>.07&&t<.93&&hypot(P[0]-B[0],P[1]-B[1])>26)
      g.text([P[0],P[1]+19],'P','gold',{italic:true,key:'sample'});
    g.line(L,R,'light',{w:3});g.line(L,T,'green',{key:'t',w:3});
    g.text([46,306],'t','ink',{italic:true,size:18});
    for(let j=0;j<5;j++){
      const x=lerp(L,R,j/4)[0];
      g.line([x,301],[x,311],'muted',{w:1});g.text([x,327],['0','¼','½','¾','1'][j],'muted',{size:16});
    }
    g.dot(T,'green',{key:'t'});
    g.link('bend','Control point B','Moving B changes the bend while A and C stay fixed.');
    g.link('t','Interpolation fraction','At t = 0.5 each interpolation takes a midpoint.');
    g.link('sample','Curve point P','The line through U and V is tangent to the curve at P.');
    g.link('curve','Quadratic Bézier curve','This curve runs from A to C and generally misses its control point B.');
    g.target('curve',curve,s.show?'Hide the construction':'Reveal the construction',null,click('show'));
    g.handle('bend',B,'Bend the curve',p=>{
      const x=g.snap(g.clamp(p[0],140,500),[320],6,'centered');
      return {x,y:g.snap(g.clamp(p[1],49,250),[243-(x-80)/8],5,'collinear')};
    });
    g.handle('sample',P,'Trace the curve',p=>{
      // x is monotonic because the control point remains between A and C.
      let lo=0,hi=1;
      for(let i=0;i<24;i++){
        const mid=(lo+hi)/2;
        if(curvePoint(mid)[0]<p[0])lo=mid;else hi=mid;
      }
      return {t:snap((lo+hi)/2)};
    },slide);
    g.handle('t',T,'Change the fraction',p=>({t:snap((p[0]-80)/480)}),slide);
    g.formula(['t','t'+relation(g,t),'green'],'    ',['sample','P','gold'],' = ',['curve','(1 − t) U + t V','blue']);
  }
});
}
