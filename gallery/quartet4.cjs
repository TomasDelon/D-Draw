'use strict'
const {study,review}=require('./quartet.cjs')

function ellipse({ink,dim,blue,gold,label,point,line}){
  let angle=-1.05
  const a=150,b=101,c=Math.sqrt(a*a-b*b),L=200-c,R=200+c
  return {
    move(id,x,y){angle=Math.atan2((y-133)/b,(x-200)/a)},
    draw(){
      const x=200+a*Math.cos(angle),y=133+b*Math.sin(angle)
      const split=50+Math.hypot(x-L,y-133)
      return `<ellipse cx="200" cy="133" rx="${a}" ry="${b}" stroke="${ink}" stroke-width="1.6"/>`
        +line(L,133,x,y,blue,2.4)+line(R,133,x,y,gold,2.4)
        +point(L,133,blue)+point(R,133,gold)+label('F1',L,151)+label('F2',R,151)
        +label('P',x+16*Math.cos(angle),y+16*Math.sin(angle))
        +line(50,269,split,269,blue,3)+line(split,269,350,269,gold,3)
        +line(50,263,50,275,ink)+line(350,263,350,275,ink)+point(split,269)
        +label('sum',200,294)+point(x,y,ink,'P')
    }
  }
}

function slits({blue,gold,ink,dim,clamp,line,point,label}){
  let d=40
  const lambda=16
  return {
    move(id,x,y){d=clamp((y-160)*(id==='upper'?-1:1),13,86)},
    draw(){
      // Contours of constant path difference are confocal hyperbolas.
      const stripes=[]
      for(let j=0;j*lambda<160*d;j++){
        const a=j*lambda/80/2
        if(a>=d)break
        const b=Math.sqrt(d*d-a*a)
        const height=x=>a*Math.sqrt(1+(x/b)**2)
        const end=Math.min(265,a?b*Math.sqrt((134/a)**2-1):265)
        let path='M0 '+a
        for(let i=1;i<=16;i++)path+='L'+(end*i/16).toFixed(2)+' '+height(end*i/16).toFixed(2)
        path+='V134H0Z'
        const strength=Math.cos(2*Math.PI*a/lambda)**2
        const color=[15+43*strength,23+118*strength,31+151*strength].map(Math.round)
        stripes.push(`<path d="${path}" fill="rgb(${color})"/>`)
      }
      let curve=''
      for(let y=-134;y<=134;y++){
        const delta=Math.hypot(265,y+d)-Math.hypot(265,y-d)
        curve+=(curve?'L':'M')+(320+58*Math.cos(Math.PI*delta/lambda)**2).toFixed(2)+' '+(160+y)
      }
      return `<defs><g id="bands">${stripes.join('')}</g></defs>
        <use href="#bands" transform="translate(55 160)"/><use href="#bands" transform="translate(55 160) scale(1 -1)"/>
        <path d="${curve}" stroke="${gold}" stroke-width="1.7"/>`
        +line(55,160,320,160,'#3a8db6',1)+line(320,26,320,294,dim,1.3)+label('I',327,15,gold)
        +line(55,26,55,154-d,ink,2.7)+line(55,166-d,55,154+d,ink,2.7)+line(55,166+d,55,294,ink,2.7)
        +label('S1',32,160-d)+label('S2',32,160+d)
        +point(55,160-d,blue,'upper')+point(55,160+d,blue,'lower')
    }
  }
}

function cube({blue,gold,green,dim,point,line,clamp}){
  let yaw=.56,tilt=.43,t=.55
  const V=Array.from({length:8},(_,i)=>[1,2,4].map(bit=>i&bit?1:-1))
  const edges=V.flatMap((p,i)=>[1,2,4].filter(b=>!(i&b)).map(b=>[i,i+b]))
  const sum=p=>p[0]+p[1]+p[2]
  function camera(){
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(tilt),s=Math.sin(tilt)
    return ([x,y,z])=>[200+79*(a*x-b*y),160+79*(s*(b*x+a*y)-c*z),c*(b*x+a*y)+s*z]
  }
  return {
    move(id,x,y){
      if(id==='orbit'){yaw=(x-200)/93;tilt=(y-160)/93}
      else{
        const [u,v]=camera()([1,1,1]),l=(u-200)**2+(v-160)**2
        if(l>16)t=clamp(3*((u-200)*(x-200)+(v-160)*(y-160))/l,-3,3)
      }
    },
    draw(){
      const project=camera(),p=V.map(project),cut=[]
      let rear='',front=''
      for(const [i,j] of edges){
        const [x,y]=p[i],[u,v]=p[j]
        const visible=V[i].some((q,n)=>q===V[j][n]&&project(V[i].map((w,k)=>k===n?w:0))[2]>0)
        if(visible)front+=line(x,y,u,v,'#c7dce5',1.65)
        else rear+=line(x,y,u,v,'#7f98aa',1.2,'4 5')
        const f=(t-sum(V[i]))/2
        if(f>=0&&f<=1){
          const q=V[i].map((v,n)=>v+f*(V[j][n]-v))
          if(!cut.some(w=>w.every((v,n)=>Math.abs(v-q[n])<1e-8)))cut.push(q)
        }
      }
      const theta=([x,y,z])=>Math.atan2((x+y-2*z)/Math.sqrt(3),x-y)
      const section=cut.sort((a,b)=>theta(a)-theta(b)).map(project)
      const handle=project([t/3,t/3,t/3])
      const X=200+93*yaw,Y=160+93*tilt
      return `<g transform="translate(${X} ${Y})" data-drag="orbit"><rect x="${-X}" y="${-Y}" width="400" height="320" fill="transparent"/></g>
        <g pointer-events="none">${rear}
        ${line(p[0][0],p[0][1],p[7][0],p[7][1],dim,1,'3 4')}
        <polygon points="${section.map(([x,y])=>x+','+y).join(' ')}" fill="${green}" fill-opacity=".29" stroke="${green}" stroke-width="2.1"/>
        ${front}${section.map(([x,y])=>point(x,y,green)).join('')}</g>`
        +point(handle[0],handle[1],gold,'section')
    }
  }
}

function bezier({ink,blue,gold,green,dim,label,point,line,clamp}){
  const P=[[36,240],[98,49],[276,273],[360,67]]
  let t=.24
  const mix=(A,u)=>A.slice(1).map((b,i)=>b.map((v,k)=>(1-u)*A[i][k]+u*v))
  const chain=(A,c,w,dash)=>A.slice(1).map((p,i)=>line(...A[i],...p,c,w,dash)).join('')
  return {
    move(id,x,y){
      if(id==='curve'){
        let best=Infinity
        for(let i=0;i<=500;i++){
          const u=i/500,[[X,Y]]=mix(mix(mix(P,u),u),u)
          const score=(X-x)**2+(Y-y)**2
          if(score<best){best=score;t=u}
        }
      }else P[Number(id)]=[clamp(x,30,370),clamp(y,33,285)]
    },
    draw(){
      const A=mix(P,t),B=mix(A,t),[Q]=mix(B,t)
      return chain(P,dim,1.3,'4 5')+chain(A,blue,1.55)+chain(B,gold,1.9)
        +`<path d="M${P[0]}C${P[1]} ${P[2]} ${P[3]}" stroke="${green}" stroke-width="2.35"/>`
        +A.map(p=>point(...p,blue)).join('')+B.map(p=>point(...p,gold)).join('')
        +P.map(([x,y],i)=>label('P'+i,x,y+(i%2?-17:19))+point(x,y,ink,String(i))).join('')
        +point(...Q,green,'curve')
    }
  }
}

const rows=[
 [ellipse,'Focal distances',{F1:'F_1',F2:'F_2',P:'P',sum:'2a'}],
 [slits,'Two coherent sources',{S1:'S_1',S2:'S_2',I:'I'}],
 [cube,'Sections normal to a cube diagonal',{}],
 [bezier,'Cubic Bézier construction',{P0:'P_0',P1:'P_1',P2:'P_2',P3:'P_3'}]
].map(study)
module.exports=rows
if(require.main===module)review(rows,'Quartet4')
