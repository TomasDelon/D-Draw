'use strict'
function plane({line,arrow,point,label,blue:B,green:G,gold:A,ink:W,dim:D},t){
 let s=''
 const L=(a,b,c=W,w=1.6,d='')=>{s+=line(...a,...b,c,w,d)}
 const V=(a,b,c=W)=>{s+=arrow(...a,...b,c,2)}
 const P=(a,c=A)=>{s+=point(...a,c)}
 const T=(id,a,c=W)=>{s+=label(id,...a,c)}
 const C=([x,y],r,c=D,f=0)=>{s+='<circle cx="'+x+'" cy="'+y+'" r="'+Math.abs(r)+'" stroke="'+c+'" stroke-width="1.5" fill="'+c+'" fill-opacity="'+f+'"/>'}
 const poly=(ps,c=B,f=.12)=>{s+='<polygon points="'+ps.join(' ')+'" stroke="'+c+'" stroke-width="1.5" fill="'+c+'" fill-opacity="'+f+'"/>'}
 const R=(x,y,w,h,c=B,f=.15)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c,f)
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
 const curve=(fn,c=B,l=0,r=1,n=160,w=2)=>{s+='<path stroke="'+c+'" stroke-width="'+w+'" d="M'+seq(n+1,i=>fn(l+(r-l)*i/n)).join('L')+'"/>'}
 const axes=(x=200,y=160)=>{L([24,y],[376,y],D,1);L([x,28],[x,292],D,1)}
 const {cos,sin,PI:h,sqrt,exp,abs,floor}=Math,a=2*h*t,O=[200,160]
 const polar=(r,u=a,o=O)=>[o[0]+r*cos(u),o[1]-r*sin(u)]
 const mix=(p,q,u)=>p.map((x,i)=>x+(q[i]-x)*u)
 const plot=(f,c=B,l=-1,r=1)=>curve(x=>[200+155*x,160-100*f(x)],c,l,r)
 const X=(x,y)=>[200+155*x,160-100*y]
 const segment=(x,y,c=A)=>{L(X(x,0),X(x,y),c,1,'4 4');P(X(x,y),c)}
 const n=1+floor(8*t)
 return {L,V,P,T,C,poly,R,seq,curve,axes,cos,sin,h,sqrt,exp,abs,floor,a,O,polar,mix,plot,X,segment,n,B,G,A,W,D,end:()=>s}
}
exports.plane=plane
exports.rows=[
({axes,plot,segment,sin,B,G},t)=>{axes();plot(x=>x*x);plot(x=>-x*x);const f=x=>x?x*x*sin(6/x):0;plot(f,G);segment(1-t,f(1-t))},
({axes,plot,segment,G},t)=>{axes();plot(x=>.5*x-.45, G,-1,0);plot(x=>.5*x+.45, G,0,1);for(const d of [-1,1])segment(d*(1-t),d*(.95-.5*t))},
({axes,plot,P,C,X,A},t)=>{axes();plot(x=>x*x-.4);C(X(0,-.4),5,A);P(X(0,.8-1.2*t))},
({R,n,G,B},t)=>{let x=88,y=48,w=224,d=w;R(x,y,w,d,B,0);for(let i=0;i<n;i++){if(i%2){d/=2;R(x,y,w,d,G,.35);y+=d}else{w/=2;R(x,y,w,d,B,.35);x+=w}}},
({seq,P,L,R,n,B,G,D},t)=>{const y=i=>160+110*(-1)**i/i;R(28+11*n,y(n%2?n:n+1),340-11*n,Math.abs(y(n)-y(n+1)),G);L([25,160],[375,160],D);seq(30,i=>P([39+11*i,y(i+1)],i<n-1?D:B))},
({n,V,P,L,D,B,G},t)=>{L([28,220],[372,220],D);let x=48;for(let i=1;i<=n;i++){let y=x+300*(-1)**(i+1)/i;V([x,40+18*i],[y,40+18*i],i%2?B:G);L([y,40+18*i],[y,220],D,1,'3 5');P([y,220]);x=y}L([256,32],[256,248])},
({axes,plot,L,X,P,G},t)=>{axes();let r=.15+.82*t;plot(x=>1.5*x*x-.65);L(X(-r,1.5*r*r-.65),X(r,1.5*r*r-.65),G);L([130,225],[270,225]);P([200,225])},
({axes,plot,exp,X,L,P,G,A},t)=>{axes();const f=x=>exp(x)*.68-.8,b=-.4+1.4*t,m=(f(b)-f(-1))/(b+1),c=Math.log(m/.68);plot(f);L(X(-1,f(-1)),X(b,f(b)),G);L(X(c-.38,f(c)-m*.38),X(c+.38,f(c)+m*.38),A);P(X(c,f(c)))},
({axes,plot,sin,cos,segment,G},t)=>{axes();const c=1.4*t-.7;plot(x=>sin(3*x));plot(x=>sin(3*c)*(1-4.5*(x-c)**2)+3*cos(3*c)*(x-c),G,c-.46,c+.46);segment(c,sin(3*c))},
({axes,plot,poly,seq,X,L,P,G,A},t)=>{axes();const b=2*t-1,f=x=>.9*x,F=x=>.45*(x*x-1);poly([X(-1,0),X(-1,-.9),X(b,f(b)),X(b,0)],G);plot(f);plot(F,G);L(X(b-.25,F(b)-.25*f(b)),X(b+.25,F(b)+.25*f(b)),A);P(X(b,F(b)))},
({R,n,curve,G,B},t)=>{const k=2*n;for(let i=0;i<k;i++){let x=50+300*i/k;R(x,255,300/k,-180*((i+1)/k)**2,B);R(x,255,300/k,-180*(i/k)**2,G,.4)}curve(u=>[50+300*u,255-180*u*u])},
({axes,plot,X,poly,sin,seq,G,A,segment},t)=>{axes();const f=x=>sin(3.14*x),b=t*2-1;for(const [l,r,c] of [[-1,Math.min(0,b),A],[0,Math.max(0,b),G]])poly([X(l,0),...seq(61,i=>{let x=l+(r-l)*i/60;return X(x,f(x))}),X(r,0)],c,.25);plot(f);segment(b,f(b))},
({curve,cos,sin,h,a,V,L,P,G,D,B},t)=>{for(const r of [.4,.7,1])curve(u=>[200+126*r*cos(u),160+70*r*sin(u)],r===.7?B:D,0,2*h);let x=200+88.2*cos(a),y=160+49*sin(a),u=30*cos(a),v=54*sin(a);L([x-v,y+u],[x+v,y-u]);V([x,y],[x+u,y+v],G);P([x,y])},
({O,polar,V,cos,sin,curve,L,G,D,a},t)=>{for(let i=-4;i<=4;i++)curve(x=>[200+100*x,155+14*i-33*x*x],D,-1,1);V(O,polar(95),G);curve(x=>[200+100*x*cos(a),155-70*x*sin(a)-33*x*x*cos(a)**2],G,-1,1)},
({curve,h,sin,cos,C,P,G},t)=>{curve(u=>[245+76*cos(u),160+102*sin(u)],G,0,2*h);C([90,160],10+69*t);P([169,160])},
({poly,seq,P,L,G,B,D},t)=>{let d=95*(1-t);for(let i=-2;i<=2;i++){L([200+55*i,160-d],[200+55*i,160+d],D);L([90,160+d*i/2],[310,160+d*i/2],B)}P([255,160-d*.7]);P([255,160+d*.7],G)},
({axes,O,polar,V,L,a,cos,sin,G,B},t)=>{axes();L(polar(-135),polar(135));V(O,polar(76),B);V(O,[200+146*cos(a),160-46*sin(a)],G)},
({O,polar,V,L,a,cos,G,B,D},t)=>{const p=polar(118),q=[p[0],160];V(O,[345,160]);V(O,p,B);L(O,q,G,3);L(q,p,D,1.5,'4 3')},
({seq,polar,poly,P,h,G,B},t)=>{for(const [x,d,c] of [[104,1,B],[296,-1,G]]){let p=seq(3,i=>polar(84,d*t*2*h/3-2*h*i/3,[x,160]));poly(p,c);P(p[0])}},
({seq,polar,C,P,h,n,G,O},t)=>{C(O,110);seq(12,i=>C(polar(110,i*h/6),6));seq(4,i=>P(polar(110,(3*i+n)*h/6),G))},
({seq,polar,C,V,h,n,G,D},t)=>{const p=i=>polar(106,i*h/4),order=[0,3,5,1,0,2,7,6,4,2];seq(8,i=>C(p(i),6));for(let i=0;i<n;i++)if(i!==4)V(p(order[i]),p(order[i+1]),i===n-1?G:D)},
({R,n,B,G},t)=>{let x=44,y=62,w=312,h=195;R(x,y,w,h,B,0);for(let i=0;i<n&&w*h;i++){let d=Math.min(w,h);R(x,y,d,d,i%2?G:B,.3);if(w>h){w-=d;x+=d}else{h-=d;y+=d}}},
({seq,T,C,n,G,D},t)=>{seq(40,i=>{let p=[60+40*(i%8),65+46*Math.floor(i/8)],k=i+1,c=[2,3,5].slice(0,1+Math.floor(t*2)).some(d=>k>d&&k%d===0)||k===1?D:G;C(p,16,c);T(k,p,c)})},
({L,P,T,n,G,D},t)=>{L([45,160],[355,160]);let a=0,b=1,c=1,d=1;for(let i=0;i<Math.min(n,6);i++){let u=a+c,v=b+d,x=45+310*u/v;L([x,160],[x,160-95/v],G);P([x,160]);if(i===Math.min(n,6)-1){T(u,[x,68]);L([x-11,82],[x+11,82]);T(v,[x,96]);L([x,111],[x,149],D,1,'3 4')}if(u/v<.62){a=u;b=v}else{c=u;d=v}}T(0,[45,183]);T(1,[355,183])},
({poly,L,P,G,D},t)=>{const x=60+220*t,p=[x,54],y=236-(x-90)*(310-x)/182;poly([[90,236],[310,236],p]);L(p,[x,236],G);L([90,236],[x,y],G);L([310,236],[x,y],G);L([60,236],[340,236],D,1,'4 4');P([x,y])},
({poly,C,P,L,G},t)=>{let x=74+250*t,a=Math.hypot(x-330,180),b=Math.hypot(x-70,180),d=a+b+260,q=[(70*a+330*b+260*x)/d,250-46800/d],r=250-q[1],ps=[[70,250],[330,250],[x,70]];poly(ps);C(q,r,G);P(q);ps.forEach(([u,v],i)=>{let [j,k]=ps[(i+1)%3],h=((q[0]-u)*(j-u)+(q[1]-v)*(k-v))/((j-u)**2+(k-v)**2);L(q,[u+h*(j-u),v+h*(k-v)],G)})},
({C,L,O,P,G,B},t)=>{C(O,92);let p=[42,160];for(const [a,c] of [[-.49,B],[.57*t,G]]){let x=158*Math.cos(a),r=Math.sqrt(x*x-158**2+92**2);L(p,[42+(x+r)*Math.cos(a),160+(x+r)*Math.sin(a)],c);for(let z of [x-r,x+r])P([42+z*Math.cos(a),160+z*Math.sin(a)],c)}P(p)},
({L,curve,P,G},t)=>{let x=280*t-140,f=u=>[200+u,205-u*u/140],p=f(x);curve(f,undefined,-150,150);L([30,240],[370,240]);L([200,170],p,G);L(p,[p[0],240],G);P(p);P([200,170])},
({curve,L,P,G,A},t)=>{let f=(y,d)=>[200+d*54*Math.cosh(y),160+72*Math.sinh(y)];for(let d of [-1,1]){curve(y=>f(y,d),undefined,-1.3,1.3);L([200+90*d,160],f(2.4*t-1.2,1),d>0?G:A);P([200+90*d,160])}},
({curve,cos,sin,h,L,poly,G,D},t)=>{const f=(u,r)=>[200+r*cos(u),160+r*(1.12+.2*sin(u))];for(let i=0;i<16;i++)L(f(i*h/8,-100),f(i*h/8,100),D,1);for(let d of [-100,100])curve(u=>f(u,d),D,0,2*h);let m=1.65*t;poly([[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[200+107*x,132+107*m*x+21*y]),G);let prev;for(let i=0;i<=720;i++){let u=i*h/360,r=-28/(1.12-m*cos(u)),p=f(u,r);if(Math.abs(r)<=100){if(prev)L(prev,p,G,2.4);prev=p}else prev=null}},
... [false,true].map(evolute=>function curvature({curve,cos,sin,h,a,C,L,P,G},t){
 const f=u=>[200+93*cos(u),160+66*sin(u)],g=u=>[200+(93**2-66**2)/93*cos(u)**3,160-(93**2-66**2)/66*sin(u)**3]
 curve(f,undefined,0,2*h);L(f(a),g(a));P(f(a));P(g(a),G)
 if(evolute)curve(g,G,0,a);else C(g(a),Math.hypot(...f(a).map((x,i)=>x-g(a)[i])),G)
}),
({curve,cos,sin,a,G,D},t)=>{const f=(x,y)=>[200+100*x+43*y,160+37*y-72*(x*x-y*y)];for(let i=-5;i<=5;i++){curve(x=>f(x,i/5),D,-1,1,50,.8);curve(x=>f(i/5,x),D,-1,1,50,.8)}curve(x=>f(x*cos(a),x*sin(a)),G,-1,1,90,3)},
({curve,cos,sin,h,a,V,G,D},t)=>{let f=(u,v)=>[200+(110+v*cos(u/2))*cos(u),160+(60+v*cos(u/2)*.55)*sin(u)+v*sin(u/2)];for(let i=-3;i<=3;i++)curve(u=>f(u,10*i),i===3||i===-3?G:D,0,2*h);for(let i=0;i<28;i++)curve(v=>f(i*h/14,v),D,-30,30,1,1);V(f(a,0),[200+110*cos(a)-45*sin(a/2)*cos(a),160+60*sin(a)-25*sin(a/2)*sin(a)-45*cos(a/2)],G)},
({C,G,O,A},t)=>{C(O,134);C(O,42);C(O,118-72*t,G);C([281,160],33*(1-t),A)},
({R,curve,h,cos,sin,a,P,G,D},t)=>{R(20,99,122,122);let f=u=>[273+(77+27*cos(2*u))*cos(u),160+(40+14*cos(2*u))*sin(u)+24*sin(2*u)];for(let i=0;i<14;i++)curve(u=>[273+(77+27*cos(u))*cos(i*h/7),160+(40+14*cos(u))*sin(i*h/7)+24*sin(u)],D,0,2*h,42,1);curve(f,G,0,2*h);for(let j of [0,1])curve(u=>[20+122*u,221-122*(2*u-j)],G,j/2,(j+1)/2);P(f(a));P([20+122*t,221-122*(2*t%1)])},
({axes,O,C,L,P,polar,a,G,B},t)=>{axes();C(O,82);let r=55+72*t;for(let p of [polar(r),polar(82*82/r,-a)]){L(O,p,G);P(p)}},
({C,O,polar,a,P,L,G,B},t)=>{C(O,120);C(O,74);P(polar(120));for(let d of [-1,1]){L(O,polar(74*d,a/2),d===1?G:B);P(polar(74*d,a/2),d===1?G:B)}},
({L,P,C,polar,a,G,exp},t)=>{let r=40*exp(t*Math.log(2.75));L([46+80*t,50],[46+80*t,270]);P([46+80*t,270-220*t]);C([258,160],r,G);P(polar(r,a,[258,160]))},
({R,G,A},t)=>{let x=56+190*t;R(32,56,336,208);R(32,56,190,130,G);R(x,95,111,169,A);R(x,95,Math.max(0,Math.min(111,222-x)),91,G,.65)},
({R,seq,T,n,G,D},t)=>{let k=Math.round(t*10);seq(6,i=>{T(i+1,[83+44*i,26]);T(i+1,[42,60+44*i]);seq(6,j=>R(62+44*i,39+44*j,42,42,i+j===k?G:D,i+j===k?.55:.03))})},
({curve,exp,L,G,D},t)=>{let x=40+185*t;curve(u=>[40+320*u,252-194*exp(-4*u)]);L([x,252],[x,58],D,1,'4 4');curve(u=>[x+u,252-194*exp(-u/80)],G,0,360-x)},
({P,L,T,G,B,D},t)=>{let xs=[56,82,109,138,169,193,210+156*t],m=xs.reduce((a,b)=>a+b)/7;L([30,160],[375,160],D);xs.forEach(x=>P([x,160]));L([m,160],[m,107],G);T('mean',[m,88],G);L([138,160],[138,213],B);T('med',[138,233],B)},
({R,L,P,G},t)=>{L([36,216],[364,216]);let r=15+122*t;R(200-r,216,r,-r,G);R(200,216,r,-r);for(let x of [200-r,200,200+r])P([x,216])},
({L,P,G,D},t)=>{let x=36+328*t,y=248,u=36;for(let i of [60,82,130,148,190,230,260,271,309,340]){P([i,274]);L([u,y],[i,y]);L([i,y],[i,y-18],D,1,'3 4');u=i;y-=18}L([u,y],[364,y]);L([x,275],[x,248-18*[60,82,130,148,190,230,260,271,309,340].filter(i=>i<=x).length],G,2)},
({L,P,R,G},t)=>{let m=.1-.95*t;L([42,160-158*m],[358,160+158*m],G);for(let [x,y] of [[80,204],[143,215],[200,145],[257,150],[320,86]]){let d=160+(x-200)*m-y;R(x,y,d,d);P([x,y])}},
({seq,L,P,G,A,D},t)=>{L([200,35],[200,285],D,1,'4 4');seq(12,i=>{let x=200+74*Math.sin(i*12.7+Math.floor(t*9)),y=50+20*i,c=Math.abs(x-200)>57?A:G;L([x-57,y],[x+57,y],c);P([x,y],c)})},
({curve,exp,seq,L,A,G,D},t)=>{let x=65+270*t;for(let [m,c] of [[143,G],[257,A]]){let f=u=>[u,250-175*exp(-((u-m)**2)/4400)];curve(f,c,25,375);seq(150,i=>{let u=25+i*2.33;if((m<200)===(u>x))L([u,250],f(u),c,1)})}L([x,42],[x,258],D)},
({axes,seq,L,plot,exp,D,G},t)=>{axes();seq(13,i=>seq(9,j=>{let x=44+i*26,y=52+j*27,m=(y-160)/155;L([x-8,y-8*m],[x+8,y+8*m],D,1)}));plot(x=>(t-.5)*.85*exp(x),G)},
({curve,exp,L,G,D,P},t)=>{L([36,135],[370,135],D,1,'4 4');for(let k of [.14,1.52]){let f=x=>[36+x*328,265-130/(1+(1/k-1)*exp(-6*x))];curve(f,G);P(f(t))}},
({curve,exp,cos,sin,h,axes,G},t)=>{axes();curve(u=>[200+42*exp((t-.5)*2*u)*cos(8*h*u),160+42*exp((t-.5)*2*u)*sin(8*h*u)],G)},
({axes,plot,X,L,P,G,n},t)=>{axes();let l=-1,r=1;const f=x=>x**3+x-.5;plot(f);for(let i=0;i<n;i++){let m=(l+r)/2;L(X(l,-.58-.075*i),X(r,-.58-.075*i),G,3);if(f(m)<0)l=m;else r=m}P(X((l+r)/2,0))},
({axes,plot,X,L,P,G,A},t)=>{axes();const f=x=>1.5*x*x-.5;plot(f);let x=.2+.8*t;for(let i=0;i<4;i++){let y=x-f(x)/(3*x);L(X(x,0),X(x,f(x)),G);L(X(x,f(x)),X(y,0),A);P(X(x,f(x)));x=y}},
({curve,L,P,n,exp,G},t)=>{let f=(x,y)=>[44+99*x,268-10*y];curve(x=>f(x,exp(x)),undefined,0,3);let y=1;for(let i=0;i<n;i++){let p=f(i*3/n,y);y*=1+3/n;L(p,f((i+1)*3/n,y),G);P(p)}},
({curve,cos,sin,h,L,P,G,D},t)=>{for(let r of [30,60,90,120,150])curve(u=>[200+r*cos(u),160+.52*r*sin(u)],D,0,2*h,100,1);let x=120,y=60,d=.08+.46*t;for(let i=0;i<14;i++){let p=[200+x,160+y];x*=1-d;y*=1-3.7*d;L(p,[200+x,160+y],G);P(p)}},
({poly,L,P,cos,sin,a,G},t)=>{let ps=[[55,239],[100,91],[227,52],[338,160],[250,264]],x=cos(a),y=sin(a),p=ps.reduce((p,q)=>p[0]*x+p[1]*y>q[0]*x+q[1]*y?p:q);poly(ps);L([p[0]-120*y,p[1]+120*x],[p[0]+120*y,p[1]-120*x],G);P(p)},
({axes,plot,X,L,P,G},t)=>{axes();let x=2*t-1;plot(x=>1.6*x*x-.8);L(X(-1,.8),X(1,.8),G);L(X(x,.8),X(x,1.6*x*x-.8),G,2);P(X(x,.8));P(X(x,1.6*x*x-.8))},
({seq,L,P,V,G,D},t)=>{seq(8,i=>L([60+40*i,60],[60+40*i,260],D,1));seq(6,i=>L([60,60+i*40],[340,60+i*40],D,1));let x=100+40*Math.round(6*t);V([60,260],[x,260]);V([x,260],[x,100]);V([60,260],[60,100],G);V([60,100],[x,100],G);P([x,100])},
({poly,L,P,B,G},t)=>{for(let d of [-1,1]){let ps=[[200+50*d,160],[200+132*d,90],[200+132*d,230]];poly(ps,t>.5&&d===1?G:B);ps.forEach(p=>P(p))}if(t<=.5)L([150,160],[250,160])},
({L,P,G,D},t)=>{for(let i=0;i<5;i++){let p=[i%2?272:128,45+45*i],q=[i%2?128:272,90+45*i],on=(i%2===1)!==(i<Math.round(5*t));L(p,q,on?G:D,on?3:1.2);P(p);P(q)}}
]
