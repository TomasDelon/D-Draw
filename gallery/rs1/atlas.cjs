// Authoring helpers return D Draw statements. Only the scene compiler paints.
const live=typeof module!=='undefined'?require('./live.cjs'):liveSources
function preset(id,step,n,measure,credentials,measurements=false){
 const reuse={67:2,76:5,77:4,78:0}
 if(id in reuse)return {...credentials[reuse[id]],count:1,caption:''}
 const s=[],push=(...a)=>s.push(...a),each=(m,fn)=>{for(let i=0;i<m;i++)fn(i)}
 const b='sky',g='mint',o='gold',r='red',v='lilac',w='ink',d='sub',f='wire',p='panel'
 const {A,B,C,M}=n
 const sig=id=>n.sig.replaceAll('@',()=>id)
 let caption='',count=1
 function cases(...names){count=names.length;caption=names[step]}
 const pulse=(x,y,X,Y,c,phase='t/2')=>{
  push('group(0,0,0,1,fade('+phase+',0,.05,.95,1))')
  dot(x+'+('+X+'-'+x+')*('+phase+')',y+'+('+Y+'-'+y+')*('+phase+')',c,5.5)
  push('end()')
 }
 const point=(x,y)=>'point('+x+','+y+')'
 function tex(x,y,t,col=w,size=24,max=170){
  const m=measure(String(t)),z=Math.min(size,max/m.width,32/m.height)
  push('tex("'+t+'",'+x+','+y+','+z.toFixed(2)+','+col+')')
 }
 const txt=(x,y,t,c=w,size=22,max=180)=>tex(x,y,'\\mathrm{'+String(t).replaceAll(' ','\\;').replaceAll('-','\\text{-}')+'}',c,size,max)
 const path=(a,c=f,width=2,fill='none',opacity=1)=>push('path('+[fill,c,width,opacity,...a.map(([x,y],i)=>(i?'L':'M')+'('+x+','+y+')')].join(',')+')')
 const line=(x,y,X,Y,c=f,k=2)=>path([[x,y],[X,Y]],c,k)
 const dash=(...a)=>{push('dash(5,6)');line(...a);push('end()')}
 const arrow=(x,y,X,Y,c=b)=>push('link('+point(x,y)+','+point(X,Y)+','+c+')')
 const dot=(x,y,c=g,k=5,stroke='none')=>push('circle('+[x,y,k,c,stroke,1.8].join(',')+')')
 const rect=(x,y,W,H,c=f,fill=p,rad=6)=>push('roundRect('+[x,y,W,H,rad,fill,c,1.6].join(',')+')')
 function chip(x,y,t,c=b,W=105,H=42,plain=false){
  rect(x-W/2,y-H/2,W,H,c,'tint(panel,'+c+',.09)')
  ;(plain?txt:tex)(x,y,t,c,22,W-12)
 }
 function icon(x,y,type='r',c=w,k=1.1){
  const name={r:'router',s:'server',pc:'computer',doc:'document',lock:'padlock',mail:'envelope',key:'key'}[type]
  push(name+'('+point(x,y)+','+k+','+c+(type==='key'?'':',panel')+(type==='s'?',mint':'')+')')
 }
 const check=(x,y,ok)=>push('checkMark('+point(x,y)+',1,'+(ok?'mint,1':'red,0')+')')
 function band(x,y,X,Y,h,c){
  path([[x,y],[X,Y],[X,Y+h],[x,y+h],[x,y]],c,1.7,'tint(panel,'+c+',.19)')
 }
 function span(x,X,y,t,c=o){
  line(x,y,X,y,c);line(x,y-7,x,y+7,c);line(X,y-7,X,y+7,c);tex((x+X)/2,y-20,t,c,21)
 }
 function chain(labels,y=120,active=-1){
  const xs=labels.map((_,i)=>60+480*i/(labels.length-1))
  labels.forEach((a,i)=>{
   let x=xs[i]
   if(i)arrow(xs[i-1]+33,y,x-33,y,active<0?b:i===active+1?o:f)
   if(i===active+1&&[46,47,48].includes(id))pulse(xs[i-1]+33,y,x-33,y,o)
   icon(x,y,i===0?'pc':i===xs.length-1?'s':'r',i===active||i===active+1?o:w)
   tex(x,y-48,a,d,22,92)
  });return xs
 }
 function lanes(labels,x=80,X=520,y=46,Y=302){
  labels.forEach((a,i)=>{const u=x+i*(X-x)/(labels.length-1);tex(u,y-15,a,w,24,128);line(u,y+9,u,Y)})
 }
 function seq(labels,events,x=80,X=520,top=48,bot=306){
  lanes(labels,x,X,top,bot)
  events.forEach(([a,t,c,lost],i)=>{
   const y=top+27+(bot-top-62)*i/Math.max(1,events.length-1)
   const start=a?X:x,end=a?x:X,h=lost?start+.64*(end-start):end
   arrow(start,y,h,y+22,c)
   tex((x+X)/2,y-10,t,c,21,X-x-32)
   if(lost)tex(h+(a?-15:15),y+22,'\\times',r,28)
  })
 }
 function blocks(values,y,colors,x=56,W=488,H=48){
  const k=W/values.length
  values.forEach((t,i)=>{const c=colors[i]||f;rect(x+i*k+1,y-H/2,k-3,H,c,'tint(panel,'+c+',.12)',3);if(t!=='')tex(x+(i+.5)*k,y,t,c===f?d:c,22,k-7)})
 }
 const roles=[A,B],prefix='10.0.0.'
 const num=(x,y,t,c=d)=>tex(x,y,t,c,20)
 const title=(x,y,t,c=d)=>txt(x,y,t,c,20)
 const result=()=>{const body=s.join('\n')
 return {caption,count,source:'scene(600,340,2)\nload(network,credentials)\nrect(0,0,600,340,#101214)\nink=#e2e8eb\nsub=#a5b7c3\npanel=#152029\nwire=#495e6d\ngold=#ffc079\nsky=#83caff\nmint=#69ddc0\nlilac=#c7a6ff\nred=#ff897a\n'+(body.includes('link(')?'load(links)\n':'')+body}}
 const j=step,on=j===0
 const observe=(name,value)=>push('observe('+name+','+value+')')
 if(id===1||id===2){
  cases('Acceso','Proveedor','Centro de datos')
  chain([A,'R_1','R_2',B],105,j)
  if(id===1){
   pulse(91+j*160,105,182+j*160,105,o)
   const fields=['MAC','IP','TCP','Datos']
   blocks(fields.map(t=>'\\mathrm{'+t+'}'),221,[o,b,g,w],80,440)
   tex(135,278,[A+'\\to R_1','R_1\\to R_2','R_2\\to '+B][j],o,20,115);tex(245,278,A+'\\to '+B,b)
  }else{
   ;[0,1,2,3].forEach(i=>{let x=60+i*160
    ;['Enlace','IP','TCP','App'].slice(0,i===0||i===3?4:2).forEach((a,k)=>chip(x,287-k*36,a,i===j||i===j+1?[o,b,g,w][k]:d,94,32,true))
   })
  }
 }else if(id===3||id===5){
  cases(...(id===3?['Tránsito · 2 saltos','Peering · 1 salto']:['Ida','Vuelta']))
  const top=id===3?on:true,back=id===5
  const edge=(x,y,X,Y,c,rev=false)=>rev?arrow(X,Y,x,y,c):arrow(x,y,X,Y,c)
  edge(108,150,268,78,on?b:f);edge(332,78,492,150,on?b:f)
  if(back){edge(108,185,268,262,on?f:g,true);edge(332,262,492,185,on?f:g,true);icon(300,276,'r',g);tex(300,320,'R_2',g)}
  else edge(116,168,484,168,top?f:g)
  icon(300,62,'r',b);tex(300,20,back?'R_1':'T',b)
  ;[80,520].forEach((x,i)=>{icon(x,168,back?(i?'s':'pc'):'r');tex(x,222,back?roles[i]:'\\mathrm{ISP}_'+(i+1))})
  if(!back)title(300,204,'Peering',g)
  if(on){pulse(108,150,268,78,b,'t');pulse(332,78,492,150,b,'t-1')}
  else if(back){pulse(492,185,332,262,g,'t');pulse(268,262,108,185,g,'t-1')}
  else pulse(116,168,484,168,g)
 }else if(id===4){
  cases('Ambos transmiten','Segunda fuente en silencio')
  ;['Circuitos','Paquetes'].forEach((t,i)=>{
   title(117,54+143*i,t);arrow(42,122+143*i,554,122+143*i,d)
   blocks(Array.from({length:10},(_,k)=>k%2?(on?B:i?A:''):A),100+143*i,Array.from({length:10},(_,k)=>k%2?(on?g:i?b:f):b))
  })
 }else if(id===6||id===7){
  cases(...(id===6?['Enlace largo','Enlace corto','Distancia media']:['1 Mbit/s','2 Mbit/s','4 Mbit/s']))
  let source=live.transmission.replace('"A"',()=>'"'+A+'"').replace('"B"',()=>'"'+B+'"')
  if(id===6)source=source.replace('drag(438','drag('+[504,287,389][j])
  else source=source.replace('drag(438,224,514)','472').replace('handle(x,x)\n computer(point(x,57),1,mint,panel)\nend()','computer(point(x,57),1,mint,panel)').replace('emitTime=66','emitTime='+96/2**j)
  return {source,caption,count}
 }else if(id===8||id===11){
  cases(...(id===11?['2 segmentos','4 segmentos','1 segmento']:['1 segmento','2 segmentos','4 segmentos']))
  const k=2**(id===11?(j+1)%3:j),h=100/k,cols=[b,g,o,v]
  function schedule(x,X,m){
   const mid=(x+X)/2,dt=100/m
   lanes([A,'R',B],x,X,48,302)
   each(m,i=>{
    band(x,67+i*dt,mid,82+i*dt,dt,cols[i])
    band(mid,82+(i+1)*dt,X,97+(i+1)*dt,dt,cols[i])
   })
   dot(X,197+dt,g)
  }
  observe('lastByte',197+h);observe('segments',k)
  if(id===8){schedule(65,535,k);dot(300,82+h,o);tex(359,67+h,'t_1',o)}
  else{
   schedule(34,253,1);schedule(346,565,k)
   dash(253,297,565,297);dash(253,197+h,565,197+h)
   if(k>1){arrow(301,297,301,197+h,o);arrow(301,197+h,301,297,o)}
   tex(143,320,'T_1',d,20);tex(455,320,'T_'+k,g,20)
   observe('saved',100-h)
  }
 }else if(id===9){
  cases('Salida lenta','Salida equilibrada')
  const xs=chain([A,'R_1','R_2',B],90)
  ;[4,on?1:4,4].forEach((t,i)=>tex(xs[i]+80,62,t+'C',i===1?o:b))
  each(3,i=>{num(70,167+55*i,'t_'+(i+1));blocks(Array(9).fill(''),167+55*i,Array.from({length:9},(_,k)=>on&&k<3*(i+1)?o:f),111,360,35);num(515,167+55*i,on?3*(i+1):0,o)})
 }else if(id===10||id===16){
  cases('RTT corto','RTT largo')
  const h=on?58:91
  lanes(roles,110,490)
  arrow(110,75,490,75+h);arrow(490,104+h,110,104+2*h,g)
  tex(301,56+h/2,M,b);txt(301,124+1.5*h,'ACK',g)
  line(490,75+h,490,104+h,o,6)
  if(id===16){rect(100,83,20,21+2*h,o,'#493724',2);arrow(110,112+2*h,214,112+2*h+h*104/380,b);title(201,132,'Espera',o)}
  else{
   function dimension(x,a,z,t,c,dx){
    arrow(x,a,x,z,c);arrow(x,z,x,a,c);tex(x+dx,(a+z)/2,t,c,18)
   }
   dimension(73,75,104+2*h,'RTT',o,-36)
   dimension(516,75,75+h,'T_1',b,32)
   dimension(516,75+h,104+h,'T_s',o,32)
   dimension(516,104+h,104+2*h,'T_2',g,32)
   ;[75,104+2*h].forEach(y=>dash(110,y,516,y))
   observe('roundTrip',2*h+29)
  }
 }else if(id===12||id===13){
  cases(...(id===12?['Dos segmentos','Cuatro segmentos','Ocho segmentos']:['17 bytes','16 bytes']))
  if(id===13)return {source:live.fragment.replace('drag(17','drag('+(17-j)),caption,count}
  const amount=16,cap=8/2**j,k=amount/cap
  span(50,50+amount*20,94,amount,b);rect(50,97,amount*20,39,b,p)
  observe('payload',amount);observe('wireBytes',amount+k)
  let x=50
  each(k,i=>{let L=Math.min(cap,amount-i*cap)*20
   dash(50+i*cap*20,136,x+20,217);rect(x,217,20,42,o,'#553c21',1);rect(x+20,217,L,42,b,'#18334a',1);x+=20+L})
  tex(296,298,amount+'+'+k+'='+(amount+k),w)
  chip(460,95,'H=1',o)
 }else if(id===14){
  cases('1 bloque','2 bloques','4 bloques','8 bloques','16 bloques')
  const times=[1,2,4,8,16].map(k=>(k+2)*(64/k+2))
  blocks(Array(2**j).fill(''),47,Array(2**j).fill(b),64,466,33)
  arrow(72,282,557,282,d);arrow(72,282,72,86,d);tex(43,90,'T');tex(562,305,'n')
  path(times.map((a,i)=>[100+103*i,279-.88*a]),b)
  times.forEach((a,i)=>{const x=100+103*i;dot(x,279-.88*a,i===j?o:b,i===j?8:4);num(x,305,2**i);if(j===i)num(x,258-.88*a,a,o)})
  tex(373,90,'L=64,\\ H=2,\\ h=3',d,20,220)
 }else if(id===15){
  cases('En vuelo','Enlace lleno','Llegan los primeros bits')
  icon(48,154,'pc');icon(550,154,'s');line(80,154,518,154)
  const k=[5,10,14][j]
  each(Math.min(k,10),i=>{rect(90+42*i,135,37,38,b,p);num(108+42*i,154,k-i,b)})
  span(90,85+42*Math.min(k,10),101,Math.min(k,10),g)
  tex(300,253,k+'-'+Math.max(0,k-10)+'='+Math.min(10,k),w)

 }else if(id===17){
  cases('ACK 2','ACK 4','ACK 6')
  return {source:live.window.replace('drag(2','drag('+(2+2*j)),caption,count}
 }else if(id===18){
  cases('2 por turno','1 por turno','3 por turno')
  return {source:live.queue.replace('choice(2','choice('+[2,1,3][j]),caption,count}
 }else if(id===19){
  cases('Carga 0,45','Carga 0,8')
  let seed=812,time=0,end=0,q=0
  const rand=()=>-Math.log((seed=seed*16807%2147483647)/2147483647)
  const rho=on?.45:.8,ev=[],hist=Array(8).fill(0)
  while(time<6000){time+=rand()/rho;end=Math.max(end,time)+rand();ev.push([time,1],[end,-1])}
  let old=0;const pts=[[52,139]]
  for(const [t,h] of ev.sort((a,b)=>a[0]-b[0])){
   hist[Math.min(7,q)]+=(Math.min(6000,t)-old)/6000
   if(t>6000)break
   if(t<45)pts.push([52+t*11,139-q*10],[52+t*11,139-(q+h)*10])
   q+=h;old=t
  }
  if(measurements)return {pts,hist,rho}
  observe('mass',hist.reduce((a,b)=>a+b));observe('idle',hist[0])
  path(pts,b,1.8);arrow(52,140,569,140,d);tex(27,61,'Q');tex(566,161,'t')
  each(8,i=>{const x=76+i*61;rect(x,287-hist[i]*170,26,hist[i]*170,b,'#22486a',1)
   dot(x+13,287-(i<7?(1-rho)*rho**i:rho**7)*170,o,4);num(x+13,307,i===7?'7+':i)})
  tex(419,185,'\\rho='+rho+'\\quad\\mu=1',o,20);tex(43,238,'p_n',d,19)
 }else if(id===20){
  cases('50 %','80 %','90 %','95 %')
  return {source:live.saturation.replace('drag(.89','drag('+[.5,.8,.9,.95][j]),caption,count}
 }else if(id===21||id===24){
  cases('Ethernet','IPv4','UDP','Datos','Relleno')
  const packet=live.frame.replace('choice(0','choice('+j)
  const source=id===21?packet:packet.replace('span(0,total,260,"L=",ink)',
   'span(item(offsets.start,1),item(offsets.stop,3),246,"L_{IP}=",sky)\nspan(item(offsets.start,2),item(offsets.stop,3),297,"L_{UDP}=",mint)')
  return {source,caption,count}
 }else if(id===22){
  cases('TTL','MAC','IP','TCP','Datos')
  chain([A,'R',B],70)
  const cs=[1,2,0,3,4].map(i=>i===j?o:d)
  ;[[A+'\\to R_1',A+'\\to '+B,64,'p\\to q',M],['R_2\\to '+B,A+'\\to '+B,63,'p\\to q',M]].forEach((a,i)=>blocks(a,173+i*102,cs,40,520))
  ;['MAC','IP','TTL','TCP','Datos'].forEach((t,i)=>{txt(92+i*104,126,t,cs[i]);dash(92+i*104,202,92+i*104,246,cs[i])})
 }else if(id===23){
  cases('Emisión','Reenvío','Recepción')
  each(3,i=>{
   const x=86+i*214
   tex(x,39,[A,'R',B][i])
   each(i===1?2:4,k=>chip(x,283-60*k,['Enlace','IP','TCP','App'][k],i===j?[o,b,g,v][k]:d,124,44,true))
  })
  arrow(153,283,231,283,j===0?o:d);arrow(366,283,445,283,j>0?o:d)
  arrow(161,99,161,248,b);arrow(437,248,437,99,g);arrow(290,257,290,248,b);arrow(311,248,311,257,b)
 }else if(id===25||id===27){
  cases('Puerto 51001','Puerto 51002')
  each(2,i=>{
   let y=83+170*i,c=i===j?o:d
   icon(69,y,'pc',c);tex(69,y+52,'P_'+(i+1),c);tex(171,y-28,51001+i,c)
   line(106,y,235,y,c);line(235,y,298,169,c)
  })
  arrow(298,169,479,169,o);pulse(298,169,479,169,o);icon(521,169,'s',g);tex(521,224,id===25?'53':'443',g)
  tex(358,131,id===25?'\\mathrm{UDP}':'\\mathrm{TCP}',o)
  if(id===27)tex(339,302,A+':'+(51001+j)+'\\to '+B+':443',w,22,341)
 }else if(id===26||id===28){
  const events=[[0,'Q_1',b],[0,'Q_2',g],[1,'R_2',g],[1,'R_1',b]]
  cases('Consulta 1','Consulta 2','Respuesta 2','Respuesta 1')
  seq([A,'DNS'],events.map(([i,t,c],k)=>[i,t,(id===26?k===j:c===events[j][2])?c:f]),250,533)
  events.forEach(([i,t,c],k)=>{chip(119,74+k*65,(i?'\\leftarrow':'\\rightarrow')+'\\quad '+t+'\\quad '+(c===b?41:72),k===j?o:c,157,48)})
  txt(119,26,'ID',d)
 }else if(id===29||id===45){
  cases('LAN 1','Enlace','LAN 2')
  chain([A,'R_1','R_2',B],109,j)
  const L=[A,'R_1','R_2',B],x=140+160*j
  dot(x,109,o,17,o);dot(x,109,p,15);line(x+13,122,x+31,140,o,4)
  dash(x,150,x,207)
  if(id===29){chip(176,250,'MAC:\\ '+L[j]+'\\to '+L[j+1],o,224);chip(421,250,'IP:\\ '+A+'\\to '+B,b,197)}
  else {txt(129,215,'Destino');txt(299,215,'Router');txt(466,215,'Siguiente');blocks([B,L[j],L[j+1]],258,[g,b,o])}
 }else if(id===30){
  cases('Desfase de −8 ms','Sincronizados')
  lanes(roles);arrow(80,90,520,206);tex(300,110,'5\\,\\mathrm{ms}',b)
  chip(80,90,10,o,62);chip(520,206,on?7:15,o,62)
  tex(302,268,'\\Delta t='+(on?'-3':'5')+'\\,\\mathrm{ms}',on?r:g)
 }else if(id===31){
  cases('Lectura de 3 bytes','Lectura de 5 bytes')
  ;['UDP','TCP'].forEach((t,i)=>{
   const y=95+i*145
   title(64,y,t)
   blocks('abcdefgh'.split(''),y,[b,b,b,g,g,g,g,g],123,400)
   const k=i===0||on?3:5
   span(123,123+k*50,y-35,'1',o);span(128+k*50,523,y-35,'2',o)
   if(!i)line(272,y-25,272,y+25,w,4)
  })
 }else if(id===32||id===35){
  let a=id===32?['SYN','SYN+ACK','ACK']:['FIN','ACK','Datos','FIN','ACK']
  cases(...a.map((t,i)=>(i+1)+' · '+t))
  seq(roles,a.map((t,i)=>[+(i>0&&i!==a.length-1),'\\mathrm{'+t+'}',i===j?o:i<j?g:f]),87,512,43,265)
  const states=id===32?[['SYN SENT','SYN RCVD'],['ESTAB','SYN RCVD'],['ESTAB','ESTAB']]:[['FIN WAIT 1','CLOSE WAIT'],['FIN WAIT 2','CLOSE WAIT'],['FIN WAIT 2','CLOSE WAIT'],['TIME WAIT','LAST ACK'],['TIME WAIT','CLOSED']]
  states[j].forEach((t,i)=>txt(96+i*406,300,t,g,19,167))
 }else if(id===33||id===34){
  cases(...(id===33?['4 bytes','8 bytes','12 bytes']:['Falta el segundo','Hueco cerrado']))
  const k=id===33?4*j+4:on?4:12
  observe('ack',100+k)
  const packet=i=>[0,'S_'+(i+1)+'\\;['+(100+4*i)+','+(104+4*i)+')',i===1?o:b]
  const received=id===33?[0,1,2].slice(0,j+1):on?[0,2]:[0,2,1]
  seq(roles,received.map(packet).concat([[1,'\\mathrm{ACK}\\ '+(100+k),g]]),76,524,34,217)
  observe('buffered',4*received.length-k)
  blocks(Array(12).fill(''),267,Array.from({length:12},(_,i)=>i<k?g:id===34&&i>=8?b:f),48,504,39)
  each(4,i=>num(48+i*168,310,100+i*4));arrow(48+42*k,226,48+42*k,243,o)

 }else if(id>=36&&id<=38){
  const k=id===37?27:[26,27,28,25][j],width=2**(32-k),ip=id===37?[65,105,227,29][j]:217,lo=ip-ip%width,hi=lo+width-1
  cases(...(id===37?['.65','.105','.227','.29']:['/26','/27','/28','/25']))
  if(id===36)return {source:live.prefix.replace('drag(26','drag('+k),caption,count}
  const bits=(a,y)=>blocks(a.toString(2).padStart(8,0).split(''),y,Array.from({length:8},(_,i)=>i<k-24?b:g),118,432,45)
  tex(301,32,prefix+ip+'/'+k,w,24,280)
  bits(ip,105);tex(62,105,'IP')
  if(id===38){tex(301,143,'10.0.0.238',d,17);bits(238,182);tex(62,182,'IP_2');check(300,245,238<=hi);tex(300,303,prefix+lo+'/'+k,b,22,280)}
  else{
   line(60,234,540,234,g,3);dot(60,234,o);dot(540,234,o)
   span(76,524,202,'30\\ \\mathrm{hosts}',g)
   num(60,265,lo,o);num(540,265,hi,o);title(60,298,'Red');title(512,298,'Broadcast')
  }
 }else if(id===39||id===40){
  cases('00','01','10','11')
  const ids=id===39?['/24','/25','/26']:['IANA','RIR','ISP']
  each(2,i=>{line(300,70,168+264*i,121,i===Math.floor(j/2)?o:f);each(2,k=>line(168+264*i,162,102+i*264+132*k,218,j===2*i+k?o:f))})
  chip(300,49,ids[0],b,131,43,id===40)
  each(2,i=>chip(168+264*i,141,(id===39?'.'+128*i:'')+ids[1],i===Math.floor(j/2)?o:d,111,42,id===40))
  each(4,i=>chip(102+132*i,229,(id===39?'.'+64*i+ids[2]:ids[2]+(i+1)),i===j?o:d,106,42,id===40))
  blocks([0,64,128,192].map((x,i)=>id===39?x+'..'+(x+63):'P_'+i),295,[0,1,2,3].map(i=>i===j?o:f),36,528,38)
 }else if(id===41||id===42){
  cases(...(id===41?['Tres LAN','Crece la tercera LAN']:['Bloques hermanos','Bloques desalineados']))
  const chunks=id===41?[128,64,on?32:64]:[64,64,64,64]
  let x=44
  chunks.forEach((a,i)=>{
   const width=a*2,c=id===41?[b,g,v][i]:i>=j&&i<j+2?b:f
   rect(x,140,width-2,69,c,'tint(panel,'+c+',.16)',3)
   num(x+width/2,174,'/'+(32-Math.log2(a)),c);num(x,230,(x-44)/2)
   if(id===41){icon(x+width/2,67,'r',c,.86);line(x+width/2,89,x+width/2,139,c)}
   x+=width
  })
  if(x<556){rect(x,140,62,69,f,p);txt(x+31,174,'Libre',d,17)}
  span(44,id===42&&on?300:556,292,id===42&&on?'/25':'/24',o)
  if(id===42)span(44+128*j,300+128*j,98,'2\\times /26',b)
 }else if(id===43||id===44){
  cases(...(id===43?['11','10','01','00']:['Ruta específica','Solo ruta por defecto','Sin ruta']))
  if(id===43)return {source:live.route.replace('choice(3','choice('+(3-j)),caption,count}
  const ip=217
  blocks(ip.toString(2).padStart(8,'0').split(''),48,[o,o,d,d,d,d,d,d],210,340,36)
  tex(101,48,prefix+ip,w,21)
  const routes=['.192/26','0.0.0.0/0']
  const chosen=j
  observe('interface',chosen===routes.length?-1:chosen)
  routes.forEach((t,i)=>{
   const y=114+82*i,c=i===chosen?g:id===44&&i<j?f:d
   if(i)arrow(160,y-57,160,y-25,f)
   chip(160,y,t,c,168);arrow(254,y,418,y,c);icon(456,y,'r',c,.88);tex(522,y,'R_'+i,c)
   if(id===44&&i<j)line(94,y+13,223,y-13,r)
  })
  if(id===44&&j===2)check(300,279,false)
 }else if(id===46||id===50){
  if(id===46){
   cases('TTL 2','TTL 3','TTL 4','TTL 1')
   const ttl=[2,3,4,1][j]
   chain([A,'R_1','R_2','R_3',B],93,ttl-1)
   each(4,i=>{if(i<ttl)chip(120+i*120,170,'TTL\\ '+(ttl-i),o,98)})
   if(ttl<4){check(60+ttl*120,234,false);tex(60+ttl*120,290,'TTL=0',r)}
   else check(540,234,true)
  }else{
   cases('Bucle · TTL 4','Ruta corregida · TTL 4')
   const hops=on?[A,'R_1','R_2','R_1','R_2']:[A,'R_1','R_2',B]
   const xs=[60,220,380,540]
   ;[A,'R_1','R_2',B].forEach((a,i)=>{
    icon(xs[i],70,i===0?'pc':i===3?'s':'r',i===3&&on?f:w);tex(xs[i],24,a)
   })
   arrow(95,70,185,70,b);arrow(255,60,345,60,b)
   if(on)arrow(345,83,255,83,r)
   else arrow(415,70,505,70,g)
   chip(202,141,B+'\\mapsto R_2',b,148)
   chip(402,141,B+'\\mapsto '+(on?'R_1':B),on?r:g,148)
   hops.forEach((a,i)=>{
    const x=52+122*i
    tex(x,246,a,w)
    if(i){arrow(x-95,246,x-27,246,o);tex(x-61,213,5-i,o,20)}
   })
   txt(52,212,'TTL',d,17)
   check(on?540:418,300,!on)
   observe('delivered',+!on)
  }
 }else if(id===47||id===48){
  cases('TTL 1','TTL 2','TTL 3','TTL 4')
  chain([A,'R_1','R_2','R_3',B],82,j)
  each(4,i=>{
   const y=142+i*48,x=180+i*120,c=i>j?f:i===j?o:b
   num(59,y,i+1,c);arrow(90,y,x-9,y,c)
   if(id===48&&i===1)tex(x+25,y,'*',r,28)
   else {dot(x,y,c);arrow(x,y+13,90,y+13,i<=j?g:f)}
  })
 }else if(id===49){
  cases('Tres respuestas','Una pérdida')
  seq(roles,[[0,'q_1',b],[1,'12\\,ms',g],[0,'q_2',b,!on],...(on?[[1,'24\\,ms',g]]:[]),[0,'q_3',b],[1,'18\\,ms',g]],57,309)
  each(3,i=>{let y=87+77*i;num(366,y,i+1);if(i===1&&!on)check(402,y,false);else rect(393,y-11,[72,144,108][i],22,g,'#22453f',3)})
  txt(462,34,'RTT',d)
 }else if(id===51||id===52){
  cases('Raíz','Dominio superior','Autoridad','Host')
  const lab=['.','org','example','www']
  each(4,i=>{
   const x=97+i*113,y=55+i*76
   if(i)arrow(x-89,y-51,x-24,y-25,i<=j?o:f)
   chip(x,y,lab[i],i===j?o:i<j?b:d,122,44,true)
   if(id===52&&i<3){dash(x+62,y,x+178,y);icon(x+202,y,'s',i===j?g:d,.72);tex(x+250,y,'NS_'+i,g,18)}
  })
  if(id===51){chip(92,185,'com',f,89,38,true);line(95,79,92,165);tex(162,299,'www.example.org',b,22,240)}
 }else if(id===53||id===54){
  cases(...(id===53?['Raíz','Delegación','Autoridad','Respuesta']:['Caché fría','TTL 30 s','TTL 1 s','Caducada']))
  const warm=id===54&&(j===1||j===2)
  icon(52,164,'pc');icon(234,164,'s',g);title(234,217,'Resolver')
  arrow(88,152,200,152,b);tex(142,129,'A\\,?',b);arrow(200,179,88,179,id===54||j===3?g:f);if(id===54||j===3)tex(141,205,'192.0.2.8',g,18)
  ;['Ra\\acute{i}z','org','example.org'].forEach((a,i)=>{
   let y=57+i*111,c=warm||id===53&&i>j?f:id===53&&i===j?o:b
   arrow(265,147+10*i,468,y-8,c);arrow(468,y+8,265,163+11*i,c===f?f:g)
   icon(500,y,'s',c,.88);txt(489,y+39,a,c,18);dot(360,108+i*61,c,14);num(360,108+i*61,i+1,p)
  })
  chip(200,281,id===54?on?'\\varnothing':'TTL=' +[0,30,1,0][j]:'www.example.org',warm?g:o,213)
 }else if(id===55){
  cases('IPv4','IPv6')
  ;['www.example.org','edge.example.org',on?'192.0.2.8':'2001:db8::8'].forEach((a,i)=>{
   chip(281,57+112*i,a,[b,o,g][i],294,50,true)
   if(i){arrow(281,112*i-25,281,112*i+26);txt(347,112*i,i===1?'CNAME':on?'A':'AAAA',d,19)}
  })
 }else if(id===56){
  cases('Esquema','Autoridad','Ruta','Consulta','Fragmento')
  let x=26
  ;['https://','site.test','/doc','?id=3','\\#a'].forEach((a,i)=>{
   const W=[120,143,95,108,80][i]
   chip(x+W/2,88,a,i===j?o:d,W-3,46,true);x+=W
  })
  icon(89,248,'pc');icon(508,248,'s');arrow(127,248,467,248,b)
  txt(300,217,'GET\\;/doc?id=3',b,23,254);tex(90,194,'\\#a',j===4?o:g)
 }else if(id===57||id===58){
  cases(...(id===57?['Multiplexación','Conexiones paralelas']:['Conexión reutilizada','Una por recurso']))
  const names=['HTML','CSS','JS','PNG']
  names.forEach((a,i)=>{
   let x=128+(id===57?(i?145:0):i*(on?66:98)+(i&&on?32:0)),y=69+i*60
   txt(65,y,a,d)
   if(!i||!on){rect(x,y-14,32,28,o,'#432f1c',3);x+=32}
   const l=id===57?[109,99,162,220][i]:66
   rect(x,y-14,l,28,b,'#224360',3)
   if(id===57&&i)dash(269,85,269,y)
  })
  arrow(124,297,565,297,d);tex(571,315,'t');txt(187,24,'TCP',o);txt(345,24,'HTTP',b)
 }else if(id===59||id===60){
  cases(...(id===59?['Sin cambios','Recurso modificado']:['Primera visita','Con sesión']))
  const rows=id===59?[[0,'If\\text{-}None\\text{-}Match:\\;v_1',b],[1,on?'304':'200',g]]:[[0,on?'GET':'Cookie:\\;sid',b],[1,on?'Set\\text{-}Cookie:\\;sid':'200',o]]
  seq(['Web','HTTP'],rows,82,518,45,213)
  if(id===59){icon(111,274,'doc',on?g:d,1.3);tex(178,274,'v_1',on?g:d);if(!on){arrow(509,244,215,244,b);tex(356,279,'v_2',b)}}
  else {chip(100,270,'sid',o);line(156,270,352,270,o);chip(444,270,'sid\\to '+A,g,176)}

 }else if(id>=61&&id<=64){
  const first=[[0,'D_0',b],[1,'ACK_0',o]],repeat=[[0,'D_0',b],[1,'ACK_0',o]]
  const messages=id===62?[[0,'D_0',r,true],...first]:id===63?[first[0],[1,'ACK_0',r,true],...repeat]:id===64?[...first,[0,'D_1',b],[1,'ACK_0',r],[1,'ACK_1',o]]:[...first,[0,'D_1',b],[1,'ACK_1',o]]
  cases('Traza completa',...messages.slice(0,-1).map(([a,t,c,l],i)=>(i+1)+' · '+(l?'Pérdida':t.replace('_',' '))))
  const through=j||messages.length
  let sender=0,receiver=0,delivered=0
  ;[0,1].forEach(i=>line(118+i*364,75,118+i*364,319))
  messages.forEach(([a,t,c,lost],i)=>{
   const y=95+i*196/(messages.length-1),active=i<through,color=active?c:f,bit=+t.at(-1)
   arrow(a?482:118,y,lost?301:a?118:482,y+22,color)
   tex(lost?(a?397:207):298,lost?y-7:y-5,t,color,20)
   if(lost)tex(a?284:318,y+22,'\\times',color)
   if(active&&!lost){
    if(!a&&receiver===bit){delivered++;receiver=1-bit;arrow(482,y+22,523,y+22,g);tex(555,y+22,t,g,19)}
    else if(a&&sender===bit)sender=1-bit
    else{const x=a?81:518;line(x,y+13,x,y+31,r,3);line(x,y+22,a?118:482,y+22,r)}
   }
   if((id===62||id===63)&&i===0){const Y=y+196/(messages.length-1)*(id===62?1:2);path([[99,y],[70,y],[70,Y],[99,Y]],o);tex(47,(y+Y)/2,'T',o)}
  })
  observe('delivered',delivered);observe('sender',sender);observe('receiver',receiver)
  ;[sender,receiver].forEach((a,i)=>{
   let x=118+364*i;arrow(x-16,31,x+16,31,d);arrow(x+16,47,x-16,47,d)
   each(2,k=>{dot(x-40+80*k,39,k===a?'#293940':p,22,k===a?b:d);tex(x-40+80*k,39,(i?'R_':'E_')+k,k===a?b:d,20)})
  })
 }else if(id===65){
  cases('ACK perdido','Sin pérdidas')
  const rows=on?[[1,2,3,4],[0,0,1,0],[1,'-',2,3]]:[[1,2,3],[0,1,0],[1,2,3]]
  rows.forEach((a,i)=>{title(90,86+80*i,['Intento','Bit','Entrega'][i]);blocks(a,86+80*i,a.map((_,k)=>on&&k===1?o:[b,v,g][i]),178,366)})
  if(on)span(178,360,46,'D_0',o)
 }else if(id===66||id===90||id===93){
  cases(...(id===93?['Clave local','Clave del servicio']:['Origen','Enlace','Destino']))
  const visible=id===93?!on:j!==1
  const labels=id===93?['PC','TLS','Cloud']:id===90?['Web','TLS','HTTPS']:[A,'Canal',B]
  chain(labels,98)
  icon(300,98,'lock',o,.9)
  if(id===93)icon(on?60:540,168,'key',o)
  else dot(60+240*j,143,o)
  if(visible){icon(299,235,'doc',g,1.52);tex(372,239,id===90?'GET':M,g)}
  else{icon(299,235,'mail',w);icon(299,240,'lock',o);tex(149,237,'IP_s',b);tex(447,237,'IP_d',b)}
 }else if(id===68||id===117||id===118){
  cases(...(id===118?['Dependencia común','Fuentes separadas']:id===117?['Primario','Detección','Réplica']:['Ambas rutas','Corte superior']))
  const fail=id===118||j>0,backup=id===117?j===2:id===118?!on:true
  each(2,i=>{
   const y=60+180*i,c=(i?backup:!fail)?g:i&&id===117?f:r
   line(99,144,270,y,c);line(330,y,501,144,c);icon(300,y,'s',c);if(c===r)check(358,y,false)
  })
  icon(70,144,'pc');icon(530,144,'r')
  if(id===118){
   dash(300,88,300,on?214:121,o);chip(300,146,on?'P':'P_1',o,80);if(j){dash(300,264,300,278,g);chip(300,299,'P_2',g,80)}
  }else if(id===117){line(90,304,520,304);span(177,415,304,'8\\,\\mathrm{s}',o);dot([119,286,471][j],304,w,6);num(177,325,'2');num(415,325,'10');observe('outage',8)}
  else title(294,300,backup?'Disponible':'Corte',g)
 }else if(id===69||id===74||id===75||id===105){
  const name=id===69?['Lectura','Escritura']:id===74?['Dos secretos','Secreto y posesión']:id===75?['Ruta normal','Recuperación']:['Permisos mínimos','Permisos excesivos']
  cases(...name)
  if(id===69||id===105){
   icon(66,167,'pc',b);arrow(102,167,202,167);chip(274,167,id===69?'Identidad':'Proceso',g,139,52,true)
   if(id===69)check(274,110,true)
   ;(id===69?['Leer','Escribir']:['Entrada','Salida','Sistema']).forEach((t,i)=>{
    const y=72+92*i,ok=id===69?!i:i!==2||!on,c=id===69&&i!==j?f:ok?g:r
    arrow(347,164,436,y,c);icon(464,y,'doc',c,.88);txt(537,y,t,c,18,87)
    if(i===j&&id===69||id===105&&i===2)check(401,291,ok)
   })
  }else{
   ;(id===74?['PIN',on?'Clave':'Token']:['Acceso','Rescate']).forEach((t,i)=>{
    let y=87+162*i,c=id===75&&j!==i?f:i&&id===74&&!on?g:b
    icon(72,y,i&&id===74&&!on?'key':'pc',c);arrow(109,y,183,y,c);chip(256,y,t,c,132,48,true);arrow(327,y,460,168,c)
   })
   icon(500,168,'s');if(id===74)tex(473,232,'n='+ (on?1:2),on?o:g)
   else {dash(255,113,255,223,o);chip(251,168,'Correo',o,104,40,true)}
  }
 }else if(id===70){
  cases('Expuesto','Con control')
  ;['Amenaza','Entrada','Activo'].forEach((t,i)=>{chip(100+200*i,162,t,[r,o,g][i],138,58,true);if(i<2)arrow(174+i*200,162,224+i*200,162,i&&!on?f:r)})
  if(!on){line(396,100,396,220,g,5);icon(396,92,'lock',g);title(396,256,'Control',g)}
 }else if(id===71||id===72){
  cases(...(id===71?['Coincidencia','No coincide']:['Sales distintas','Misma sal']))
  each(2,i=>{
   const y=87+162*i,c=i?g:b
   if(id===71)title(82,y-43,i?'Acceso':'Alta')
   else tex(82,y-43,i?B:A,c)
   chip(82,y,id===71&&i&&!on?"p'":'p',c,70)
   arrow(124,y,208,y,c);chip(285,y,'KDF',w,130,54,true)
   tex(285,y-59,id===72&&on?'s_'+i:'s',o);arrow(285,y-45,285,y-30,o)
   arrow(361,y,447,y,c);chip(498,y,(id===72?on:!on)?'v_'+i:'v',c,78)
  })
  if(id===71)check(496,168,on)
  else tex(496,168,on?'\\ne':'=',o)
 }else if(id===73){
  cases('Reutilizada','Independientes')
  each(3,i=>{
   const y=65+i*100,c=[b,g,v][i]
   chip(116,y,'u_'+(i+1),c);arrow(179,y,424,on?164:y,c)
   if(!on||i===1){icon(465,y,'key',on?o:c);tex(531,y,on?'p':'p_'+(i+1),on?o:c)}
  })
 }else if(id===79){
  cases('Solo firma','Solo cifrado')
  icon(94,149,on?'doc':'mail',w,on?1.85:1)
  if(on)push('badge(point(120,186),1,gold,panel,"'+sig(A)+'",18)')
  else icon(94,154,'lock',b)
  title(313,61,'Leer');title(467,61,'Verificar')
  ;[B,C].forEach((a,i)=>{const y=129+92*i;tex(210,y,a,i?v:b);check(312,y,on||!i);if(on)check(467,y,true);else tex(467,y,'-',d)})
 }else if(id===80){
  cases('Dos destinatarios','Un destinatario')
  if(on)return {...credentials[7],count,caption}
  icon(93,169,'mail',w);icon(93,175,'lock',g)
  icon(240,169,'key',g,.85);tex(240,208,n.session,g)
  arrow(201,169,165,169,g);arrow(272,169,308,169,g)
  icon(337,169,'lock',b,1.14);tex(337,220,n.pub.replaceAll('@',()=>B),b)
  arrow(372,169,453,169);tex(503,169,B,b)
 }else if(id>=81&&id<=85){
  if(id===81||id===83||id===84){
   const rows=id===83?[[0,'n_A',b],[1,'n_B,\\;\\sigma_B(n_A,n_B)',g],[0,'\\sigma_A(n_A,n_B)',b]]:[[0,'n_A',b],[1,'\\sigma_B(n_A)',g]]
   cases(...rows.map((_,i)=>'Mensaje '+(i+1)))
   seq(roles,rows.map(([a,t,c],i)=>[a,t.replaceAll('n_A','n_{'+A+'}').replaceAll('n_B','n_{'+B+'}').replaceAll('\\sigma_A',sig(A)).replaceAll('\\sigma_B',sig(B)),i<=j?c:f]),104,496,50,238)
   if(id===84){
    const nonce='n_{'+A+'}',reply=sig(B)+'('+nonce+')'
    tex(131,279,'\\{'+nonce+(j?','+reply:'')+'\\}',b,20,225)
    tex(474,279,'\\{'+nonce+','+reply+'\\}',g,20,225)
   }
   else {if(j>=1)check(104,276,true);if(j>=2)check(496,276,true)}
  }else if(id===82){
   cases('Sesión 1','Sesión 2')
   seq(roles,[[0,'n_1',on?b:f],[0,'n_2',j?g:f],[1,'R(n_2)',j?g:f],[1,'R(n_1)',on?b:f]])
  }else{
   cases('Par completo','Aceptación aislada')
   lanes(roles)
   ;[0,1].forEach(i=>{let y=82+i*118
    if(!i||on){chip(87,y,'start_'+i,b);arrow(150,y,446,y+46,b)}
    chip(516,y+46,'accept_'+i,i&&!on?r:g,136)
   })
  }
 }else if(id===86||id===87){
  cases(...(id===86?['Identidad del servidor','Identidad del usuario']:['Huella conocida','Huella distinta']))
  icon(78,75,'pc',o);icon(521,75,'s',b)
  if(id===86){
   arrow(479,76,121,76,on?b:f);tex(302,51,n.pub.replaceAll('@',B),b)
   arrow(116,188,482,188,on?f:o);tex(298,159,sig(A),o)
   title(142,252,'known hosts',b);txt(437,252,'authorized keys',o,19,197);check(on?142:437,293,true)
  }else{
   ;[0,1].forEach(i=>{title(94,157+i*69,i?'Recibida':'Guardada');blocks(['1F','4C','09',i&&!on?'BC':'A2','85'],157+i*69,[b,b,b,i&&!on?r:b,b],190,330,40)})
   check(354,288,on)
  }
 }else if(id===88){
  cases('Cadena completa','Firma de la intermedia','Firma del servidor')
  const base=credentials[10].source
  if(on)return {source:base,caption,count}
  const x=j===1?93:297,X=j===1?336:539,c=j===1?o:b
  rect(x-52,132,104,75,c,'none',9)
  dot(X,220,'none',31,c)
  path([[X,251],[X,291],[x,291],[x,210]],c)
  return {source:base+'\n'+s.join('\n')+'\npath(none,'+c+',2,1,M('+(x-5)+',219),L('+x+',210),l(5,9))',caption,count}
 }else if(id===89){
  cases('Nombre y fecha válidos','Otro dominio','Caducado','Sin raíz de confianza')
  icon(93,143,'doc',w,2.1);push('badge(point(123,185),1,gold,panel,"'+sig(A)+'",18)')
  ;['example.org',j===1?'example.net':'example.org'].forEach((t,i)=>txt(340,61+i*58,t,i===1&&j===1?r:w,25))
  title(93,267,'Cadena');check(93,304,j!==3);observe('trusted',+(j!==3));observe('nameMatch',+(j!==1))
  check(500,89,j!==1);line(212,230,533,230);span(243,412,230,'t_0\\ldots t_1',g)
  push('date=drag('+(j===2?510:335)+',212,533)','handle(date,x)','circle(date,230,7,gold)','end()','valid=(date>=243)*(date<=412)','checkMark(point(378,286),1,tint(red,mint,valid),valid)','observe(inTime,valid)')
 }else if(id===91||id===92){
  cases(...(id===91?['En tránsito','En destino']:['Un destinatario','Dos destinatarios']))
  if(id===91){
   chain([A,'SMTP_1','SMTP_2',B],80)
   icon(220+160*j,207,'mail',w,.92);push('badge(point('+(259+160*j)+',232),.93,gold,panel,"'+sig(A)+'",18)')
   if(j){arrow(445,207,493,207);check(523,207,true)}
  }else{
   icon(110,166,'mail');icon(110,172,'lock',g)
   ;[B,C].forEach((a,i)=>{const y=85+162*i,c=i>j?f:i?v:b
    arrow(180,167,298,y,c);icon(330,y,'lock',c);tex(330,y+49,n.pub.replaceAll('@',a),c);arrow(367,y,462,y,c);tex(496,y,a,c)})
  }
 }else if(id===94||id===95){
  cases(...(id===94?['Herencia','Excepción']:['Con acceso','Revocado']))
  if(id===94){
   chip(300,61,'rw',g)
   each(3,i=>{let x=108+i*192,c=!on&&i===1?o:g;arrow(300,87,x,192,c);icon(x,225,'doc',c,.95);tex(x,282,c===o?'r':'rw',c)})
  }else{
   icon(84,101,'s',b);arrow(129,101,464,101,on?g:f);icon(506,101,'pc');check(304,72,on)
   line(506,134,506,210);icon(506,244,'doc',w);icon(84,244,'doc',w);title(167,245,'Original');title(406,245,'Copia')
  }
 }else if(id>=96&&id<=100){
  if(id===96||id===98){
   if(id===98){
    cases('Elector','Censo','Urna')
    const rows=[[A,'v'],[A,'?'],['?','v']]
    ;['Elector','Censo','Urna'].forEach((a,i)=>{
     const x=126+i*174,active=i===j
     txt(x,55,a,active?o:d)
     ;['Identidad','Voto'].forEach((t,k)=>{
      const val=rows[i][k],y=132+107*k
      chip(x,y,val,active?(val==='?'?f:k?g:b):f,113,68)
      if(!i)txt(38,y,t,d,15,62)
     })
    })
    return result()
   }
   cases('Elector','Censo','Urna')
   icon(90,164,'pc',j===0?o:d)
   ;['Censo','Urna'].forEach((a,i)=>{
    const y=79+176*i,c=j===0||j===i+1?i?g:b:f
    arrow(126,161,450,y,c);chip(513,y,a,c,96,50,true)
    tex(280,y,i?'v':A,c)
   })
   dash(463,147,560,147,f);dash(463,183,560,183,f)
  }else if(id===97){
   cases('Primera vez','Segundo intento')
   blocks([A,B,C],85,[o,b,v]);[0,1,2].forEach(i=>{if(i===0&&!on||i===1)check(138+i*162,144,true);else dot(138+i*162,144,p,13,f)})
   tex(101,257,A,o);arrow(130,257,290,257,o);check(323,257,on);if(on){arrow(353,257,440,257,g);chip(504,257,'Urna',g,98,45,true)}
  }else if(id===99){
   cases('Incluido','Ausente')
   chip(109,172,on?'a_3':'a_6',o);arrow(169,172,251,172,o)
   each(5,i=>chip(321,60+55*i,'a_'+(i+1),on&&i===2?o:d,111,40))
   check(473,171,on)
  }else{
   cases('Sin descartes','Dos descartes')
   each(12,i=>icon(64+i%6*94,66+Math.floor(i/6)*92,'doc',!on&&i>=10?r:g,.94))
   tex(300,250,on?'12=12+0':'12=10+2',w);title(183,301,'Admitidas',g);title(423,301,'Descartes',r)
  }

 }else if(id===101||id===102||id===104){
  cases(...(id===101?['Dominio coincidente','Dominio diferente']:id===102?['Entrada','Salida como texto']:['Un argumento','Dos argumentos']))
  if(id===101){
   chip(300,70,'campus.example',b,269,52,true)
   arrow(300,106,300,163,b);chip(300,208,on?'campus.example':'campus.example.test',on?g:o,363,57,true)
   check(300,287,on)
  }else if(id===102){
   chip(105,166,'a<b',o);arrow(163,166,208,166)
   chip(302,166,'HTML',b,164,92,true)
   tex(302,85,'a\\;\\&lt;\\;b',b,22)
   if(!on){arrow(397,166,444,166,g);icon(491,166,'pc',g,1.56);tex(491,226,'a<b',g)}
  }else{
   txt(290,71,'Informe final.pdf',w,25,300)
   arrow(290,103,290,161,b)
   if(on)chip(290,202,'Informe final.pdf',g,280,52,true)
   else {chip(191,202,'Informe',b,175,52,true);chip(388,202,'final.pdf',o,175,52,true)}
   tex(290,283,'argc='+ (on?2:3),d)
  }
 }else if(id===103){
  cases('7 bytes','8 bytes','9 bytes')
  blocks(Array.from({length:7+j},(_,i)=>'b_'+i),86,Array(7+j).fill(j===2?r:b),48,56*(7+j))
  span(48,496,183,'C=8',g);blocks(Array.from({length:8},(_,i)=>j===2||i>=7+j?'':'b_'+i),225,Array(8).fill(d),48,448)
  check(525,221,j!==2)
 }else if(id===106||id===107||id===109){
  cases(...(id===109?['VLAN 10','VLAN 20']:['Difusión','Respuesta']))
  ;[[85,80],[515,80],[85,255],[515,255]].forEach(([x,y],i)=>{
   const select=id===109?i%2===j:on||i<2,c=select?(id===109?j?g:b:on?b:g):f
   const from=i===j
   const X=x<300?x+36:x-36,Y=x<300?225:375
   if(select)from?arrow(X,y,Y,166,c):arrow(Y,166,X,y,c)
   else line(X,y,Y,166,f)
   icon(x,y,'pc',c);tex(x,y-42,[A,B,C,'D'][i],c)
   if(id===109)num(x,y+47,i%2?20:10,c)
  })
  chip(300,166,'Switch',w,133,55,true)
  if(id===106)each(4,i=>num(i%2?386:214,i<2?127:202,i+1,i<=j?o:d))
  if(id===106){chip(300,242,A+'\\mapsto 1',o,136);if(!on)chip(300,293,B+'\\mapsto 2',o,136)}
  if(id===107)tex(302,270,on?'IP_{'+B+'}\\;?':'IP_{'+B+'}\\to MAC_{'+B+'}',o,24,226)
 }else if(id===108){
  cases('Descubrimiento','Oferta','Solicitud','Confirmación')
  seq(['Host','DHCP'],['DISCOVER','OFFER','REQUEST','ACK'].map((a,i)=>[i%2,'\\mathrm{'+a+'}',i===j?o:i<j?g:f]),73,507,45,245)
  chip(300,290,j===0?'0.0.0.0':'192.0.2.7',j===3?g:o,193)
 }else if(id===110){
  cases('Turno de A','Turno de B')
  icon(300,91,'r',w);title(300,34,'AP')
  ;[A,B].forEach((a,i)=>{const x=76+i*448,c=i===j?g:d;icon(x,91,'pc',c);tex(x,42,a,c)
   arrow(x+(i?-36:36),91,i?333:267,91,c)
   blocks([0,1,2,3,4,5].map(k=>k%2===i?'TX':''),200+i*51,[0,1,2,3,4,5].map(k=>k%2===i?i?b:g:f),103,412,39)
   tex(62,200+i*51,a,c)
  })
  arrow(103,297,523,297,d);tex(546,296,'t')
 }else if(id===111||id===112){
  cases(...(id===111?['Flujo A','Flujo B']:['Retorno asociado','Entrada independiente']))
  if(id===111){
   ;[A,B].forEach((a,i)=>{const c=i===j?o:d,y=90+154*i
    icon(61,y,'pc',c);tex(133,y+(i?35:-35),a+':5000',c);arrow(96,y,239,165,c)
    tex(431,y+(i?20:-20),'P:'+(4101+i),c);arrow(372,168,505,y,c);icon(540,y,'s',c,.86)})
   chip(305,167,'NAT',g,108,52,true)
   tex(305,299,'P:'+(4101+j)+'\\to '+roles[j]+':5000',o,23,350)
  }else{
   rect(269,56,62,220,d,p,3);icon(300,163,'lock',w)
   icon(66,151,'pc');icon(530,151,'s')
   arrow(100,109,490,109,b);tex(209,77,'p\\to q',b)
   arrow(490,218,on?100:339,218,on?g:r)
   tex(410,256,on?'q\\to p':'q\\to p\\prime',on?g:r);check(300,220,on)
  }
 }else if(id===113||id===115){
  cases(...(id===113?['Internet','Frontal','Base de datos']:['TLS en proxy','Dos enlaces TLS']))
  ;(id===113?['Internet','DMZ','Datos']:['Cliente','Proxy','Servicio']).forEach((a,i)=>{
   let x=100+200*i
   rect(x-75,44,150,246,id===113&&i===j?o:f,p,13)
   txt(x,84,a,d);icon(x,169,i?'s':'pc',i===j?o:w)
   if(i){const c=id===113?(i===j+1?g:f):i===1||j?g:d
    arrow(x-167,169,x-32,169,c);if(id===115&&c===g)icon(x-100,132,'lock',c,.8)}
  })
  if(id===113){dash(100,244,495,244,r);check(300,244,false)}
 }else if(id===114){
  cases('Encapsulado','Vista interior')
  chain([A,'G_1','G_2',B],98)
  rect(175,144,250,42,g,'#163735',20);title(300,165,'VPN',g);pulse(249,98,347,98,g)
  chip(144,253,'G_1\\to G_2',g,174,70)
  rect(236,218,292,70,b,p)
  if(on)icon(380,250,'lock',b)
  else{tex(319,253,A+'\\to '+B,b);chip(449,253,M,o,90)}
 }else if(id===116){
  cases('Turnos','Menos conexiones')
  icon(80,164,'r');txt(80,225,'LB',d)
  const loads=[3,1,2],chosen=on?0:loads.indexOf(Math.min(...loads))
  observe('selected',chosen+1)
  loads.forEach((a,i)=>{
   const y=65+i*103,c=i===chosen?o:d
   arrow(116,164,257,y,c);icon(294,y,'s',c)
   each(a,k=>rect(357+45*k,y-16,38,32,b,'#224563'))
   if(i===chosen)rect(357+45*a,y-16,38,32,o,'#634228')
  })
 }else if(id===119){
  cases('Rama superior lenta','Rama inferior lenta')
  const a=on?[35,14]:[12,36]
  chip(79,152,8,b,74)
  a.forEach((h,i)=>{
   const c=i===j?o:d,y=69+i*164
   arrow(124,152,236,y,c);chip(300,y,h,c,108);arrow(364,y,474,152,c)
  })
  chip(516,152,5,b,74)
  observe('latency',13+Math.max(...a))
  tex(299,303,'T='+(13+Math.max(...a))+'\\,\\mathrm{ms}',o)
 }else if(id===120){
  cases('Copia reciente','Copia antigua','Servicio tardío')
  const x=j===1?93:204,end=j===2?549:501
  arrow(37,161,558,161);tex(569,138,'t')
  ;[x,301,end].forEach((u,i)=>{dot(u,161,[b,r,g][i],7);txt(u,200,['Copia','Fallo','Servicio'][i],w,20,91)})
  span(x,301,111,'\\Delta t_{datos}',b);span(301,end,111,'\\Delta t',g)
  span(175,301,278,'RPO',o);span(301,521,278,'RTO',o);check(139,277,x>=175);check(552,277,end<=521)
  observe('rpoMet',+(x>=175));observe('rtoMet',+(end<=521))
 }else throw Error('Unknown topic '+id)
 return result()
}
// Author selectable areas in drawing coordinates so zoom, touch and offline
// exports use the same targets. The HTML host has no hit-testing rules.
function targets(id){
 const cols=(x,y,w,h,order)=>order.map((key,i)=>[key,x+i*w,y,w,h])
 const rows=(y,h)=>[0,1,2,3].map(i=>[i,14,y+i*h,572,h])
 if([1,2,29,45].includes(id))return cols(60,12,160,132,[0,1,2])
 if(id===14)return cols(51,25,103,298,[0,1,2,3,4])
 if(id===22)return cols(40,109,104,197,[1,2,0,3,4])
 if(id===26||id===28)return rows(42,65)
 if(id===39||id===40)return cols(36,205,132,110,[0,1,2,3])
 if(id===47||id===48)return rows(119,48)
 if(id===56)return [146,289,384,492,572].map((x,i,a)=>[i,a[i-1]||24,25,x-(a[i-1]||24),100])
 if(id===88)return [[1,16,30,186,280],[0,202,30,208,171],[2,202,201,208,109],[2,410,30,170,171],[1,410,201,170,109]]
 return []
}
const combineCases=typeof module!=='undefined'?require('./scenarios.cjs'):scenarioSource
function atlas(id,step,n,measure,credentials){
 const row=preset(id,step,n,measure,credentials)
 if(row.count<2||/\b(?:drag|choice)\(/.test(row.source))return row
 if(id===19){
  // Finite simulation samples are fixed inputs. Compute both the empirical
  // and theoretical distributions from the selected sample in the SVG.
  const data=[0,1].map(i=>preset(id,i,n,measure,credentials,true))
  const path=({pts})=>pts.map(([x,y],i)=>(i?'L':'M')+'('+Number(x.toFixed(7))+','+y+')').join(',')
  return {...row,source:`scene(600,340,2)
load(links)
shareGlyphs()
rect(0,0,600,340,#101214)
sky=#83caff
gold=#ffc079
sub=#a5b7c3
ink=#e2e8eb
scenario=choice(${step},0,1)
rho=item(list(.45,.8),scenario)
low=list(${data[0].hist})
high=list(${data[1].hist})
empirical(i)=select(scenario,item(high,i),item(low,i))
expected(i)=select(i==7,rho^7,(1-rho)*rho^i)
observe(mass,select(scenario,sum(high),sum(low)))
observe(idle,empirical(0))
onClick(scenario,1-scenario,"Change offered load")
 group(0,0,0,1,1-scenario)
  path(none,sky,1.8,1,${path(data[0])})
 end()
 group(0,0,0,1,scenario)
  path(none,sky,1.8,1,${path(data[1])})
 end()
 link(point(52,140),point(569,140),sub)
 tex("Q",27,61,24,ink)
 tex("t",566,161,24,ink)
 each(i,8)
  x=76+i*61
  h=170*empirical(i)
  roundRect(x,287-h,26,h,1,#22486a,sky,1.6)
  circle(x+13,287-170*expected(i),4,gold)
  texCase(i,point(x+13,307),20,sub,"0","1","2","3","4","5","6","7+")
 end()
 texCase(scenario,point(419,185),20,gold,"\\rho=0.45\\quad\\mu=1","\\rho=0.8\\quad\\mu=1")
 tex("p_n",43,238,19,sub)
end()`}
 }
 if(id===7){
  const source=row.source.replace(/^emitTime=.+$/m,'shareGlyphs()\nscenario=choice('+step+',0,2)\nemitTime=96/2^scenario')
   .replace('duration(52,emitTime)','onClick(scenario,(scenario+1)%3,"Change transmission rate")\nduration(52,emitTime)')
   .replace('observe(propagation','rect(12,82,560,248,ink,none,0,0)\nend()\nobserve(propagation')
  return {...row,source}
 }
 const variants=Array.from({length:row.count},(_,i)=>i===step?row:preset(id,i,n,measure,credentials))
 if(id===80)variants[0]={...variants[0],source:variants[0].source.replace('scene(600,340,1)','scene(600,340,2)').replace('gold=#ffc079','wire=#495e6d\ngold=#ffc079')}
 return {...row,source:combineCases(variants,step,targets(id))}
}
atlas.preset=preset
if(typeof module!=='undefined')module.exports=atlas
