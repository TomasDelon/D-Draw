'use strict'
// Each body is self-contained so a gallery export needs only the drawing toolkit.
module.exports=[
function river(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const x=150+110*(1-t),y=220-125*(1-t)
 line(32,64,368,64);line(32,247,368,247)
 for(let i=0;i<3;i++)vec(46,88+45*i,60*(1-t),68*t,B)
 path('M130 221Q150 188 170 221L166 232H134Z',W,B,.2)
 vec(150,220,0,-125,G);vec(150,95,110*(1-t),125*t,G)
 vec(150,220,x-150,y-220,A)
 vec(325,88,-60*t,68*t,W);lab('v',x+12,y-10,A)
 return s
},
function circular(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const a=.12+1.48*(1-t),x=150+89*cos(a),y=154-89*sin(a)
 circle(150,154,89,D);line(150,154,239,154,D);line(150,154,x,y,D)
 vec(239,154,0,-55,B);vec(x,y,-55*sin(a),-55*cos(a),B)
 dot(x,y);dot(239,154);dot(150,154)
 vec(337,202,0,-78,B);vec(337,202,-78*sin(a),-78*cos(a),B)
 vec(337,124,-78*sin(a),78*(1-cos(a)),A);lab('v',351,160,B)
 return s
},
function pursuit(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 let x=49,y=247,z=87,pts=[[x,y]]
 for(let i=0;i<300;i++){
 const d=hypot(z-x,76-y),r=min(d,.48+.7*t)
 if(d>1e-6){x+=r*(z-x)/d;y+=r*(76-y)/d}
 z+=.79;pts.push([x,y])
 }
 vec(87,76,275,0,B);curve(pts,G);dash(x,y,z,76);dot(x,y,G);dot(z,76,B)
 lab('A',x,y+18,G);lab('B',z,57,B)
 return s
},
function balance(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const x=235+105*t,h=(2*80+x)/3
 line(48,154,356,154,W,4);path('M'+h+' 156l-19 35h38Z',G,G,.18)
 box(55,104,50,48,B);box(x-18,116,36,36,A)
 vec(80,128,0,94,B);vec(x,134,0,47,A);dot(h,154)
 lab('M',80,84,B);lab('m',x,96,A)
 return s
},
function cables(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const y=114+89*t,l=34*130/(y-62)
 line(47,62,353,62,W,3)
 for(let i=-1;i<=1;i+=2){
 line(200,y,200+i*130,62,D);dot(200+i*130,62)
 vec(200,y,i*l,-34,B);lab('T',200+i*(l+12),y-23,B)
 }
 vec(200,y,0,68,A);dot(200,y);lab('P',218,y+59,A)
 return s
},
function tipping(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const a=.08+.72*t,u=cos(a),v=sin(a),x=190-67*v,y=198-67*u
 s+='<g transform="translate(190 198) rotate('+(-a*180/pi)+')">'
 line(-131,0,133,0,W,3);box(-39,-134,78,134,B);s+='</g>'
 dash(x,y,x,273);vec(x,y,0,84,A);dot(x,y)
 dot(190-39*u,198+39*v,G);lab('G',x+16,y-10)
 return s
},
function friction(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const f=94*t
 line(38,184,362,184,W,3)
 for(let x=45;x<365;x+=12)line(x,187,x-8,195,D,1)
 box(152,109,96,74,B)
 vec(248,146,f,0,A);vec(200,184,-min(f,94),0,G)
 lab('F',268+f*.55,128,A);lab('f',180-min(f,94)*.5,210,G)
 return s
},
function atwood(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const k=2*t-1
 line(144,39,256,39);line(200,39,200,94);circle(200,94,44,W);dot(200,94)
 for(const i of [-1,1]){
 const h=46+26*i*k,x=200+44*i,y=193+24*i*k
 line(x,94,x,y-h/2);box(x-23,y-h/2,46,h,i>0?A:B)
 vec(x+43*i,y,0,54*i*k,G)
 }
 lab('a',316,192,G)
 return s
},
function bank(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const a=.08+.75*t,c=cos(a),d=sin(a),x=200,y=192,h=86*d/c
 line(x-121*c,y+121*d,x+121*c,y-121*d,W,3)
 s+='<g transform="translate(200 192) rotate('+(-a*180/pi)+')">';box(-35,-33,70,33,D);s+='</g>'
 dash(x-h,y-86,x-h,y);vec(x,y,-h,-86,B);vec(x,y,0,-86,G);vec(x,y-86,-h,0,G)
 vec(x-17*d,y-17*c,0,85,A);dot(x,y);lab('N',x-h-12,94,B)
 return s
},
function elastic(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const x=52+250*min(t,.6),u=246+250*max(0,t-.6)
 line(30,182,370,182,D,2);circle(x,159,22,B,B);circle(u,159,22,G,G)
 vec(t<.6?x:u,159,40,0,A)
 dash(224,111,224,208);lab('v',t<.6?x:u,118,A)
 return s
},
function inelastic(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const m=.5+2*t,q=170*m/(1+m)
 for(const [y,x,z] of [[99,88,258],[214,230,270]]){
 circle(x,y,20,B,B);circle(z,y,20,G,G);dot((x+m*z)/(1+m),y,A)
 lab('m',x,y+39,B);lab('M',z,y+39,G)
 }
 vec(88,99,95,0,W);vec(230+40*m/(1+m),214,95/(1+m),0,W)
 dash(88+q,99,230+40*m/(1+m),214,A)
 return s
},
function billiards(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const a=.1+1.35*t,c=cos(a),d=sin(a),x=157+55*c,y=153-55*d
 circle(157,153,27.5,B,B);circle(x,y,27.5,G,G);vec(37,153,110,0,W)
 dash(157,153,x,y);vec(x,y,116*c*c,-116*c*d,G);vec(157,153,116*d*d,116*d*c,B)
 return s
},
function torque(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const a=.08+2.98*t,c=cos(a),d=sin(a),x=234-148*c*c,y=173+148*c*d
 circle(86,173,19,W);box(105,165,129,16,D);dot(86,173)
 dash(234,173,234-148*c*c,173+148*c*d)
 line(86,173,x,y,G,2);dot(x,y,G);vec(234,173,109*c,-109*d,A);lab('F',234+116*c,159-109*d,A)
 return s
},
function inertia(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const r=106-66*t,a=-.4-2*t/(1-.6226*t)
 circle(200,150,106,D);circle(200,150,r,D)
 const x=r*cos(a),y=r*sin(a)
 line(200-x,150-y,200+x,150+y,W,3);dot(200,150)
 for(const i of [-1,1]){circle(200+i*x,150+i*y,12,B,B);vec(200+i*x,150+i*y,3000*i*y/r/r,-3000*i*x/r/r,A)}
 return s
},
function ladder(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const a=.21+t*1.14,x=75+206*cos(a),y=247-206*sin(a)
 line(75,34,75,247);line(75,247,344,247);line(75,y,x,247,B,5)
 dash(75,y,x,y);dash(x,y,x,247);dot(x,y,G);lab('I',x+14,y-11,G)
 vec(75,y,0,69*cos(a),A);vec(x,247,69*sin(a),0,A)
 return s
},
function kepler(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const e=.6,p=m=>{let a=m;for(let i=0;i<9;i++)a-=(a-e*sin(a)-m)/(1-e*cos(a));return [200+144*cos(a),152+115.2*sin(a)]}
 curve(seq(200,u=>p(2*pi*u)),W)
 for(const h of [0,pi]){
 const pts=seq(80,u=>p(h+(.18+.58*t)*(u-.5)))
 path('M286.4 152L'+pts.join('L')+'Z',G,G,.22)
 }
 circle(286.4,152,6,A,A)
 return s
},
function barycenter(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const r=28+84*t
 for(const [d,c] of [[r,B],[140-r,A]]){
 const i=c===B?1:-1,x=200+i*.8*d,y=150-i*.6*d
 circle(200,150,d,D);circle(x,y,5+.09*(140-d),c,c)
 vec(x,y,-i*.35*d,-i*.8*.35*d/.6,c)
 }
 dot(200,150);lab('G',205,173)
 return s
},
function orbit(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const e=.08+1.55*t*t,p=a=>{const r=51*(1+e)/(1+e*cos(a));return [228+r*cos(a),154-r*sin(a)]}
 const h=Math.acos(max(-1,(51*(1+e)/127-1)/e))
 curve(seq(230,u=>p(h*(2*u-1))),B)
 circle(228,154,10,A,A);dot(279,154,B);vec(279,154,0,-68*Math.sqrt(1+e),G);lab('v',296,82,G)
 return s
},
function damping(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const lab=(...p)=>{s+=T.label(...p)}
 const axes=(x,y)=>{s+=T.arrow(x,y,356,y,D,1.25)+T.arrow(x,y,x,44,D,1.25)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const b=.05+1.5*t,k=Math.sqrt(Math.abs(1-b*b))
 const f=x=>Math.exp(-b*x)*(k<1e-6?1+x:b<1?cos(k*x)+b*sin(k*x)/k:Math.cosh(k*x)+b*Math.sinh(k*x)/k)
 axes(46,156);curve(seq(280,u=>[46+301*u,156-87*f(15*u)]),B)
 lab('x',28,51);lab('t',365,176)
 return s
},
function resonance(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const r=.2+1.6*t,q=1-r*r,b=.36*r,k=1/hypot(q,b)
 for(const y of [103,222])line(41,y,360,y,D,1)
 curve(seq(200,u=>[41+319*u,103-35*sin(4*pi*u)]),A)
 curve(seq(200,u=>[41+319*u,222-21*k*sin(4*pi*u-Math.atan2(b,q))]),B)
 lab('F',25,103,A);lab('x',25,222,B)
 return s
},
function doublePendulum(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 for(const [a0,col] of [[2.3,B],[2.312,A]]){
 let p=[a0,.8,0,0],x,y,X,Y
 const f=([a,b,u,v])=>{const d=a-b,c=cos(d),z=sin(d),h=2-c*c
 return [u,v,(c*sin(b)-2*sin(a)-z*(v*v+c*u*u))/h,(2*c*sin(a)-2*sin(b)+z*(2*u*u+c*v*v))/h]}
 const add=(a,b,h)=>a.map((v,i)=>v+h*b[i]),pts=[]
 for(let j=0;j<=640;j++){
 const h=18*t/640,k=f(p),l=f(add(p,k,h/2)),m=f(add(p,l,h/2)),n=f(add(p,m,h))
 if(j>0)p=p.map((v,i)=>v+h*(k[i]+2*l[i]+2*m[i]+n[i])/6)
 x=200+62*sin(p[0]);y=144+62*cos(p[0]);X=x+62*sin(p[1]);Y=y+62*cos(p[1])
 if(j>390)pts.push([X,Y])
 }
 s+='<g opacity=".43">';curve(pts,col);s+='</g>'
 line(200,144,x,y,col,2);line(x,y,X,Y,col,2);circle(x,y,5,col,col);circle(X,Y,7,col,col)
 }
 dot(200,144)
 return s
},
function standing(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 line(44,150,356,150,D)
 const p=u=>[44+312*u,150-69*sin(3*pi*u)*cos(2*pi*t)]
 curve(seq(180,p),B)
 for(let i=0;i<=3;i++)dot(44+i*104,150)
 dash(200,81,200,219);dot(...p(.5),A)
 return s
},
function beats(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const w=2.8-2.6*t
 line(32,150,368,150,D)
 for(const i of [-1,1])curve(seq(180,u=>[32+336*u,150+i*80*cos(w*pi*u)]),A,1)
 curve(seq(560,u=>[32+336*u,150-80*cos(w*pi*u)*sin(32*pi*u)]),B)
 return s
},
function doppler(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const x=200+91*t
 for(let r=18;r<=126;r+=18)circle(x-r*.82*t,150,r,B)
 dot(x,150,A);vec(x,150,55*t,0,A);lab('S',x,131,A)
 return s
},
function mirror(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const x=45+100*t
 line(200,37,200,267,W,3)
 for(let i=0;i<18;i++)line(200,40+13*i,209,46+13*i,D,1)
 for(const m of [.32,.95]){
 const h=84+(200-x)*m
 vec(x,84,200-x,h-84,A,.53);vec(200,h,-min(150,(265-h)/m),min(150*m,265-h),G,.65)
 dash(200,h,400-x,84,B)
 }
 dot(x,84);dot(400-x,84,B);lab('A',x,65);lab('B',400-x,65,B)
 return s
},
function prism(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const a=(t-.5)*.20
 s+='<g transform="rotate('+a*180/pi+' 200 150)">'
 path('M200 45L95 226.865H305Z',W,B,.12)
 const x=200-90/Math.sqrt(3),i=.78+a
 vec(x-116*cos(pi/6-i),135-116*sin(pi/6-i),116*cos(pi/6-i),116*sin(pi/6-i),W,.5)
 for(const [n,c] of [[1.48,A],[1.56,B]]){
 const r=Math.asin(sin(i)/n),b=pi/6-r,L=(200-x+90/Math.sqrt(3))/(cos(b)-sin(b)/Math.sqrt(3)),X=x+L*cos(b),Y=135+L*sin(b),q=-pi/6+Math.asin(n*sin(pi/3-r))
 line(x,135,X,Y,c);vec(X,Y,93*cos(q),93*sin(q),c,.78)
 }
 s+='</g>'
 return s
},
function polarization(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const a=pi*t,x=104*cos(a),y=104*sin(a),d=85*sin(a)
 circle(200,150,104,D);line(200-x,150+y,200+x,150-y,G)
 vec(200,150,0,-85,B);dash(200,65,200+d*cos(a),150-d*sin(a))
 vec(200,150,d*cos(a),-d*sin(a),A);dot(200,150);lab('E',184,61,B)
 return s
},
function charges(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const x=114+172*t,y=139;let u=0,v=0
 for(const i of [-1,1]){
 const X=200+i*88,Y=215,c=i===-1?B:A,d=hypot(x-X,y-Y),k=370000/d**3
 circle(X,Y,11,c,c);lab('q',X,246,c);dash(X,Y,x,y)
 vec(x,y,k*(x-X),k*(y-Y),c);u+=k*(x-X);v+=k*(y-Y)
 }
 vec(x,y,u,v,G);dot(x,y);lab('E',x+u+16,y+v,G)
 return s
},
function dipole(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const u=70*cos(pi*t),v=70*sin(pi*t)
 for(let i=0;i<5;i++)vec(45,52+i*49,310,0,D)
 line(200-u,150+v,200+u,150-v)
 for(const i of [-1,1]){
 const x=200+i*u,y=150-i*v,c=i>0?A:B
 vec(x,y,74*i,0,c);circle(x,y,10,c,c);line(x-5,y,x+5,y,W)
 if(i===1)line(x,y-5,x,y+5,W)
 }
 lab('E',368,52,D)
 return s
},
function potential(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const circle=(x,y,r,c,f="none")=>{s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.55" fill="${f}" fill-opacity=".35"/>`}
 const a=2*pi*t,u=cos(a),v=sin(a)
 for(const r of [34,70,111])circle(200,150,r,r===70?B:D)
 circle(200,150,9,A,A);line(195,150,205,150);line(200,145,200,155)
 const x=200+70*u,y=150+70*v
 line(x-39*v,y+39*u,x+39*v,y-39*u,W)
 vec(x,y,46*u,46*v,G);dot(x,y);lab('E',200+132*u,150+132*v,G)
 return s
},
function lorentz(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
 const x=62+i*55,y=56+j*61
 line(x-3,y-3,x+3,y+3,D,1);line(x-3,y+3,x+3,y-3,D,1)
 }
 const k=(2*t-1)*.46,p=z=>Math.abs(k)<1e-6?[67+234*z,150]:[67+109*sin(234*z*k/109)/k,150-109*(1-cos(234*z*k/109))/k]
 curve(seq(128,p),B);const [x,y]=p(.5),a=117*k/109
 dot(x,y);vec(x,y,55*cos(a),-55*sin(a),G);vec(x,y,-44*k*sin(a),-44*k*cos(a),A)
 lab('B',358,56,D)
 return s
},
function flux(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const a=pi*(t-.5),x=87*sin(a),y=87*cos(a)
 for(let i=0;i<5;i++)vec(43,75+i*37,314,0,D)
 path('M'+(157-x)+' '+(150-y)+'l32 -24L'+(189+x)+' '+(126+y)+'l-32 24Z',B,B,.22)
 for(const i of [-1,1])dash(157+i*x,150+i*y,316,150+i*y)
 if(y>1e-6)path('M316 '+(150-y)+'l32 -24v'+2*y+'l-32 24Z',G,G,.2)
 vec(173,138,68*cos(a),-68*sin(a),A);lab('B',369,75,D)
 return s
},
function lenz(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 box(137,53,126,194,D)
 for(let j=0;j<5;j++)for(let i=0;i<3;i++){
 const x=159+i*41,y=74+j*38
 line(x-4,y-4,x+4,y+4,D);line(x-4,y+4,x+4,y-4,D)
 }
 const x=74+252*t
 box(x-41,99,82,102,B);vec(x-28,77,56,0,W)
 const i=(x>96&&x<178)?-1:(x>222&&x<304)?1:0
 if(i){vec(x-20*i,99,40*i,0,A);vec(x+20*i,201,-40*i,0,A);lab('I',x,221,A)}
 return s
},
function buoyancy(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const q=.12+.8*t,y=145-100*(1-q)
 box(53,145,294,109,B);box(153,y,94,100,W)
 line(54,145,346,145,B,2)
 vec(200,y+50,0,96*q,A);vec(200,145+50*q,0,-96*q,G)
 dot(200,y+50,A);dot(200,145+50*q,G)
 return s
},
function pipe(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const r=80-55*t
 for(const i of [-1,1])curve([[33,150+i*80],[132,150+i*80],[235,150+i*r],[368,150+i*r]],W)
 for(const [x,y,d] of [[56,150,33],[247,150,33*80/r]]){
 dot(x,y,B);vec(x,y,d,0,G);dot(x+d,y,G)
 dash(x,y-15,x,y+15);dash(x+d,y-15,x+d,y+15)
 }
 return s
},
function vessels(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const h=80+55*t
 path('M83 47V245H317V47M139 47V193H261V47',W)
 path('M84 178V244H316V79H262V194H138V178Z',B,B,.23)
 box(84,178-h*.8,54,h*.8,A);dash(63,178,337,178)
 lab('A',111,202);lab('B',289,202);dot(111,178);dot(289,178)
 return s
},
function isobaric(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const path=(d,c,f="none",a=0)=>{s+=`<path d="${d}" stroke="${c}" stroke-width="1.7" fill="${f}" fill-opacity="${a}"/>`}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 const h=50+94*t,x=204+h
 path('M48 54V233H150V54',W)
 box(49,233-h,100,h,B);box(46,224-h,106,9,W);line(99,224-h,99,44,W,4)
 vec(204,233,165,0,D);vec(204,233,0,-180,D)
 path('M254 233V119H'+x+'V233Z',G,G,.18)
 line(254,119,x,119,G,2);dot(x,119,G);lab('p',189,58);lab('V',366,252)
 return s
},
function cycle(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const axes=(x,y)=>{s+=T.arrow(x,y,356,y,D,1.25)+T.arrow(x,y,x,44,D,1.25)}
 const box=(x,y,w,h,c)=>{s+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" stroke="${c}" stroke-width="1.7" fill="${c}" fill-opacity=".18"/>`}
 axes(62,244)
 const pts=[[108,204],[108,83],[304,83],[304,204]]
 if(t>.5)pts.reverse()
 const c=t>.5?B:A
 box(108,83,196,121,c)
 for(let j=0;j<4;j++){
 const [x,y]=pts[j],[X,Y]=pts[(j+1)%4]
 vec(x,y,X-x,Y-y,c,.58)
 }
 const u=t*2%1*4,j=Math.floor(u),[x,y]=pts[j],[X,Y]=pts[(j+1)%4]
 dot(x+(X-x)*(u-j),y+(Y-y)*(u-j));lab('p',42,51);lab('V',355,262)
 return s
},
function heat(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const f=(u,z)=>150-72*Math.exp(-2*z)*cos(pi*u)-34*Math.exp(-18*z)*cos(3*pi*u)
 for(let i=0;i<76;i++){
 const u=i/76,v=(150-f(u,t))/106
 s+='<rect x="'+(48+4*i)+'" y="255" width="4.3" height="15" fill="'+(v>0?A:B)+'" opacity="'+(.25+.7*Math.abs(v))+'"/>'
 }
 dash(48,150,352,150);curve(seq(160,u=>[48+304*u,f(u,0)]),D,1)
 curve(seq(160,u=>[48+304*u,f(u,t)]),W);lab('T',29,57)
 return s
},
function well(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const n=1+min(4,Math.floor(t*5))
 for(const x of [51,349])line(x,43,x,262,W,2)
 for(const y of [100,247]){
 line(51,y,349,y,D)
 curve(seq(260,u=>[51+298*u,y-(y===100?46*sin(n*pi*u):70*sin(n*pi*u)**2)]),y===100?B:G)
 for(let i=0;i<=n;i++)dot(51+298*i/n,y)
 }
 lab('n',187,26);lab(String(n),210,26)
 return s
},
function packet(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
 const curve=(ps,c,w=2)=>{s+=`<path d="M${ps.join("L")}" stroke="${c}" stroke-width="${w}"/>`}
 const w=65-50*t
 for(const [y,b,c] of [[111,w,B],[246,1000/w,A]]){
 line(38,y,362,y,D)
 curve(seq(280,u=>{const x=324*(u-.5);return [200+x,y-63*Math.exp(-.5*(x/b)**2)]}),c)
 if(y===111)curve(seq(410,u=>{const x=324*(u-.5);return [200+x,y-63*Math.exp(-.5*(x/b)**2)*cos(x*.32)]}),W,1.3)
 }
 lab('x',374,111);lab('k',374,246)
 return s
},
function lightClock(T,t){
 let s=''
 const {ink:W,blue:B,green:G,gold:A,dim:D}=T
 const {cos,sin,hypot,min,max,PI:pi}=Math
 const line=(...p)=>{s+=T.line(...p)}
 const dot=(...p)=>{s+=T.point(...p)}
 const lab=(...p)=>{s+=T.label(...p)}
 const dash=(x,y,X,Y,c=D)=>{s+=T.line(x,y,X,Y,c,1,'4 4')}
 const vec=(x,y,u,v,c=W,f=1)=>{const d=Math.hypot(u,v);if(d>14)s+=T.arrow(x,y,x+u,y+v,c,1.9,f);else if(d>.2)s+=T.line(x,y,x+u,y+v,c,1.8)}
 const v=.72*t,d=89*v/Math.sqrt(1-v*v)
 for(const x of [66,158]){
 const a=x===66?0:d
 for(let i=0;i<3;i++){
 const X=x+a*i,Y=i===1?98:187
 line(X-20,Y,X+20,Y,W,3)
 if(i<2)vec(X,Y,a,i===0?-89:89,i===0?B:A,i===0?.37:.36)
 dot(X,Y)
 }
 if(x>66){dash(x,187,x+2*a,187);vec(x,231,2*a,0,G);lab('v',x+a,249,G)}
 }
 return s
}
]
