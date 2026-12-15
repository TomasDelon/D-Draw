'use strict'
module.exports=[
function binarySearch({ink,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const key=t<.5?3:9
  let lo=1,hi=9,s=txt(key,200,45,gold)
  for(let j=0;j<=Math.min(3,Math.floor(t*8)%4+(t===1?3:0));j++){
   const m=(lo+hi)>>1,y=92+j*54
   s+=run(9,i=>cell(i+1,48+38*i,y,i+1===m?(m===key?green:gold):lo<=i+1&&i+1<=hi?ink:dim))
   if(m===key)break
   if(key<m)hi=m-1;else lo=m+1
  }
  return s
},

function twoPointers({arrow,ink,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a=[1,2,3,5,6,8,9],target=t<.5?7:13
  let i=0,j=6
  for(let n=0;n<Math.floor((t<.5?t:t-.5)*10)&&i<j;n++){
   const d=a[i]+a[j]-target
   if(!d)break
   if(d<0)i++;else j--
  }
  const x=k=>56+48*k
  return txt(target,200,64,gold)+run(7,k=>cell(a[k],x(k),157,k===i||k===j?green:k>i&&k<j?ink:dim,43,43))
   +arrow(x(i),224,x(i),185,green)+arrow(x(j),224,x(j),185,green)+txt(a[i]+a[j],(x(i)+x(j))/2,250,green)
},

function slidingWindow({arrow,ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a=[3,1,4,1,5,9,2,6,5],k=1+Math.round(5*t),x=i=>48+38*i
  return run(9,i=>cell(a[i],x(i),157,i===k-1?gold:i===k+2?green:i>=k&&i<k+2?ink:dim))
   +box(x(k+1),157,115,53,blue)+arrow(x(k-1),128,x(k-1),88,gold)+arrow(x(k+2),88,x(k+2),123,green)
   +txt(a[k]+a[k+1]+a[k+2],x(k+1),213,blue)
},

function insertion({line,ink,blue,gold,dim,label,clamp},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a=[1,2,5,6,8,3,7],x=i=>56+48*i,f=clamp(5*t,0,1)-clamp(5*t-4,0,1)
  return run(7,i=>{
   const k=i===5?5-3*clamp((5*t-1)/3,0,1):i+(i>=2&&i<5?clamp(5*t-5+i,0,1):0)
   return cell(a[i],x(k),180-(i===5?f*78:0),i===5?gold:i===6?dim:ink,42,42)
  })+line(34,217,268+48*clamp(5*t-4,0,1),217,blue,2)
},

function partition({arrow,ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const p=t<.5?4:6,a=[3,7,4,1,6,8,4,2]
  let l=0,m=0,h=7
  for(let i=0;i<Math.floor((t<.5?t:t-.5)*18)&&m<=h;i++){
   if(a[m]<p){[a[l],a[m]]=[a[m],a[l]];l++;m++}
   else if(a[m]>p){[a[m],a[h]]=[a[h],a[m]];h--}
   else m++
  }
  return txt(p,200,83,green)+run(8,i=>cell(a[i],53+42*i,157,i<l?blue:i<m?green:i>h?gold:dim,39,39))
   +(m<=h?arrow(53+42*m,226,53+42*m,183):'')
},

function heap({line,arrow,ink,gold,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const k=Math.round(t*3),a=[[9,8,6,5,4,3,1],[1,8,6,5,4,3],[8,1,6,5,4,3],[8,5,6,1,4,3]][k]
  const P=[[200,53],[119,116],[281,116],[78,179],[160,179],[240,179],[322,179]]
  return run(a.length-1,i=>link(P[i>>1],P[i+1]))+run(a.length,i=>{
   const c=a[i]===1?gold:ink
   return node(a[i],...P[i],c)+cell(a[i],74+42*i,248,c)
  })+(k?cell(9,326,248,dim):'')
},

function circularQueue({arrow,ink,blue,green,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const n=Math.round(8*t),r=3+Math.floor(n/2),w=6+Math.ceil(n/2)
  const xy=(i,d)=>polar(200,158,d,i*Math.PI/4-Math.PI/2)
  return run(8,i=>cell(i,...xy(i,90),((i-r+8)%8)<w-r?ink:dim))
   +arrow(...xy(r,39),...xy(r,62),blue)+txt('r',...xy(r,25),blue)
   +arrow(...xy(w,39),...xy(w,62),green)+txt('w',...xy(w,25),green)
},

function stack({ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const word='(()(()))',k=Math.round(t*8),open=[],x=i=>60+40*i
  let s=''
  for(let i=0;i<8;i++){
   const a=word[i]==='('
   s+='<path d="M'+(x(i)+(a?4:-4))+' 99q'+(a?-13:13)+' 15 0 30" stroke="'+(i<k?ink:dim)+'" stroke-width="2"/>'
   if(i>=k)continue
   if(a)open.push(i)
   else {const j=open.pop();s+='<path d="M'+x(j)+' 92q'+(i-j)*20+' '+(-22-(i-j)*14)+' '+(i-j)*40+' 0" stroke="'+(i===k-1?gold:dim)+'" stroke-width="1.5"/>'}
  }
  return s+run(open.length,i=>cell(open[i],200,252-31*i,blue,39,30))+run(8,i=>txt(i,x(i),150,dim))
},

function reverseList({arrow,ink,green,gold,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const n=Math.round(5*t),x=i=>62+69*i
  return run(5,i=>node(i+1,x(i),155,i<n?green:ink)
   +(i<n?(i?arrow(x(i)-17,155,x(i-1)+18,155,green):''):(i<4?arrow(x(i)+17,155,x(i+1)-18,155):'')))
   +(n?arrow(x(n-1),91,x(n-1),132,green):'')+(n<5?arrow(x(n),220,x(n),178,gold):'')
},

function avl({line,arrow,ink,blue,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[92,194-66*t],[200,128-66*t],[308,62+66*t]]
  return link(P[0],P[1])+link(P[1],P[2])+run(3,i=>node(i+1,...P[i],i===1?blue:ink)+line(...[P[i][0],P[i][1]+20],P[i][0],226,dim,1,'3 4')+txt(i+1,P[i][0],248))
},

function trie({line,arrow,ink,green,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const n=Math.round(t*3),P=[[200,49],[200,106],[200,163],[146,224],[254,224]]
  return run(3,i=>link(P[i],P[i+1]))+ring(...P[0],16)+node('c',...P[1],n>=1?green:ink)+node('a',...P[2],n>=2?green:ink)+node('t',...P[3])+(n===3?link(P[2],P[4],green)+node('r',...P[4],green):'')+txt('car',200,276,green)
},

function bTree({line,ink,green,gold,dim,label,clamp},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const d=clamp(t*2,0,1)
  return cell(7,200+40*d,79)+line(200+40*d,97,320,192,dim)+cell(9,320,210)
   +line(200+40*d,97,117-52*d,192,dim)+cell(1,117-52*d,210)
   +cell(3,151+55*d,210-131*d,gold)+cell(5,185,210)
   +(d===1?line(223,97,185,192,dim):'')+(t>.75?cell(4,151,210,green):'')
},

function breadthFirst({line,arrow,ink,green,gold,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[65,153],[145,80],[145,226],[242,80],[242,226],[329,153]],E=[[0,1],[0,2],[1,3],[2,4],[1,4],[3,5],[4,5]]
  const D=t<.5?[0,1,1,2,2,3]:[3,2,2,1,1,0],k=Math.min(3,Math.floor((t<.5?t:t-.5)*8))
  return run(E.length,i=>link(P[E[i][0]],P[E[i][1]]))+run(6,i=>node(D[i]<=k?D[i]:'',...P[i],D[i]===k?gold:D[i]<k?green:dim))
},

function dijkstra({line,arrow,ink,green,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const w=1+Math.round(7*t),P=[[55,157],[200,72],[200,242],[345,157]],a=w+1<=6
  return run(4,i=>{
   const j=[0,1,0,2][i],k=[1,3,2,3][i],c=(i<2)===a?green:dim
   return link(P[j],P[k],c,16,true)+txt([1,w,3,3][i],i%2?277:123,i<2?92:221,c)
  })+run(4,i=>node([0,1,3,Math.min(w+1,6)][i],...P[i]))
},

function kruskal({line,arrow,ink,green,gold,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const E=[[0,1],[1,2],[0,2],[2,3],[1,3]],P=[[72,155],[176,67],[176,243],[328,155]],k=Math.round(t*5)
  return run(5,i=>{
   const [a,b]=E[i],c=i>=k?dim:i===2||i===4?gold:green
   return link(P[a],P[b],c)+txt(i+1,(P[a][0]+P[b][0])/2+(i===1?18:0),(P[a][1]+P[b][1])/2+[-20,0,20,20,-20][i],c)
  })+run(4,i=>node('abcd'[i],...P[i]))
},

function epsilonClosure({line,arrow,ink,green,gold,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const n=Math.round(2*t),P=[[80,151],[200,151],[320,151]]
  return arrow(24,151,60,151)+run(3,i=>node('ABC'[i],...P[i],ink,19) )
   +ring(320,151,15)+arrow(99,151,180,151)+label('epsilon',140,126)
   +arrow(219,151,300,151)+txt('a',260,126)
   +'<path d="M200 171C200 231 80 231 80 171" stroke="'+ink+'" stroke-width="1.5"/>'+arrow(80,180,80,171)+label('epsilon',140,236)
   +run(3,i=>(n===2?i===2:i<=Math.min(1,n))?line(P[i][0]-12,119,P[i][0]+12,119,green,3):'')
   +txt('a',200,64)+arrow(n===2?217:183,40,n===2?217:183,74,gold)
},

function subsetConstruction({line,arrow,ink,green,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const k=Math.round(t*2),P=[[80,94],[200,94],[320,94]]
  return run(2,i=>link(P[i],P[i+1],ink,16,true)+txt('a',140+120*i,71))
   +run(3,i=>node('ABC'[i],...P[i])+(i<=k?line(P[i][0]-10,121,P[i][0]+10,121,green,3):''))
   +'<path d="M68 82c-41 -60 65 -60 24 0" stroke="'+ink+'" stroke-width="1.5"/>'+arrow(97,74,92,82)+txt('a',119,45)
   +'<path d="M302 198c-35 -64 71 -64 36 0" stroke="'+ink+'" stroke-width="1.5"/>'+arrow(342,190,338,198)+txt('a',355,155)
   +run(3,i=>cell('ABC'.slice(0,i+1),80+120*i,219,ink,65,41)+(i===k?line(58+120*i,253,102+120*i,253,green,3):'')+(i<2?arrow(113+120*i,219,167+120*i,219)+txt('a',140+120*i,195):''))
},

function minimize({arrow,ink,blue,green,gold,dim,label,clamp},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const d=clamp(2*t-1,0,1)
  return node('A',115,92)+node('B',115,214)+node('C',280,92)+node('D',280,214)+ring(280,92,12)
   +run(2,i=>arrow(131,92+122*i,263,92+122*i,t>.3?green:ink)+txt('x',198,71+122*i))
   +(d?box(115,92,60,60,gold)+box(115,214,60,60,blue):box(115,153,60,180,dim))
},

function precedence({line,point,arrow,ink,green,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const p=t>.5,P=[[200,58],[127,132],[273,132],[80,207],[174,207],[226,207],[320,207]]
  const op=(x,y)=>line(x-8,y,x+8,y,ink,2)+line(x,y-8,x,y+8,ink,2)
  const mult=(x,y)=>line(x-6,y-6,x+6,y+6)+line(x-6,y+6,x+6,y-6)
  return link(P[0],P[1])+link(P[0],P[2])+link(P[p?1:2],P[p?3:5])+link(P[p?1:2],P[p?4:6])
   +(p?mult(...P[0])+op(...P[1])+txt('a',...P[3])+txt('b',...P[4])+txt('c',...P[2]):op(...P[0])+txt('a',...P[1])+mult(...P[2])+txt('b',...P[5])+txt('c',...P[6]))
   +txt('a',126,262)+op(163,262)+txt('b',200,262)+mult(237,262)+txt('c',274,262)+box(p?163:237,262,107,34,green)
},

function derivation({line,arrow,ink,blue,gold,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const n=Math.round(t*3)
  let s=txt('S',200,46)
  for(let i=0;i<n;i++){
   const y=46+58*i,x=60+47*i
   s+=link([200,y],[x,y+58],dim,12)+link([200,y],[400-x,y+58],dim,12)+txt('a',x,y+58,blue)+txt('b',400-x,y+58,gold)
   s+=line(200,y+14,200,y+43,dim)+label(i===2?'epsilon':'S',200,y+58)
   s+=txt('a',x,269,blue)+txt('b',400-x,269,gold)
  }
  return s+(n<3?txt('S',200,269):'')
},

function scope({arrow,ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const k=Math.round(2*t),y=112+64*k
  return box(200,158,285,240,dim)+box(222,176,183,85,blue)
   +txt('x',94,68,green)+txt('x',164,155,blue)
   +run(3,i=>txt('x',274,112+64*i,i===k?gold:ink))
   +arrow(259,y,k===1?179:110,k===1?157:68,k===1?blue:green)
},

function editDistance({ink,green,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a='coat',b=t<.5?'cat':'cut',D=Array.from({length:5},(_,i)=>[i])
  D[0]=[0,1,2,3]
  for(let i=1;i<=4;i++)for(let j=1;j<=3;j++)D[i][j]=Math.min(1+D[i-1][j],1+D[i][j-1],D[i-1][j-1]+(a[i-1]!==b[j-1]))
  let i=4,j=3,S=new Set()
  while(i||j){
   S.add(i*4+j)
   if(i&&j&&D[i][j]===D[i-1][j-1]+(a[i-1]!==b[j-1])){i--;j--}
   else if(i&&D[i][j]===D[i-1][j]+1)i--
   else j--
  }
  S.add(0)
  return run(20,k=>cell(D[k>>2][k%4],147+k%4*46,81+(k>>2)*42,S.has(k)?green:dim,45,41))
   +run(3,k=>txt(b[k],193+k*46,42))+run(4,k=>txt(a[k],104,123+k*42))
},

function knapsack({ink,green,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const cap=2+Math.round(7*t),w=[2,3,4,5],v=[3,4,5,8],sum=(a,m)=>a.reduce((s,x,i)=>s+(m>>i&1)*x,0)
  let m=0,x=56,s=''
  for(let i=1;i<16;i++)if(sum(w,i)<=cap&&sum(v,i)>sum(v,m))m=i
  for(let i=0;i<4;i++){
   const c=m>>i&1?green:dim
   s+=cell(v[i],76+83*i,85,c,w[i]*16,44)
   if(m>>i&1){s+=cell(v[i],x+w[i]*16,198,c,w[i]*32,46);x+=w[i]*32}
  }
  return s+box(56+16*cap,198,32*cap,52,ink)+txt(cap,56+32*cap,247)+txt(sum(v,m),200,152,green)
},

function subsequence({line,ink,green,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a='abcbdab',b='bdcaba',pairs=[[1,0],[2,2],[3,4],[5,5]],k=Math.round(4*t)
  return run(7,i=>txt(a[i],56+48*i,81))+run(6,i=>txt(b[i],80+48*i,214))
   +run(k,i=>line(56+48*pairs[i][0],101,80+48*pairs[i][1],194,green,2)+txt(a[pairs[i][0]],152+32*i,264,green))
},

function voronoi({point,ink,green,dim},t){
  const poly=(pts,c=ink,o=.09)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`
  const P=[[92,94],[303,78],[71,216],[275,225],[140+100*t,118+64*t]]
  let s=''
  for(const p of P){
   let a=[[32,40],[368,40],[368,273],[32,273]]
   for(const q of P)if(q!==p){
    const f=([x,y])=>(x-(p[0]+q[0])/2)*(q[0]-p[0])+(y-(p[1]+q[1])/2)*(q[1]-p[1])
    const b=[]
    a.forEach((v,i)=>{const u=a[(i+1)%a.length],d=f(v),e=f(u)
     if(d<=0)b.push(v)
     if((d<=0)!==(e<=0))b.push(v.map((x,j)=>x+(u[j]-x)*d/(d-e)))
    })
    a=b
   }
   s+=poly(a,p===P[4]?green:dim,p===P[4]?.13:.025)+point(...p,p===P[4]?green:ink)
  }
  return s
},

function convexHull({point,ink,blue,gold,dim},t){
  const poly=(pts,c=ink,o=.09)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const p=[168,183-151*t],P=[[59,114],[307,95],[352,208],[194,267],[74,220]],out=p[1]<114-19*109/248
  return poly(P,dim,.02)+poly(out?[P[0],p,...P.slice(1)]:P,blue)+run(5,i=>point(...P[i]))+point(...p,gold)+point(138,177)+point(266,193)
},

function delaunay({line,point,ink,blue,gold,dim},t){
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const poly=(pts,c=ink,o=.09)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[98,152],[200,50],[302,152],[200,196+88*t]]
  return ring(200,152,102,dim)+poly(P,blue,.055)+line(...P[t<58/88?1:0],...P[t<58/88?3:2],gold,2.1)+run(4,i=>point(...P[i]))
},

function barycentric({ink,blue,green,gold},t){
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const poly=(pts,c=ink,o=.09)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[53,246],[342,246],[200,50]],w=[.8*(1-t),.8*t,.2],p=[0,1].map(j=>w.reduce((s,v,i)=>s+v*P[i][j],0)),C=[blue,gold,green]
  const mix='#'+[1,3,5].map(k=>Math.round(C.reduce((s,c,i)=>s+w[i]*parseInt(c.slice(k,k+2),16),0)).toString(16).padStart(2,'0')).join('')
  return run(3,i=>poly([p,P[(i+1)%3],P[(i+2)%3]],C[i],.26)+ring(...P[i],5,C[i],1))
   +ring(...p,9,mix,1)+ring(...p,10,ink)
},

function perspective({line,point,ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const x=355-143*t,y=160,f=97,d=x-47
  return line(33,y,374,y,dim,1,'4 4')+line(144,51,144,267,dim)+line(47,y,x,70,blue)+line(47,y,x,222,blue)
   +line(x,70,x,222,ink,3)+line(144,y-90*f/d,144,y+62*f/d,gold,4)+point(47,y)+txt('O',47,187)
},

function depthBuffer({line,ink,blue,gold,dim},t){
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const poly=(pts,c=ink,o=.09)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`
  const x=60+85*t,P=[[x,55],[x-24,226],[x+196,226]],Q=[[312,58],[127,58],[277,239]]
  let s=poly(P,blue,.1)+poly(Q,gold,.1)+line(27,145,375,145,dim,1,'4 4')
  for(let i=0;i<32;i++){
   const u=45+10*i,a=u>=x-24*90/171&&u<=x+196*90/171,b=u>=127+150*87/181&&u<=312-35*87/181
   const c=a&&(!b||u-x<100)?blue:b?gold:dim
   s+=box(u,267,8,17,c,a||b?.75:0)+(a||b?line(u-5,145,u+5,145,c,3):'')
  }
  return s
},

function bPlus({line,arrow,ink,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const first=1+Math.round(5*t),last=first+3,q=Math.floor((first-1)/3)
  return cell(4,182,74)+cell(7,218,74)+run(3,i=>{
   const x=77+123*i
   return arrow(200,92,x,175,q===i?gold:dim)+run(3,j=>{
    const n=1+i*3+j
    return cell(n,x+31*(j-1),195,n>=first&&n<=last?green:dim,30)
   })+(i<2?arrow(x+48,195,x+74,195,i>=q&&3*i+3<last?green:dim):'')
  })+line(46+123*q,229,107+123*Math.floor((last-1)/3),229,green)
},

function innerJoin({line,ink,green,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a=[1,2,t>.25?2:3,4],b=[1,2,t>.6?2:4],pairs=[]
  let s=run(4,i=>cell(a[i],57,78+i*54,a[i]===2?green:ink))+run(3,j=>cell(b[j],200,106+j*54,b[j]===2?green:ink))
  a.forEach((x,i)=>b.forEach((y,j)=>{if(x===y){
   s+=line(74,78+i*54,183,106+j*54,x===2?green:dim)
   pairs.push([i,j])
  }}))
  return s+run(pairs.length,k=>cell('abcd'[pairs[k][0]],307,68+39*k)+cell('uvw'[pairs[k][1]],342,68+39*k))
   +run(4,i=>txt('abcd'[i],27,78+i*54,dim))+run(3,j=>txt('uvw'[j],232,106+j*54,dim))
},

function transactions({arrow,ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const lost=t>.5,E=lost?['r','s','R','S']:['r','R','s','S']
  let v=3,a=0,b=0,s=txt('A',86,47,blue)+txt('B',314,47,gold)+txt('x',200,47)
  for(let i=0;i<4;i++){
   const e=E[i],x=e.toLowerCase()==='r'?86:314,c=x===86?blue:gold,y=87+49*i
   if(e==='r')a=v+2;if(e==='s')b=v+3
   if(e==='R')v=a;if(e==='S')v=b
   s+=cell(v,200,y)+txt(v,x,y,c)+(e===e.toLowerCase()?arrow(x===86?182:218,y,x===86?101:299,y,c):arrow(x===86?101:299,y,x===86?182:218,y,c))
  }
  return s
},

function directCache({arrow,ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const a=Math.round(7*t),r=a%4
  return run(8,i=>cell(i,92,42+i*33,i===a?gold:i%4===r?blue:dim,64,32)+(i%4===r?arrow(125,42+i*33,259,81+53*r,i===a?gold:blue):''))
   +run(4,i=>cell(i===r?a:'',300,81+i*53,i===r?gold:dim,79,42)+txt(i,355,81+i*53,dim))
},

function pipeline({ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const delay=Math.round(2*t),c=[blue,green,gold,ink,blue]
  return run(4,i=>run(5,j=>{
   const stall=i===1?j>=2:i===2?j>=1:i>2
   return cell('FDEMW'[j],34+36*(i+j+(stall?delay:0)),80+i*50,c[j],35,35)
  }))+run(delay,j=>ring(34+36*(3+j),130,10,dim))+run(delay,j=>ring(34+36*(3+j),180,10,dim))
},

function twosComplement({line,point,arrow,ink,gold,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const k=Math.round(t*15),p=i=>polar(200,155,115,i*Math.PI/8-Math.PI/2)
  return ring(200,155,115,dim)+run(16,i=>{
   const [x,y]=p(i),[u,v]=polar(200,155,136,i*Math.PI/8-Math.PI/2),c=i===k?gold:ink
   return point(x,y,c)+txt(i<8?i:16-i,u,v,c)
    +(i>=8?line(u-17,v,u-10,v,c):'')
  })+run(4,i=>cell((k>>(3-i))&1,143+38*i,155,gold))+arrow(...p(7),...p(8),gold,2)
},

function roundRobin({line,ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const q=1+Math.round(3*t),a=[6,3,5],C=[blue,gold,green]
  let s='',x=32
  while(a.some(Boolean))for(let i=0;i<3;i++)if(a[i]){
   const d=Math.min(q,a[i]);a[i]-=d
   s+=cell('ABC'[i],x+12*d,211,C[i],24*d-1,39)+box(x+12*d,66+39*i,24*d-1,19,C[i],.45)
   x+=24*d
  }
  return s+line(32,249,368,249,dim)+run(15,i=>line(32+i*24,244,32+i*24,254,dim))+txt('q',180,278)+txt(q,217,278,gold)
},

function lru({point,ink,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const seq=[1,2,3,1,4,2,5,4,3],n=Math.round(t*8)
  let s=run(9,i=>cell(seq[i],48+38*i,65,i===n?gold:dim)),a=[]
  for(let i=0;i<=n;i++){
   const v=seq[i],hit=a.includes(v)
   a=[v,...a.filter(x=>x!==v)].slice(0,3)
   s+=run(a.length,j=>cell(a[j],48+38*i,136+39*j,j===0?hit?green:gold:ink))
   if(!hit)s+=point(48+38*i,251,gold)
  }
  return s
},

function fragmentation({line,arrow,blue,gold,dim},t){
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const n=Math.round(3*t),free=[1,4,6].slice(0,n)
  return run(9,i=>box(48+38*i,131,37,57,free.includes(i)?dim:blue,free.includes(i)?0:.28))
   +box(200,218,113,47,gold,.12)+run(3,i=>line(143+i*38,194,143+i*38,242,gold,1))
   +run(3,i=>arrow(162+i*38,188,162+i*38,165,gold))
},

function deadlock({line,arrow,ink,blue,green,gold,dim,label,polar},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const node=(v,x,y,c=ink,r=16)=>ring(x,y,r,c,c===ink?0:.15)+txt(v,x,y,c)
  const link=([x,y],[X,Y],c=dim,r=16,dir=false)=>{const a=Math.atan2(Y-y,X-x);return (dir?arrow:line)(...polar(x,y,r,a),...polar(X,Y,-r,a),c,c===dim?1.35:2)}
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[92,79],[308,79],[308,232],[92,232]],k=Math.round(4*t)
  return node('A',...P[0],ink,22)+node('B',...P[2],ink,22)+cell('x',...P[1],ink,44,44)+cell('y',...P[3],ink,44,44)
   +run(k,i=>{const j=[1,3,2,0][i];return link(P[j],P[(j+1)%4],k===4?gold:i<2?blue:green,23,true)})
},

function race({arrow,ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const n=Math.round(4*t),E=[['a','A','b','B'],['a','b','A','B'],['a','b','B','A'],['b','a','B','A'],['b','B','a','A']][n]
  let v=0,V={a:0,b:0},s=txt('A',63,46,blue)+txt('B',337,46,gold)+txt('x',200,46)
  E.forEach((op,i)=>{
   const id=op.toLowerCase(),read=id===op,x=id==='a'?63:337,c=id==='a'?blue:gold,y=82+52*i
   if(read)V[id]=v;else v=V[id]+1
   const a=[x+(x<200?33:-33),y],b=[x<200?181:219,y]
   s+=cell(v,200,y)+txt((read?'R':'W')+v,x,y,c)+(read?arrow(...b,...a,c):arrow(...a,...b,c))
  })
  return s
},

function lamport({point,arrow,ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const k=1+Math.round(3*t),x=i=>52+i*72
  return run(2,j=>arrow(29,91+j*131,375,91+j*131,dim)+run(5,i=>point(x(i),91+j*131,j?green:blue)+txt(j&&i>=k?Math.max(i+1,4+i-k):i+1,x(i),j?250:61,j?green:blue)))
   +arrow(x(2),95,x(k),217,gold,2)
},

function senderWindow({line,point,arrow,ink,blue,green,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const n=Math.round(5*t),x=i=>48+38*i
  return run(9,i=>cell(i,x(i),111,i<n?dim:i<n+4?ink:blue))
   +box(x(n)+57,111,153,53,green)+run(n,i=>point(x(i),170,green))
   +(n?arrow(x(n-1),215,x(n-1),182,green):'')+arrow(x(n+3),148,x(n+3),200,gold)
   +line(27,217,373,217,dim)
},

function transmission({line,arrow,ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const poly=(pts,c=ink,o=.09)=>`<polygon points="${pts.join(' ')}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const d=110+197*t
  return line(44,55,44,269,ink)+line(44+d,55,44+d,269,ink)
   +poly([[44,70],[44+d,70+d*.43],[44+d,119+d*.43],[44,119]],blue,.14)
   +run(2,i=>arrow(44,70+49*i,44+d,70+d*.43+49*i,i?gold:blue))
   +txt('A',44,37)+txt('B',44+d,37)+arrow(23,66,23,258,dim)+txt('t',23,275)
},

function buffer({line,ink,blue,gold,dim,label},t){
  const txt=(v,x,y,c=ink)=>[...String(v)].map((s,i)=>label(s,x+(i-(String(v).length-1)/2)*12,y,c)).join('')
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const cell=(v,x,y,c=ink,w=34,h=34)=>box(x,y,w,h,c,c===dim?0:.08)+txt(v,x,y,c)
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const arrival=46-33*t,n=9
  let queue=[],s=''
  for(let i=0;i<n;i++){
   const now=i*arrival
   queue=queue.filter(x=>x>now)
   const lost=queue.length===4
   if(!lost)queue.push((queue.at(-1)??now)+31)
   const x=48+38*i
   s+=cell(i,x,58,lost?gold:ink)+run(queue.length,j=>box(x,232-j*30,29,25,blue,.25))
   if(lost)s+=line(x-8,84,x+8,100,gold)+line(x-8,100,x+8,84,gold)
  }
  return s+line(30,250,370,250,dim)+line(30,123,370,123,dim,1,'4 4')
},

function nearest({line,point,ink,blue,gold,dim},t){
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[77,110],[106,183],[148,142],[165,204],[222,91],[246,178],[275,132],[315,201],[202,221]],q=[110+170*t,154]
  const d=P.map(p=>Math.hypot(p[0]-q[0],p[1]-q[1])),r=d.slice().sort((a,b)=>a-b)[2]
  return ring(...q,r,dim,.04)+run(P.length,i=>(d[i]<=r?line(...P[i],...q,dim,1,'3 4'):'')+ring(...P[i],4,i<4?blue:gold,1))+point(...q)
},

function kmeans({line,ink,blue,gold,dim},t){
  const box=(x,y,w,h,c=dim,o=0)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="2" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.25"/>`
  const ring=(x,y,r,c=ink,o=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="1.45"/>`
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[60,94],[98,138],[112,191],[129,98],[263,178],[286,117],[300,219],[336,176]],colors=[blue,gold]
  let M=[[70,62],[122,239]],g=[]
  for(let step=0;step<=Math.round(6*t);step++){
   if(step%2===0)g=P.map(([x,y])=>+(Math.hypot(x-M[0][0],y-M[0][1])>Math.hypot(x-M[1][0],y-M[1][1])))
   else M=M.map((_,j)=>[0,1].map(k=>{const a=P.filter((_,i)=>g[i]===j);return a.reduce((s,p)=>s+p[k],0)/a.length}))
  }
  return run(8,i=>line(...P[i],...M[g[i]],dim,1)+ring(...P[i],4,colors[g[i]],1))
   +run(2,i=>box(...M[i],15,15,colors[i],.3))
},

function pca({line,point,ink,blue,green,dim,polar},t){
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const P=[[-106,54],[-77,21],[-68,61],[-24,-7],[24,7],[68,-61],[77,-21],[106,-54]],a=(t-.55)*Math.PI,u=Math.cos(a),v=Math.sin(a)
  const d=P.map(([x,y])=>u*x+v*y),r=Math.sqrt(d.reduce((s,x)=>s+x*x,0)/8)
  return line(...polar(200,154,-133,a),...polar(200,154,133,a),dim)+line(...polar(200,154,-r,a),...polar(200,154,r,a),green,3)
   +run(8,i=>{const [x,y]=P[i],q=polar(200,154,d[i],a);return line(200+x,154+y,...q,dim,1,'3 4')+point(200+x,154+y,ink)+point(...q,blue)})
},

]
