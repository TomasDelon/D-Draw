'use strict'
const fs=require('node:fs')
const {renderMath}=require('../engine/src/mathjax.js')
const out=__dirname+'/../output/gallery/'
function tools(){
  const ink='#e1e9e9',blue='#89c1f0',gold='#efb86e',green='#74cbb5',dim='#8696a1'
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
  const line=(x,y,X,Y,color=ink,width=1.6,dash='')=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash||'none'}"/>`
  const point=(x,y,c=ink,id='')=>id?`<g transform="translate(${x} ${y})" data-drag="${id}"><circle r="14" fill="transparent"/><circle r="4.3" fill="${c}"/></g>`:`<circle cx="${x}" cy="${y}" r="3.1" fill="${c}"/>`
  const label=(id,x,y,c=ink)=>`<use href="#g${id}" x="${x}" y="${y}" color="${c}" pointer-events="none"/>`
  const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)]
  const arc=(x,y,r,a,b,c)=>`<path d="M${polar(x,y,r,a)}A${r} ${r} 0 0 ${b>a?1:0} ${polar(x,y,r,b)}" stroke="${c}" stroke-width="1.65"/>`
  const arrow=(x,y,X,Y,c=ink,width=1.7,f=1)=>{
    const a=Math.atan2(Y-y,X-x),p=x+f*(X-x),q=y+f*(Y-y)
    return line(x,y,X,Y,c,width)+`<path d="M${polar(p,q,8,a+2.7)}L${p} ${q}L${polar(p,q,8,a-2.7)}" stroke="${c}" stroke-width="${width}"/>`
  }
  return {ink,blue,gold,green,dim,clamp,line,point,label,polar,arc,arrow}
}
function optics({blue,gold,green,ink,dim,line,point,label,polar,arc,arrow,clamp}){
  let i=.52
  const fade=(key,value,art)=>'<g data-ray="'+key+'" opacity="'+value+'">'+art+'</g>'
  return {
    move(id,x,y){if(Math.hypot(200-x,160-y)>10)i=clamp(Math.atan2(Math.max(0,200-x),Math.max(0,160-y)),0,1.52)},
    draw(){
      const h=Math.PI/2,a=-h-i,[x,y]=polar(200,160,127,a)
      let s='<path d="M24 160H376V23H24Z" fill="#89c1f0" fill-opacity=".08"/>'
      s+=line(24,160,376,160)+line(200,24,200,296,dim,1,'4 5')
      s+=label('n1',330,47,blue)+label('n2',330,272)
      s+=arrow(x,y,200,160,gold,2.4,.51)+arc(200,160,43,-h,a,gold)
      const sine=1.5*Math.sin(i),r=Math.asin(Math.min(1,sine))
      // Visibility cues, not a radiometric intensity scale. Keep both branches continuous.
      const transmit=Math.min(1,Math.max(0,(1-sine)/.08))
      const visible=clamp((i-.08)/.19,0,1)
      s+=fade('incident-angle',visible,label('i',...polar(200,160,65,-h-i/2),gold))
      s+=fade('reflected',1-.65*transmit,arrow(200,160,...polar(200,160,127,-h+i),gold,2.4,.57)
        +arc(200,160,43,-h,-h+i,gold)+fade('reflection-angle',visible,label('i',...polar(200,160,65,-h+i/2),gold)))
      s+=fade('transmitted',transmit,arrow(200,160,...polar(200,160,127,h-r),green,2.4,.6)
        +arc(200,160,43,h,h-r,green)+fade('transmission-angle',visible,label('r',...polar(200,160,65,h-r/2),green)))
      return s+point(200,160,ink)+point(x,y,gold,'source')
    }
  }
}
function inscribed({blue,gold,ink,dim,clamp,line,point,label,polar,arc}){
  let t=-1.98
  const p=a=>polar(200,158,121,a),l=.55,r=Math.PI-l
  return {
    move(id,x,y){
      const a=Math.atan2(y-158,x-200)
      t=clamp(a>Math.PI/2?a-2*Math.PI:a,r-2*Math.PI+.16,l-.16)
    },
    draw(){
      const A=p(r),B=p(l),[x,y]=p(t),theta=(r-l)/2
      const u=(t+l+Math.PI)/2
      return '<circle cx="200" cy="158" r="121" stroke="#bbc9cf" stroke-width="1.5"/>'
        +arc(200,158,121,l,r,gold)+line(200,158,...A,gold)+line(200,158,...B,gold)
        +line(x,y,...A,blue)+line(x,y,...B,blue)
        +arc(200,158,28,l,r,gold)+arc(x,y,31,u,u+theta,blue)
        +label('two',200,205,gold)+label('theta',...polar(x,y,49,u+theta/2),blue)
        +point(200,158)+label('O',200,141)+point(...A)+point(...B)
        +label('A',...polar(200,158,139,r))+label('B',...polar(200,158,139,l))
        +point(x,y,blue,'vertex')
    }
  }
}
function probability({blue,green,ink,dim,line,point,label,clamp,arrow}){
  let a=141,b=232
  const y=x=>243-169*Math.exp(-.5*((x-200)/48)**2)
  function curve(l,r){
    let d='M'+l+' '+y(l)
    for(let i=1;i<=180;i++){
      const x=l+(r-l)*i/180
      d+='L'+x.toFixed(3)+' '+y(x).toFixed(3)
    }
    return d
  }
  return {
    move(id,x){if(id==='a')a=clamp(x,30,b-10);else b=clamp(x,a+10,369)},
    draw(){
      return `<path d="${curve(a,b)}V243H${a}Z" fill="${green}" fill-opacity=".24"/>
        <path d="${curve(27,373)}" stroke="${blue}" stroke-width="2.3"/>`
        +arrow(21,243,379,243,ink,1.45)+label('x',380,263)
        +line(a,243,a,y(a),green)+line(b,243,b,y(b),green)
        +line(a,243,b,243,green,2.3)+label('a',a,263,green)+label('b',b,263,green)
        +label('phi',252,111,blue)+label('prob',200,35,ink)
        +point(a,243,green,'a')+point(b,243,green,'b')
    }
  }
}
function merge({blue,gold,ink,dim,line,label,arrow}){
  const lists=[[1,4,6,9],[2,3,6,8]],used=[0,0],output=[]
  function advance(){
    const k=(lists[0][used[0]]??Infinity)<=(lists[1][used[1]]??Infinity)?0:1
    if(output.length<8)output.push([k,lists[k][used[k]++]])
  }
  advance();advance();advance()
  return {
    move(id){
      if(id==='undo'){if(output.length)used[output.pop()[0]]--;return}
      if(output.length===8){used.fill(0);output.length=0;return}
      advance()
    },
    draw(){
      let s=''
      const box=(x,y,c)=>`<rect x="${x-19}" y="${y-20}" width="38" height="40" fill="${c}" fill-opacity=".065" stroke="${c}" stroke-width="1.25"/>`
      for(let k=0;k<2;k++){
        const c=k?gold:blue
        for(let i=0;i<4;i++){
          const x=36+k*202+42*i
          s+=`<g opacity="${i<used[k] ? .32 : 1}">${box(x,78,c)+label(lists[k][i],x,78,c)}</g>`
          if(i===used[k])s+=arrow(x,39,x,52,c,1.7)
        }
      }
      if(output.length<8){
        const dest=53+42*output.length
        for(let k=0;k<2;k++)if(used[k]<4){
          const x=36+k*202+42*used[k]
          s+=`<path d="M${x} 105C${x} 156 ${dest} 145 ${dest} 196" stroke="${k?gold:blue}" stroke-width="1.6" stroke-dasharray="4 4"/>`
        }
      }
      for(let i=0;i<8;i++){
        const x=53+i*42,item=output[i],c=item?(item[0]?gold:blue):dim
        s+=box(x,224,c)+(item?label(item[1],x,224,c):'')
      }
      return s+'<rect data-click="next" x="10" y="12" width="380" height="185" fill="transparent"/><rect data-click="undo" x="23" y="198" width="354" height="61" fill="transparent"/>'
    }
  }
}
function bind(svg,factory,tools){
  const scene=factory(tools()),layer=svg.querySelector('#art')
  let drag,dx=0,dy=0
  function move(e){
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    scene.move(drag,p.x-dx,p.y-dy)
    layer.innerHTML=scene.draw()
  }
  svg.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    if(e.target.dataset.click){drag=e.target.dataset.click;move(e);drag=null;return}
    drag=e.target.closest('[data-drag]')?.dataset.drag
    if(drag){
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
      const m=e.target.closest('[data-drag]').transform.baseVal
      dx=m.length?p.x-m.getItem(0).matrix.e:0
      dy=m.length?p.y-m.getItem(0).matrix.f:0
      svg.setPointerCapture(e.pointerId);e.preventDefault()}
  }
  svg.onpointermove=e=>{if(drag&&svg.hasPointerCapture(e.pointerId))move(e)}
  svg.onlostpointercapture=()=>{drag=null}
  svg.addEventListener('wheel',e=>{
    e.preventDefault()
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    const b=svg.viewBox.baseVal
    const scale=Math.min(4,Math.max(1,400/b.width*Math.exp(-e.deltaY*.0015)))
    const k=400/scale/b.width
    const x=Math.max(0,Math.min(400-400/scale,p.x+(b.x-p.x)*k))
    const y=Math.max(0,Math.min(320-320/scale,p.y+(b.y-p.y)*k))
    svg.setAttribute('viewBox',[x,y,400/scale,320/scale].join(' '))
  },{passive:false})
  svg.ondblclick=()=>svg.setAttribute('viewBox','0 0 400 320')
}
const studies=[
  [optics,'Reflection and transmission at a glass interface',{n1:'n_1=1.5',n2:'n_2=1',i:'i',r:'r'}],
  [inscribed,'Angles on a common arc',{theta:'\\theta',two:'2\\theta',A:'A',B:'B',O:'O'}],
  [probability,'Probability between movable bounds',{a:'a',b:'b',x:'x',phi:'\\varphi',prob:'\\mathbb P(a<X<b)'}],
  [merge,'Stable merging of two runs',Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,String(i+1)]))]
]
function study([factory,title,symbols]){
  const defs=Object.entries(symbols).map(([id,tex])=>{
    const m=renderMath(tex)
    return `<g id="g${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
  }).join('')
  function draw(factory,tools,bind,title,defs){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010;display:block">
<title>${title}</title><defs>${defs}</defs>
<style>[data-drag]{cursor:grab;touch-action:none}[data-drag]:hover circle:first-child{stroke:#b8d5ed;stroke-opacity:.55}[data-click]{cursor:pointer}</style>
<g id="art">${factory(tools()).draw()}</g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${factory},${tools})]]></script></svg>`
  }
  const svg=draw(factory,tools,bind,title,defs)
  const source=`${factory}\n${tools}\n${bind}\n${draw}\nprocess.stdout.write(draw(${factory.name},tools,bind,${JSON.stringify(title)},${JSON.stringify(defs)}))`
  return {title,svg,source}
}
function review(rows,name){
const tiles=rows.map(({title,svg},i)=>{
  fs.writeFileSync(out+name+'-'+(i+1)+'.svg',svg)
  const src=('<!doctype html><style>body{margin:0}</style>'+svg).replaceAll('&','&amp;').replaceAll('"','&quot;')
  return `<section><span>${i+1}</span><iframe title="${title}" srcdoc="${src}"></iframe></section>`
})
fs.writeFileSync(out+name+'.html',`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Study review</title>
<style>body{margin:0;background:#090909}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;max-width:980px;margin:auto}section{position:relative;background:#101010}span{font:14px Georgia;color:#999;position:absolute;left:12px;top:10px;pointer-events:none}iframe{display:block;width:100%;aspect-ratio:5/4;border:none}@media(max-width:620px){main{grid-template-columns:1fr}}</style><main>${tiles.join('')}</main>`)
}
module.exports=studies.map(study)
Object.assign(module.exports,{study,review,optics,tools})
if(require.main===module)review(module.exports,'Quartet')
