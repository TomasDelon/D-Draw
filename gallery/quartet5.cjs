'use strict'
const {study,review}=require('./quartet.cjs')

function fourier({ink,dim,blue,green,gold,line,point,label,arrow}){
  let t=.21
  const terms=[1,3,5,7,9]
  const wave=a=>terms.reduce((s,n)=>s-57*Math.sin(n*a)/n,160)
  return {
    move(id,x,y){if(Math.hypot(x-100,y-160)>3)t=Math.atan2(160-y,x-100)},
    draw(){
      let x=100,y=160,s=line(22,160,184,160,dim,1,'3 5')+line(205,160,379,160,dim,1)
      for(const n of terms){
        const r=57/n,X=x+r*Math.cos(n*t),Y=y-r*Math.sin(n*t)
        s+=`<circle cx="${x}" cy="${y}" r="${r}" stroke="${n===1?blue:dim}" stroke-opacity=".72"/>`
        s+=line(x,y,X,Y,n===1?blue:ink,n===1?2:1.55)
        x=X;y=Y
      }
      let path=''
      for(let j=0;j<=400;j++)path+=(j?'L':'M')+(205+174*j/400).toFixed(2)+' '+wave(t-2*Math.PI*j/400).toFixed(2)
      s+=line(x,y,205,y,gold,1.3,'4 4')+point(x,y,gold)+point(100,160)
      s+=`<path d="${path}" stroke="${green}" stroke-width="2.1"/>`+point(205,y,green)
      return s+point(100+57*Math.cos(t),160-57*Math.sin(t),blue,'phase')
    }
  }
}

function lens({ink,dim,blue,green,gold,line,point,label,arrow,clamp}){
  const f=56
  let d=141
  return {
    move(id,x){d=clamp(200-x,18,168)},
    draw(){
      const X=200-d,H=61
      const s=d===f?Infinity:f*d/(d-f),v=H*s/d
      const visible=Math.abs(s)<180&&Math.abs(v)<139
      let art=line(14,160,386,160,dim,1.2)
        +'<path d="M200 45Q173 160 200 275Q227 160 200 45Z" fill="#89c1f0" fill-opacity=".12" stroke="#89c1f0" stroke-width="1.3"/>'
        +line(200,45,200,275,blue,1)
      if(s<0){
        const dx=Math.max(s,-180,-130*d/H)
        art+=line(200,160,200+dx,160+H*dx/d,dim,1.2,'4 4')
        const end=Math.max(s,-65)
        art+=line(200,99,200+end,99+H*end/f,dim,1.2,'4 4')
      }
      const u=Math.min(180,135*d/H)
      art+=line(X,99,200,99,gold,1.8)+arrow(200,99,370,99+170*H/f,gold,1.8,.82)
        +line(X,99,200,160,green,1.8)+arrow(200,160,200+u,160+H*u/d,green,1.8,.84)
      for(const [x,id] of [[144,'F'],[200,'O'],[256,'Fp']])
        art+=point(x,160,ink)+label(id,x+(id==="O"?-25:id==="Fp"?9:0),id==='Fp'?140:180)
      if(!visible&&Math.abs(s)<180)art+=line(200+s,160,200+s,160+Math.sign(v)*139,blue,2.5)
      if(visible)art+=arrow(200+s,160,200+s,160+v,blue,2.5)+label('Bp',200+s-15,160+v+Math.sign(v)*16,blue)
      return art+arrow(X,160,X,99,ink,2.5)+label('B',X,82)+point(X,99,ink,'object')
    }
  }
}

function saddle({ink,dim,blue,green,gold,line,clamp,point,label}){
  let yaw=-.32,tilt=.52,u=-.46
  const v=-.24
  function camera(){
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(tilt),s=Math.sin(tilt)
    return {eye:[b*c,a*c,s],project:(x,y)=>[200+84*(a*x-b*y),160+84*(s*(b*x+a*y)-c*x*y)]}
  }
  return {
    move(id,x,y){
      if(id==='orbit'){yaw=(x-200)/91;tilt=(y-160)/91}
      else{
        const {project}=camera(),[X,Y]=project(0,v),[U,V]=project(1,v)
        const dx=U-X,dy=V-Y
        if(dx*dx+dy*dy>25)u=clamp(((x-X)*dx+(y-Y)*dy)/(dx*dx+dy*dy),-1,1)
      }
    },
    draw(){
      const {eye:[a,b,c],project}=camera()
      const hidden=(x,y)=>{
        if(Math.abs(a*b)<1e-10)return false
        const l=(c-a*y-b*x)/(a*b)
        return l>1e-7&&Math.abs(x+l*a)<=1&&Math.abs(y+l*b)<=1
      }
      let rear='',front='',focus='',surface=''
      for(let j=0;j<36;j++){
        const l=j/18-1,r=(j+1)/18-1
        const strip=[project(l,-1),project(l,1),project(r,1),project(r,-1)]
        surface+='<polygon points="'+strip.join(' ')+'" fill="'+blue+'" fill-opacity="'+(.10+.07*(1-l)/2)+'"/>'
      }
      function ruling(swap,k,color,width,selected){
        const xy=t=>swap?[k,t]:[t,k]
        const cuts=[-1,1]
        // The second intersection with z=xy is in the square only between these cuts.
        const A=swap?b:a,B=swap?a:b
        if(Math.abs(B)>1e-9)cuts.push((c-A*k)/B)
        for(const edge of [-1,1])if(Math.abs(B)>1e-9)cuts.push((c-A*edge)/B)
        const split=cuts.filter(x=>x>=-1&&x<=1).sort((a,b)=>a-b)
        for(let i=1;i<split.length;i++){
          const l=split[i-1],r=split[i]
          if(r-l<1e-8)continue
          const back=hidden(...xy((l+r)/2))
          const path=line(...project(...xy(l)),...project(...xy(r)),color,width,selected&&back?'4 4':'')
          if(back)rear+=path
          else if(selected)focus+=path
          else front+=path
        }
      }
      for(const swap of [false,true])for(let i=-9;i<=9;i++)ruling(swap,i/9,blue,Math.abs(i)===9?1.55:.78,false)
      ruling(false,v,gold,2.45,true);ruling(true,u,green,2.45,true)
      const [x,y]=project(u,v),X=200+yaw*91,Y=160+tilt*91
      return `<g transform="translate(${X} ${Y})" data-drag="orbit"><rect x="${-X}" y="${-Y}" width="400" height="320" fill="transparent"/></g>
        <g pointer-events="none"><g opacity=".24">${rear}</g>${surface}<g opacity=".78">${front}</g>${focus}</g>`
        +label('P',x+12,y-15)+point(x,y,ink,'P')
    }
  }
}

function binomial({ink,dim,blue,green,gold,line,point,label,arrow,clamp}){
  let p=.34
  return {
    move(id,x){p=clamp((x-63)/288,0,1)},
    draw(){
      let s=arrow(40,225,383,225,dim,1.3)+arrow(40,225,40,25,dim,1.3)+label('mass',103,24)
      const weights=[1,8,28,56,70,56,28,8,1]
      for(let k=0;k<=8;k++){
        const h=184*weights[k]*p**k*(1-p)**(8-k),x=63+k*36
        if(h>0)s+=`<rect x="${x-12}" y="${225-h}" width="24" height="${h}" fill="${blue}" fill-opacity=".36"/>`+line(x-12,225-h,x+12,225-h,blue,2)
        s+=label(k,x,241)
      }
      for(const [id,y] of [['one',41],['half',133]])s+=line(35,y,45,y,dim,1)+label(id,22,y)
      const x=63+288*p
      return s+line(x,81,x,271,gold,1.25,'4 4')+label('mean',x,65,gold)
        +line(63,272,351,272,dim,1.25)+line(63,272,x,272,gold,2)
        +label(0,49,272)+label(1,365,272)+label('p',x,294,gold)+point(x,272,gold,'p')
    }
  }
}
const rows=[
 [fourier,'Fourier epicycles',{}],
 [lens,'Converging thin lens',{F:'F',Fp:"F'",O:'O',B:'B',Bp:"B'"}],
 [saddle,'Two rulings of a saddle',{P:'P'}],
 [binomial,'Binomial mass and mean',{...Object.fromEntries(Array.from({length:9},(_,i)=>[i,String(i)])),one:'1',half:'\\frac{1}{2}',mass:'\\mathbb P(X=k)',mean:'8p',p:'p'}]
].map(study)
module.exports=rows
if(require.main===module)review(rows,'Quartet5')
