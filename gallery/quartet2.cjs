'use strict'
const {study,review}=require('./quartet.cjs')
function shear({ink,green,gold,blue,dim,arrow,line,point,label,clamp}){
  let x=159
  return {
    move(id,X){x=clamp(X,29,216)},
    draw(){
      const y=222,t=91,L=150
      return line(20,t,379,t,dim,1,'4 5')+line(20,y,379,y,dim,1,'4 5')
        +'<path d="M92 222V91H242V222" stroke="#718691" stroke-dasharray="4 5"/>'
        +`<path d="M92 222L${x} 91h150L242 222Z" stroke="${blue}" fill="${blue}" stroke-width="1.7" fill-opacity=".12"/>`
        +line(92,y,242,y,blue,2.7)+line(x,t,x+L,t,blue,2.7)
        +line(92,230,92,266,dim,1,'3 4')+line(242,230,242,266,dim,1,'3 4')
        +arrow(92,255,242,255,green)+arrow(242,255,92,255,green)
        +label('b',167,276,green)
        +arrow(373,t,373,y,gold)+arrow(373,y,373,t,gold)+label('h',357,157,gold)
        +label('area',(x+92)/2+75,157)+point(x,t,blue,'top')
    }
  }
}
function secant({ink,blue,gold,green,dim,arrow,line,point,label,clamp}){
  let b=285
  const a=136,y=x=>218-(x-171)**2/202
  return {
    move(id,x){b=Math.abs(x-a)<1.5?a:clamp(x,50,341)},
    draw(){
      const m=(342-a-b)/202,at=x=>y(a)+m*(x-a)
      const opacity=Math.min(1,Math.abs(a-b)/24)
      const end=at(350)>256?a+(256-y(a))/m:350
      return arrow(22,256,378,256,ink,1.3)+arrow(42,275,42,26,ink,1.3)
        +label('x',380,274)+label('y',26,28)
        +`<path d="M42 ${y(42)}Q192 ${y(42)+150*258/202} 342 ${y(342)}" stroke="${blue}" stroke-width="2.2"/>`
        +line(42,at(42),end,at(end),gold,1.9)
        +line(a,y(a),a,256,dim,1,'3 4')+label('a',a,273)
        +`<g opacity="${opacity}">`+line(b,y(b),b,256,dim,1,'3 4')+label('b',b,273,gold)
        +label('Q',b-12,y(b)-16,gold)+'</g>'+point(a,y(a))+label('P',a-9,y(a)-17)
        +point(b,y(b),gold,'secant')
    }
  }
}
function methane({label}){
  // Lengths in C-H bond units. The camera looks down the positive z axis toward the origin.
  const D=3.15,f=111,carbon=.355,hydrogen=.224,bond=.062
  let yaw=.34,pitch=-.29
  const rays=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]
  const paint=`<defs>
    <radialGradient id="carbon" cx=".35" cy=".29" r=".73">
      <stop stop-color="#6ec2e0"/><stop offset=".24" stop-color="#368cb7"/><stop offset=".59" stop-color="#17537b"/><stop offset=".92" stop-color="#0b233c"/><stop offset="1" stop-color="#163c57"/>
    </radialGradient>
    <radialGradient id="hydrogen" cx=".35" cy=".29" r=".73">
      <stop stop-color="#fff"/><stop offset=".32" stop-color="#e2ecf2"/><stop offset=".66" stop-color="#acc0cf"/><stop offset=".93" stop-color="#566e86"/><stop offset="1" stop-color="#7891a4"/>
    </radialGradient>
    <radialGradient id="rim"><stop offset=".78" stop-color="#afd7ee" stop-opacity="0"/><stop offset=".97" stop-color="#acd6ee" stop-opacity=".08"/><stop offset="1" stop-color="#d5eeff" stop-opacity=".38"/></radialGradient>
    <radialGradient id="shine"><stop stop-color="white" stop-opacity=".48"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    <linearGradient id="joint"><stop stop-color="#08182b" stop-opacity=".65"/><stop offset=".22" stop-color="#08182b" stop-opacity="0"/><stop offset=".81" stop-color="#08182b" stop-opacity="0"/><stop offset="1" stop-color="#08182b" stop-opacity=".55"/></linearGradient>
  </defs>`
  function sphere(x,y,z,r,element){
    // Exact perspective silhouette. Its major axis points away from the optical axis.
    const d=D-z,k=d*d-r*r,X=f*D*d*x/k,Y=f*D*d*y/k
    const radius=f*D*r/Math.sqrt(k),aspect=Math.sqrt(1+(x*x+y*y)/k)
    const a=Math.atan2(y,x)*180/Math.PI
    return `<g transform="translate(${X} ${Y})" data-element="${element}">
      <g transform="rotate(${a}) scale(${aspect} 1) rotate(${-a})">
        <circle r="${radius}" fill="url(#${element==='C'?'carbon':'hydrogen'})"/>
        <circle r="${radius}" fill="url(#rim)"/>
        <ellipse cx="${-.36*radius}" cy="${-.53*radius}" rx="${.29*radius}" ry="${.18*radius}" fill="url(#shine)"/>
      </g>
      <g transform="scale(${element==='C'?1.17:radius/26})">${label(element,0,0,element==='C'?'#f4fcff':'#172b39')}</g>
    </g>`
  }
  function stem(x,y,z,id){
    const l=Math.hypot(x,y)
    if(l<1e-8)return ''
    const a=Math.atan2(y,x)
    // Project the visible half of each circular junction with the atom surface.
    function edge(t,reverse){
      const pts=[]
      for(let j=0;j<=16;j++){
        const angle=(j-8)*Math.PI/16,w=bond*Math.cos(angle)
        const scale=f*D/(D-t*z-l*w)
        pts.push([scale*(t*l-z*w),scale*bond*Math.sin(angle)])
      }
      return (reverse?pts.reverse():pts).join('L')
    }
    const path='M'+edge(Math.sqrt(carbon**2-bond**2),false)+'L'+edge(1-Math.sqrt(hydrogen**2-bond**2),true)+'Z'
    const light=.5+.3*(.6*Math.sin(a)-.8*Math.cos(a))
    return `<g transform="rotate(${a*180/Math.PI})">
      <linearGradient id="shaft${id}" x2="0" y2="1">
        <stop stop-color="#344b5c"/><stop offset="${light}" stop-color="#c5dbe6"/><stop offset="1" stop-color="#253847"/>
      </linearGradient>
      <path d="${path}" fill="url(#shaft${id})"/><path d="${path}" fill="url(#joint)"/>
    </g>`
  }
  return {
    move(id,x,y){yaw=(x-200)*Math.PI/210;pitch=(y-160)*Math.PI/210},
    draw(){
      const C=Math.cos(yaw),S=Math.sin(yaw),c=Math.cos(pitch),s=Math.sin(pitch)
      const atoms=rays.map(([x,y,z])=>{
        const w=z*C-x*S
        return [x*C+z*S,y*c-w*s,y*s+w*c].map(v=>v/Math.sqrt(3))
      }).sort((a,b)=>a[2]-b[2])
      let back='',front=''
      atoms.forEach(([x,y,z],i)=>{
        const h=sphere(x,y,z,hydrogen,'H'),tube=stem(x,y,z,i)
        const group=`<g data-depth="${z}" style="filter:brightness(${Math.min(1,1+.32*z)})">${z>1/D?tube+h:h+tube}</g>`
        if(z<carbon/D)back+=group
        else front+=group
      })
      const dx=yaw*210/Math.PI,dy=pitch*210/Math.PI
      return paint+`<g transform="translate(200 160)">${back}${sphere(0,0,0,carbon,'C')}${front}</g>
        <g data-drag="orbit" transform="translate(${200+dx} ${160+dy})"><rect x="${-200-dx}" y="${-160-dy}" width="400" height="320" fill="transparent"/></g>`
    }
  }
}
function automaton({ink,green,dim,arrow,line,label,clamp}){
  const word='1100101'
  let n=5
  return {
    move(id,x){n=clamp(Math.round((x-80)/34),0,word.length)},
    draw(){
      let state=0
      for(const bit of word.slice(0,n))state=bit==='0'?1:state===1?2:0
      const ring=(x,r)=>`<circle cx="${x}" cy="169" r="${r}" stroke="${ink}" stroke-width="1.45"/>`
      const tip=(x,y,a)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M-7 -3L0 0L-7 3" stroke="${ink}" stroke-width="1.5"/>`
      let art=arrow(25,169,57,169,ink,1.45)+arrow(103,169,177,169,ink,1.45)+label(0,140,154)
        +arrow(223,169,297,169,ink,1.45)+label(1,260,154)
        +'<path d="M306 186Q260 228 214 186M320 192C320 279 80 279 80 192" stroke="#e1e9e9" stroke-width="1.45"/>'
        +tip(214,186,-138)+tip(80,192,-90)+label(0,260,222)+label(1,200,273)
      for(const [j,x] of [80,200,320].entries()){
        if(j===state)art+=`<circle cx="${x}" cy="169" r="22" fill="${green}" fill-opacity=".25"/>`
        art+=ring(x,22)+label('q'+j,x,169)
        if(j===2)art+=ring(x,17)
        else art+=`<path d="M${x-12} 150c-29 -53 53 -53 24 0" stroke="${ink}" stroke-width="1.45"/>`
          +tip(x+12,150,119)+label(1-j,x,97)
      }
      for(let j=0;j<word.length;j++)art+=label(word[j],97+34*j,46,j<n?green:ink)
      const x=80+34*n
      return art+line(80,66,318,66,dim,1)+line(80,66,x,66,green,2)+`<g transform="translate(${x} 66)" data-drag="cursor"><circle r="13" fill="transparent"/><circle r="4" fill="${green}"/></g>`
    }
  }
}
const rows=[
 [shear,'Area under shear',{b:'b',h:'h',area:'bh'}],
 [secant,'From secant to tangent',{x:'x',y:'y',a:'a',b:'b',P:'P',Q:'Q'}],
 [methane,'Tetrahedral methane',{C:'\\mathrm C',H:'\\mathrm H'}],
 [automaton,'Binary words ending in 01',{0:'0',1:'1',q0:'q_0',q1:'q_1',q2:'q_2'}]
].map(study)
module.exports=rows
if(require.main===module){
review(rows,'Quartet2')
require('node:fs').writeFileSync(__dirname+'/../output/gallery/Methane.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101010}svg{max-width:560px;margin:auto}</style>'+rows[2].svg)
}
