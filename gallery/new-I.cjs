'use strict'
// Each study is portable on its own. Coordinates are SVG units, with y down.
module.exports = [
// I01 · Statics
function supports({line,arrow,label,point,blue,gold,ink,dim},t){
 const x=58+284*t
 let s=line(42,160,358,160,ink,5)+arrow(x,66,x,157,gold,2.4)+label('P',x,48,gold)
 for(const [a,f,k] of [[58,1-t,'A'],[342,t,'B']]){
   const y=160-96*f
   s+=line(a,163,a-12,182)+line(a,163,a+12,182)+line(a-12,182,a+12,182)+point(a,160)+label(k,a,220)
   if(a===342)for(const d of [-8,8])s+=point(a+d,187,dim)
   s+=line(a-17,192,a+17,192,dim)
   for(let j=-12;j<=15;j+=6)s+=line(a+j,192,a+j-5,198,dim,1)
   if(f>.09)s+=arrow(a,160,a,y,blue,2.4)
   else s+=line(a,160,a,y,blue,2.4)
 }
 return s
},
function truss({line,point,arrow,label,ink,green,gold,blue},t){
 const x=90+220*t,y=107
 let s=line(52,230,348,230,green,5)+arrow(x,39,x,y,gold,2.2)+label('P',x+18,51,gold)
 for(const a of [52,348]){
   s+=line(x,y,a,230,blue,2+3*Math.abs(400-a-x)/296)+line(a,230,a-12,250)+line(a,230,a+12,250)+line(a-15,250,a+15,250)+point(a,230)
   if(a===348)s+=point(a-7,255)+point(a+7,255)
 }
 return s+point(x,y,ink)
},
function cantilever({line,point,arrow,label,dim,gold,blue},t){
 const a=1-.9*t,def=z=>48*(z<a?z*z*(3*a-z):a*a*(3*z-a))/2
 let s=line(51,85,51,222)+line(51,147,351,147,dim,1,'4 4')
 for(let y=91;y<=222;y+=9)s+=line(51,y,42,y+8,dim,1)
 for(let i=0;i<100;i++)s+=line(51+i*3,147+def(i/100),54+i*3,147+def((i+1)/100),blue,4)
 const x=51+300*a
 return s+arrow(x,70+def(a),x,145+def(a),gold,2.3)+label('P',x,54+def(a),gold)+point(351,147+def(1),blue)
},
// I02 · Mechanics of materials
function bending({line,blue,green,gold,dim},t){
 const r=140/(.001+.93*t),xy=(x,z)=>[200+(r+z)*Math.sin(x/r),211-r+(r+z)*Math.cos(x/r)-45*(1-t)]
 let s=''
 for(let i=-5;i<=5;i++)s+=line(...xy(28*i,-29),...xy(28*i,29),dim,1.1)
 for(const [z,c] of [[-29,gold],[0,green],[29,blue]]){
   const pts=Array.from({length:101},(_,i)=>xy(i*2.8-140,z))
   s+='<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="2.2" stroke-dasharray="'+(z?'none':'6 4')+'"/>'
 }
 return s
},
function torsion({line,point,blue,gold,dim,ink},t){
 const xyz=(z,a)=>[76+248*z+22*Math.cos(a),160+78*Math.sin(a)]
 let s=line(76,82,324,82)+line(76,238,324,238)
 for(const x of [76,324])s+='<ellipse cx="'+x+'" cy="160" rx="22" ry="78" stroke="'+ink+'"/>'
 for(let k=0;k<8;k++){
   let d=''
   for(let i=0;i<100;i++){
     const a=k*Math.PI/4+t*i*.064
     d+='M'+xyz(i/100,a)+'L'+xyz((i+1)/100,a+t*.064)
     if(i%5===4){s+='<path d="'+d+'" stroke="'+(k?blue:gold)+'" opacity="'+(Math.cos(a)>0?1:.22)+'" stroke-width="'+(k?1:2.5)+'"/>';d=''}
   }
 }
 return s+point(...xyz(0,0),gold)+point(...xyz(1,t*6.4),gold)
},
function mohr({line,arrow,polar,point,label,arc,gold,blue,dim,ink},t){
 const a=-1.52*t,q=i=>polar(85,160,49,a+Math.PI*(.25+i/2)),p=polar(267,160,83,2*a)
 let s=arrow(157,160,378,160,dim)+arrow(185,268,185,48,dim)+label('sigma',380,180)+label('tau',167,50)
 for(let i=0;i<4;i++)s+=line(...q(i),...q(i+1),i===3?gold:ink,2)
 s+='<circle cx="267" cy="160" r="83" stroke="'+blue+'" stroke-width="1.8"/>'
 return s+line(85,160,141,160,dim)+line(85,160,...polar(85,160,57,a),gold)+line(267,160,...p,gold,2)+point(...p,gold)+arc(85,160,24,a,0,gold)+arc(267,160,33,2*a,0,gold)+label('theta',86,84)+label('2',257,50)+label('theta',273,50)
},
// I03 · Mechanisms
function gears({line,polar,point,ink,blue,gold,dim},t){
 let s=''
 for(const [x,n,r,a,c] of [[137,24,90,t*2*Math.PI,blue],[287,16,60,Math.PI/16-3*t*Math.PI,gold]]){
   const p=[]
   for(let j=0;j<n;j++)for(const [offset,h] of [[-.5,-6],[-.3,-6],[-.17,5],[.17,5],[.3,-6]])
     p.push(polar(x,160,r+h,a+2*Math.PI*(j+offset)/n))
   s+='<polygon points="'+p.join(' ')+'" stroke="'+ink+'" stroke-width="1.55"/><circle cx="'+x+'" cy="160" r="'+(r-19)+'" stroke="'+dim+'"/>'
   s+=line(x,160,...polar(x,160,r-2,a),c,2)+point(...polar(x,160,r-2,a),c)+point(x,160)
 }
 return s
},
function rack({line,point,polar,arrow,arc,label,blue,gold,dim,ink},t){
 const a=2.2*t,dx=60*a,step=12*Math.PI/2
 let p=[],w=[]
 for(let i=0;i<20;i++)for(const [off,h] of [[-.5,-5],[-.32,-5],[-.16,4],[.16,4],[.32,-5]])w.push(polar(200,132,60+h,Math.PI/2-a+Math.PI*(i+off)/10))
 for(let i=-8;i<8;i++)for(const [off,h] of [[0,5],[.2,5],[.32,-4],[.68,-4],[.8,5],[1,5]])p.push([200+step*(i+off)+dx%step,192+h])
 let s='<polygon points="'+w.join(' ')+'" stroke="'+ink+'" stroke-width="1.8"/><polyline points="'+p.join(' ')+'" stroke="'+ink+'" stroke-width="1.8"/>'
 s+=line(50+dx%step,210,351+dx%step,210)+line(200,132,200,192,dim,1,'3 4')+line(200,132,...polar(200,132,60,Math.PI/2-a),blue,2)+point(200,132)+arc(200,132,60,Math.PI/2-a,Math.PI/2,blue)
 for(const x of [200,200+dx])s+=line(x,210,x,258,dim,1,'3 4')
 return s+(dx>14?arrow(200,249,200+dx,249,gold)+arrow(200+dx,249,200,249,gold):line(200,249,200+dx,249,gold))+label('x',200+dx/2,270,gold)
},
function cam({polar,point,line,ink,dim,gold,blue},t){
 const [x,y]=polar(200,192,32,t*Math.PI*2),h=y-67
 let s='<circle cx="'+x+'" cy="'+y+'" r="67" stroke="'+blue+'" stroke-width="2.4"/>'
 for(const z of [190,210])s+=line(z,51,z,79,dim,3)
 return s+line(200,192,x,y,blue)+point(x,y,blue)+point(200,192)+line(200,h,200,h-89,ink,5)+line(149,h,251,h,ink,4)+point(x,h,gold)
},
// I04 · Robotics
function elbows({line,point,label,blue,gold,dim},t){
 const d=50+198*t,h=Math.sqrt(124**2-d*d/4)
 let s=line(53,160,53+d,160,dim,1,'4 5')
 for(const [y,c] of [[160-h,blue],[160+h,gold]])s+=line(53,160,53+d/2,y,c,4)+line(53+d/2,y,53+d,160,c,4)+point(53+d/2,y)
 return s+point(53,160)+point(53+d,160)+label('P',74+d,160)
},
function workspace({line,point,polar,blue,gold,green},t){
 const b=64-55*t,q=polar(200,160,64,-1.2),p=polar(...q,b,.1)
 return '<circle cx="200" cy="160" r="64" stroke="'+blue+'" stroke-width="'+(2*b)+'" opacity=".18"/>'+[64+b,64-b].map(r=>'<circle cx="200" cy="160" r="'+r+'" stroke="'+blue+'"/>').join('')+line(200,160,...q,gold,3)+line(...q,...p,green,3)+point(200,160)+point(...q)+point(...p)
},
function robot({line,arrow,point,label,arc,blue,gold,dim,ink},t){
 const v=.78*t-.19,x=235-45*(1+v)/(1-v)
 let s=line(x,160,280,160,dim,1,'4 4')+point(x,160,gold)+label('O',x-11,181,gold)+line(190,160,280,160,ink,4)
 for(const [u,w] of [[190,v],[280,1]]){
   s+=line(u,139,u,181,ink,11)
   if(Math.abs(w)>.08)s+=arrow(u,160,u,160-111*w,blue,2.6)
   else s+=line(u,160,u,160-111*w,blue,2.6)
 }
 return s+arc(x,160,235-x,-1.2,1.2,gold)+point(235,160)
},
// I05 · Circuits
function potentiometer({line,arrow,label,point,blue,gold,green,dim,ink},t){
 const y=248-176*t
 let s=line(85,55,195,55)+line(85,265,321,265)+line(85,55,85,154)+line(85,166,85,265)+line(63,154,107,154,ink,3)+line(75,166,95,166,ink,3)
 s+=line(195,55,195,72)+line(195,248,195,265)+'<rect x="181" y="72" width="28" height="176" stroke="'+ink+'" stroke-width="2"/>'
 return s+line(195,248,195,y,green,7)+line(195,72,195,y,blue,7)+arrow(321,y,210,y,gold,2)+point(321,y,gold)+point(321,265)+label('V',49,160)+label('R',153,160)+label('U',348,(265+y)/2,gold)+line(321,y+6,321,259,dim,1,'4 4')
},
function rc({line,point,arrow,label,blue,gold,green,dim,ink},t){
 const V=x=>x<.5?1-Math.exp(-7*x):(1-Math.exp(-3.5))*Math.exp(-7*(x-.5))
 let s=arrow(182,238,371,238,dim)+arrow(182,238,182,62,dim)+label('t',371,256)+label('U',165,63,blue)
 s+=line(182,85,269,85,gold)+line(269,85,269,238,gold)+line(269,238,356,238,gold)
 const path=Array.from({length:161},(_,i)=>[182+174*i/160,238-153*V(i/160)])
 s+='<polyline points="'+path.join(' ')+'" stroke="'+blue+'" stroke-width="2.3"/>'
 s+=line(269,77,269,250,dim,1,'3 4')+point(182+174*t,238-153*V(t),green)
 s+=line(35,90,35,162)+line(35,172,35,238)+line(35,238,121,238)+line(21,162,49,162)+line(27,172,43,172)+line(35,90,65,90)+line(65,118,65,238)
 s+=point(65,90)+point(65,118)+line(65,t<.5?90:118,121,90,gold,2)+line(121,90,121,108)+'<rect x="112" y="108" width="18" height="38" stroke="'+ink+'"/>'
 return s+line(121,146,121,181)+line(121,191,121,238)+line(101,181,141,181,blue,3)+line(101,191,141,191,blue,3)+label('C',142,207,blue)+label('R',93,133)
},
function wheatstone({line,point,label,blue,gold,green,dim,ink},t){
 const a=200,b=34,c=285,r=.3+1.4*t,u=1/(1+r),v=.5
 let s=''
 for(const x of [65,335]){
   for(const y of [b,c]){
     const m=(x+a)/2,n=(y+160)/2,z=Math.atan2(160-y,x-a)
     s+=line(a,y,x,160)+'<rect x="-29" y="-10" width="58" height="20" transform="translate('+m+' '+n+') rotate('+(z*180/Math.PI)+')" fill="#101010" stroke="'+(x===65&&y===b?gold:ink)+'" stroke-width="1.8"/>'
     s+=label('R',m+(x<a?-26:26),n+(y<160?-16:16))
     if(x===65&&y===b)s+=line(m-20,n+20,m-20+45*t,n+20-45*t,gold,4)
   }
   s+=point(x,160)
 }
 s+=line(65,160,169,160,dim)+line(231,160,335,160,dim)+'<circle cx="200" cy="160" r="31" stroke="'+ink+'"/>'
 return s+line(200,177,200+75*(u-v),145,green,2)+point(200,177)+label('V',200,114,blue)+point(a,b)+point(a,c)
},
// I06 · Electronics
function bridge({line,point,arrow,polar,blue,gold,green,dim,ink},t){
 const v=Math.sin(4*Math.PI*t)
 let s=''
 for(const x of [34,192])for(const y of [77,243]){
   const u=y<160?[x,160]:[113,y],w=y<160?[113,y]:[x,160],angle=Math.atan2(w[1]-u[1],w[0]-u[0]),c=(x===34)===(y<160)===(v>0)&&Math.abs(v)>1e-8?green:dim
   const m=(113+x)/2,n=(160+y)/2
   s+=line(...u,...w,c,1.9)+'<g transform="translate('+m+' '+n+') rotate('+(angle*180/Math.PI)+')"><path d="M-9 -10L9 0L-9 10Z" fill="'+c+'"/><path d="M9 -11V11" stroke="'+c+'" stroke-width="2"/></g>'
 }
 s+=line(113,77,113,132)+'<rect x="104" y="132" width="18" height="56" stroke="'+ink+'"/>'+line(113,188,113,243)+point(34,160,blue)+point(192,160,blue)
 for(const [y,c,fn] of [[113,blue,z=>z],[220,green,Math.abs]]){
   const pts=Array.from({length:161},(_,i)=>[220+i,y-43*fn(Math.sin(i*Math.PI/40))])
   s+=line(220,y,380,y,dim,1)+'<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="2"/>'+point(220+160*t,y-43*fn(v),gold)
 }
 return s+line(220+160*t,55,220+160*t,250,gold,1,'4 4')
},
function saturation({line,arrow,label,blue,gold,dim,clamp},t){
 let s=arrow(33,160,378,160,dim)+arrow(49,286,49,31,dim)+label('t',371,178)
 for(const y of [99,221])s+=line(49,y,362,y,dim,1,'4 4')
 for(const [lim,c] of [[130,blue],[61,gold]]){
   const pts=Array.from({length:321},(_,i)=>[49+i,160-clamp((28+99*t)*Math.sin(i*Math.PI/80),-lim,lim)])
   s+='<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="'+(lim===61?2.3:1.6)+'"/>'
 }
 return s
},
function schmitt({line,point,arrow,label,gold,blue,green,dim},t){
 const x=52+296*(1-Math.abs(2*t-1)),y=t>=1/3&&t<5/6?77:243
 let s=arrow(28,160,373,160,dim)+arrow(200,276,200,40,dim)+label('x',368,178)+label('y',182,37)
 for(const u of [151,249])s+=line(u,55,u,263,dim,1,'4 4')
 return s+arrow(52,243,249,243,blue,2,.75)+arrow(249,243,249,77,blue,2,.55)+arrow(348,77,151,77,green,2,.75)+arrow(151,77,151,243,green,2,.55)+line(249,77,348,77,green,2)+line(52,243,151,243,green,1)+line(x,160,x,y,gold,1.3,'3 3')+point(x,y,gold)
},
// I07 · Control
function poles({line,arrow,label,blue,gold,dim},t){
 const d=.12+.83*t,b=Math.sqrt(1-d*d),step=x=>1-Math.exp(-d*x)*(Math.cos(b*x)+d/b*Math.sin(b*x))
 let s=arrow(21,160,157,160,dim)+arrow(124,267,124,45,dim)+arrow(181,242,380,242,dim)+arrow(181,242,181,49,dim)+line(181,142,370,142,dim,1,'4 4')+label('t',370,261)
 for(const y of [160+84*b,160-84*b]){
   const x=124-84*d
   s+=line(x-5,y-5,x+5,y+5,gold,2.4)+line(x-5,y+5,x+5,y-5,gold,2.4)
 }
 const pts=Array.from({length:191},(_,i)=>[181+i,242-100*step(i/13)])
 return s+'<polyline points="'+pts.join(' ')+'" stroke="'+blue+'" stroke-width="2.25"/>'
},
function feedback({line,label,arrow,point,dim,blue,gold,green,ink},t){
 const r=46+86*t,y=.7*r
 let s='<circle cx="128" cy="128" r="17" stroke="'+ink+'"/><rect x="207" y="104" width="67" height="48" stroke="'+ink+'"/>'
 s+=arrow(39,128,111,128,blue,2)+arrow(145,128,207,128,gold,2)+arrow(274,128,356,128,green,2)+point(317,128)+line(317,128,317,202)+line(317,202,128,202)+arrow(128,202,128,145)
 s+=label('r',65,106,blue)+label('e',174,106,gold)+label('K',240,128)+label('y',322,106,green)+line(138,158,148,158)
 return s+line(105,256,105+r,256,blue,4)+line(105,270,105+y,270,green,4)+line(105+y,270,105+r,270,gold,4)+line(105+y,247,105+y,279,dim,1,'3 3')+line(105,247,105,279,dim,1)+line(105+r,247,105+r,279,dim,1)
},
function discrete({line,point,arrow,polar,blue,gold,dim},t){
 const r=.76+.36*t,a=.79
 let s='<circle cx="103" cy="160" r="71" stroke="'+dim+'"/>'+arrow(19,160,190,160,dim)+arrow(103,248,103,71,dim)+point(...polar(103,160,r*71,-a),gold)+arrow(205,160,384,160,dim)
 for(let i=0;i<17;i++){
   const x=207+i*10,y=160-19*r**i*Math.cos(i*a)
   s+=line(x,160,x,y,blue,1.2)+point(x,y,blue)
 }
 return s
},
// I08 · Signals
function aliasing({line,point,arrow,label,blue,gold,green,dim},t){
 const n=7+8*t
 let s=arrow(26,160,380,160,dim)+label('t',375,180)
 for(const [f,c] of [[6,blue],[6-n,gold]]){
   const pts=Array.from({length:337},(_,i)=>[32+i,160-82*Math.cos(i*2*Math.PI*f/336)])
   s+='<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="1.9"/>'
 }
 for(let i=0;i<=n;i++)s+=point(32+336*i/n,160-82*Math.cos(i*12*Math.PI/n),green)
 return s
},
function convolution({line,point,arrow,blue,gold,green,dim},t){
 const x=50+200*t,h=100-Math.abs(150-x)
 let s=arrow(26,134,377,134,dim)+arrow(26,271,377,271,dim)
 s+='<rect x="'+Math.max(x,150)+'" y="65" width="'+h+'" height="69" fill="'+green+'" opacity=".3"/>'
 for(const [a,c,y] of [[150,blue,48],[x,gold,65]])s+=line(a,134,a,y,c,2)+line(a,y,a+100,y,c,2)+line(a+100,y,a+100,134,c,2)
 return s+line(100,271,200,171,green,2)+line(200,171,300,271,green,2)+line(x+50,134,x+50,271,dim,1,'4 4')+point(x+50,271-h,gold)
},
function average({line,point,blue,gold,green,dim},t){
 const a=Array.from({length:23},(_,i)=>157-54*Math.sin(i*.31)-28*Math.cos(2.6*i)-15*Math.sin(i*1.73)),w=1+Math.round(t*5)
 let s='<rect x="'+(200-15*w-7.5)+'" width="'+(30*w+15)+'" y="38" height="241" fill="'+blue+'" opacity=".12"/>'
 const pts=[]
 a.forEach((y,i)=>{
   const x=35+15*i
   s+=point(x,y,dim)
   if(i>=w&&i+w<a.length)pts.push([x,a.slice(i-w,i+w+1).reduce((u,v)=>u+v)/(2*w+1)])
 })
 return s+'<polyline points="'+pts.join(' ')+'" stroke="'+green+'" stroke-width="2"/>'+point(...pts[11-w],gold)
},
// I09 · Communications
function modulation({line,point,blue,gold,dim},t){
 const m=.25+1.35*t
 let s=line(24,160,376,160,dim,1)
 for(const k of [1,-1,0]){
   const pts=Array.from({length:1057},(_,i)=>[24+i/3,160-43*(1+m*Math.cos(i*Math.PI/528))*(k||Math.cos(i*Math.PI/24))])
   s+='<polyline points="'+pts.join(' ')+'" stroke="'+(k?gold:blue)+'" stroke-width="'+(k?2:1.25)+'"/>'
 }
 if(m>=1)s+=point(24+176*Math.acos(-1/m)/Math.PI,160,gold)
 return s
},
function qpsk({arrow,line,point,label,blue,gold,green,dim},t){
 const x=200+106*Math.cos(2*Math.PI*t),y=160-96*Math.sin(2*Math.PI*t)
 let s=arrow(55,160,345,160,dim)+arrow(200,297,200,23,dim)+label('I',338,180)+label('Q',177,26)
 for(const a of [-1,1])for(const b of [-1,1]){
   const u=200+72*a,v=160+72*b,on=a===(x<200?-1:1)&&b===(y<160?-1:1)
   if(on)s+=line(x,y,u,v,green,1.3,'4 4')+'<circle cx="'+u+'" cy="'+v+'" r="9" stroke="'+green+'"/>'
   s+=point(u,v,on?green:blue)
 }
 return s+line(200,160,x,y,gold)+point(x,y,gold)
},
function hamming({label,line,point,blue,green,gold,dim},t){
 const k=1+Math.round(6*t),coords=[[200,97],[108,76],[292,76],[200,78],[200,234],[136,171],[264,171],[200,137]]
 let s=''
 for(const [i,[x,y]] of [[122,108],[278,108],[200,196]].entries()){
   const c=k&(1<<i)?gold:dim
   s+='<circle cx="'+x+'" cy="'+y+'" r="92" stroke="'+c+'" stroke-width="1.8" fill="'+c+'" fill-opacity=".055"/>'
 }
 for(let i=1;i<=7;i++){
   const [x,y]=coords[i]
   s+=label(String(i),x,y,i===k?gold:blue)
   if(i===k)s+='<circle cx="'+x+'" cy="'+y+'" r="13" stroke="'+gold+'"/>'
 }
 return s
},
// I10 · Digital logic
function adder({line,label,arrow,ink,gold,green,dim,blue},t){
 const n=Math.round(7*t),bits=[n>>2,(n>>1)&1,n&1],sum=bits.reduce((a,b)=>a+b)
 let s='<rect x="139" y="74" width="121" height="172" stroke="'+ink+'" stroke-width="1.7"/>'
 s+=line(174,160,225,160)+line(199,135,199,185)
 for(const [i,v] of bits.entries()){
   const y=107+53*i,c=v?blue:dim
   s+=arrow(57,y,139,y,c,2)+label(String(v),38,y,c)+label(['A','B','C'][i],76,y-17,c)
 }
 for(const [i,v] of [sum%2,sum>>1].entries()){
   const y=128+64*i,c=v?(i?gold:green):dim
   s+=arrow(260,y,338,y,c,2)+label(String(v),357,y,c)+label(i?'C':'S',303,y-17,c)
 }
 return s
},
function flipflop({line,label,blue,gold,green,dim},t){
 const d=43+193*t
 let s=''
 for(let i=0;i<4;i++)s+=line(61+80*i,41,61+80*i,271,dim,1,'4 4')
 for(const [y,c,k,edges] of [[85,blue,'C',[61,101,141,181,221,261,301,341]],[174,gold,'D',[d,d+89]],[262,green,'Q',[]]]) {
   let a=48,b=y
   const steps=k==='Q'?[61,141,221,301].filter(x=>(x>=d&&x<d+89)!==(x-80>=d&&x-80<d+89)):edges
   s+=label(k,29,y-17,c)
   for(const x of steps){
     const n=b===y?y-35:y
     s+=line(a,b,x,b,c,2)+line(x,b,x,n,c,2)
     a=x;b=n
   }
   s+=line(a,b,369,b,c,2)
 }
 return s
},
function glitch({line,label,blue,gold,green,dim},t){
 const x=158+128*t
 let s=line(158,43,158,279,dim,1,'4 4')+line(x,43,x,279,dim,1,'4 4')
 for(const [y,c,k,p] of [[87,blue,'A',[[50,87],[158,87],[158,47],[361,47]]],[177,gold,'B',[[50,137],[x,137],[x,177],[361,177]]],[267,green,'Q',[[50,267],[158,267],[158,227],[x,227],[x,267],[361,267]]]]){
   s+=label(k,29,y-20,c)+'<polyline points="'+(k==='Q'&&t===0?[[50,267],[361,267]]:p).join(' ')+'" stroke="'+c+'" stroke-width="2.2"/>'
 }
 return s
},
// I11 · Hydraulics
function press({line,arrow,label,ink,blue,gold,dim},t){
 const w=60+92*t,x=271-w/2,X=271+w/2,y=160-3120/w
 let s='<path d="M45 212V261H'+X+'V'+y+'H'+x+'V232H105V212Z" fill="'+blue+'" opacity=".22"/>'
 for(const [a,b] of [[45,105],[x,X]]){
   const h=a===45?212:y
   s+=line(a,66,a,a===45?261:232)+line(b,66,b,a===45?232:261)+line(a,h,b,h,ink,6)+line(a,160,b,160,dim,1,'4 4')+line((a+b)/2,h,(a+b)/2,h-27,ink,5)
 }
 return s+line(45,261,X,261)+line(105,232,x,232)+arrow(75,149,75,183,gold,2.4)+arrow(271,y-27,271,y-27-34*w/60,blue,2.4)+label('F',56,140,gold)
},
function venturi({line,arrow,blue,green,ink,dim},t){
 const r=46-22*t,h=49+27*((46/r)**2-1)
 let s=''
 for(const [x,y,z] of [[86,154,49],[241,200-r,h]]){
   s+='<rect x="'+(x-8)+'" y="'+z+'" width="16" height="'+(y-z)+'" fill="'+blue+'" opacity=".24"/>'
   for(const d of [-8,8])s+=line(x+d,31,x+d,y,ink,1.4)
   s+=line(x-8,z,x+8,z,blue,2)
 }
 const pts=[[25,154],[134,154],[196,200-r],[282,200-r],[344,154],[375,154]]
 for(const side of [pts,pts.map(([x,y])=>[x,400-y])])s+='<polyline points="'+side.join(' ')+'" stroke="'+ink+'" stroke-width="2"/>'
 s+='<polygon points="'+pts.concat(pts.slice().reverse().map(([x,y])=>[x,400-y])).join(' ')+'" fill="'+blue+'" opacity=".13"/>'
 return s+arrow(58,200,98,200,green,2)+arrow(200,200,200+40*46/r,200,green,2)+line(94,49,232,49,dim,1,'3 4')
},
function tank({line,arrow,blue,green,dim,ink},t){
 const y=231-152*t,h=y-66
 let s='<rect x="43" y="66" width="132" height="211" fill="'+blue+'" opacity=".2"/>'
 s+=line(43,38,43,277)+line(43,277,175,277)+line(175,38,175,y-4)+line(175,y+4,175,277)+line(43,66,175,66,blue,2)+line(175,y-4,188,y-4)+line(175,y+4,188,y+4)
 const p=Array.from({length:81},(_,i)=>[188+2*Math.sqrt(h*(277-y))*i/80,y+(277-y)*(i/80)**2])
 return s+'<polyline points="'+p.join(' ')+'" stroke="'+blue+'" stroke-width="4"/>'+line(175,277,385,277,dim)+arrow(188,y,188+6*Math.sqrt(h),y,green,2.1)
},
// I12 · Heat
function wall({line,label,arrow,gold,blue,dim},t){
 const d=50+180*t,x=61+d,y=66+177*d/(d+(280-d)/3)
 let s=arrow(43,264,370,264,dim)+arrow(43,264,43,33,dim)+label('T',23,36)+label('x',375,283)
 for(const [a,b,c] of [[61,x,gold],[x,341,blue]])s+='<rect x="'+a+'" y="46" width="'+(b-a)+'" height="217" fill="'+c+'" opacity=".1"/>'
 return s+line(x,46,x,263,dim,1,'4 4')+line(61,66,x,y,gold,2.4)+line(x,y,341,243,blue,2.4)
},
function interfaceJump({line,point,label,arrow,gold,blue,dim},t){
 const h=93/(1+2*t)
 let s=arrow(41,267,374,267,dim)+arrow(41,267,41,31,dim)+label('T',23,40)+label('x',368,286)
 for(const [x,c] of [[60,gold],[200,blue]])s+='<rect x="'+x+'" y="46" width="140" height="220" fill="'+c+'" opacity=".12"/>'
 return s+line(60,63,200,63+h,gold,2.4)+line(200,63+h,200,249-h,dim,1.4,'3 4')+line(200,249-h,340,249,blue,2.4)+point(200,63+h,gold)+point(200,249-h,blue)
},
function exchanger({line,arrow,label,dim,blue,gold},t){
 const counter=t>=.5
 let s=arrow(48,265,374,265,dim)+arrow(48,265,48,31,dim)+label('T',28,40)+label('x',369,285)
 for(const hot of [true,false]){
   const c=hot?gold:blue,rev=counter&&!hot
   const pts=Array.from({length:101},(_,i)=>{
     const x=i/100,d=counter?(hot?x:1-x)*.5:(1-Math.exp(-2*x))/2
     return [66+276*x,hot?54+189*d:243-189*d]
   })
   s+='<polyline points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="2.5"/>'+arrow(...pts[rev?56:44],...pts[rev?44:56],c,2)
 }
 return s
},
// I13 · Instrumentation
function quantizer({line,label,arrow,point,blue,gold,green,dim},t){
 const x=58+t*280,y=252-180*t,q=252-30*Math.round(t*6)
 let s=arrow(43,267,374,267,dim)+arrow(43,267,43,35,dim)+label('U',24,39)+line(58,252,338,72,dim,1.3,'4 4')
 for(let j=0;j<=6;j++){
   const h=252-30*j,a=Math.max(58,58+(j-.5)*280/6),b=Math.min(338,58+(j+.5)*280/6)
   s+=line(a,h,b,h,blue,2.4)
   if(j<6)s+=line(b,h,b,h-30,blue,1,'3 4')
 }
 return s+line(x,267,x,y,dim,1)+line(x,y,x,q,gold,3)+point(x,y,green)+point(x,q,gold)
},
function calibration({line,point,label,arrow,green,gold,blue,dim},t){
 const b=57*Math.max(0,1-2*t),k=.53+.47*Math.max(0,2*t-1)
 let s=arrow(56,265,366,265,dim)+arrow(56,265,56,35,dim)+label('x',361,282)+label('y',35,37)
 s+=line(56,265,270,51,dim,1.4,'4 4')+line(56,265-b,270,265-b-214*k,blue,2.3)
 for(let i=0;i<6;i++)s+=point(56+40*i,265-b-k*40*i,gold)
 return s
},
function parallax({line,point,polar,arc,blue,gold,dim,ink},t){
 const x=62+276*t,d=200+(200-x)*62/111,a=Math.atan2(111,200-x)
 let s=line(47,232,353,232)+line(200,59,200,232,dim,1,'4 4')
 for(let i=-10;i<=10;i++)s+=line(200+15*i,232,200+15*i,232+(i%5?7:15))
 s+=line(x,59,d,232,gold,1.5,'5 4')+point(d,232,gold)+line(189,170,211,170,blue,5)+point(200,170)
 return s+arc(x,59,20,a-1.6,a+1.6,ink)+point(...polar(x,59,14,a),blue)
},
// I14 · Technical drawing
function orthographic({line,point,label,dim,blue,gold,ink},t){
 const x=125+133*t
 let s=line(36,164,361,164,dim,1,'5 5')+line(x,59,x,257,dim,1,'3 4')
 for(const [pts,c] of [[[[66,135],[66,59],[x,59],[324,105],[324,135]],blue],[[[66,203],[x,203],[324,203],[324,267],[66,267]],ink]]){
   s+='<polygon points="'+pts.join(' ')+'" stroke="'+c+'" stroke-width="2"/>'
 }
 return s+line(x,203,x,267)+point(x,59,gold)+point(x,203,gold)+label('P',x,39,gold)
},
function cutaway({line,point,arrow,ink,gold,blue,dim},t){
 const d=132*t-66,w=Math.sqrt(Math.max(0,48**2-d**2))
 let s='<rect x="69" y="23" width="262" height="144" stroke="'+ink+'" stroke-width="1.8"/><circle cx="200" cy="95" r="48" stroke="'+ink+'" stroke-width="1.8"/>'
 s+=line(44,95+d,356,95+d,gold,1.5,'6 4')
 for(const x of [44,356])s+=arrow(x,95+d-17,x,95+d+10,gold)
 for(const [a,b] of w?[[69,200-w],[200+w,331]]:[[69,331]]){
   for(let x=a-60;x<b;x+=10){
     const u=Math.max(a,x),v=Math.min(b,x+60)
     s+=line(u,275-u+x,v,275-v+x,dim,1)
   }
   s+='<rect x="'+a+'" y="215" width="'+(b-a)+'" height="60" stroke="'+blue+'" stroke-width="1.8"/>'
 }
 return s
},
function development({line,point,blue,gold,dim,ink},t){
 const r=46,a=2*Math.PI*t,origin=54+146*(1-t),u=origin+r*a
 const p=b=>[u+r*Math.sin(b),100+17*(1-Math.cos(b))]
 let s=''
 for(const dy of [0,106]){
   const pts=Array.from({length:121},(_,i)=>{const [x,y]=p((2*Math.PI-a)*i/120);return [x,y+dy]})
   s+=line(origin,100+dy,u,100+dy,gold,2.2)+'<polyline points="'+pts.join(' ')+'" stroke="'+blue+'" stroke-width="2"/>'
 }
 for(let i=0;i<=12;i++){
   const b=i*Math.PI/6,[x,y]=b<=a?[origin+b*r,100]:p(b-a)
   s+=line(x,y,x,y+106,i===0||i===12?ink:dim,i===0||i===12?2:1,Math.cos(b-a)>0&&b>a?'4 4':'')
 }
 return s+point(u,100,gold)
}
]
