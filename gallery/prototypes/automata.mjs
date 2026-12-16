// Review originals. Only MathJax supplies artwork. No D Draw compiler dependency.
import {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont} from '../../vendor/mathjax.mjs'
import {writeFileSync} from 'node:fs'
const ad=liteAdaptor(),doc=new HTMLHandler(ad).create('',{InputJax:new TeX(),OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})})
const ink='#e6ebef',muted='#94a5b4',mint='#76ddca',gold='#fac17b',bg='#101113'
const tex=String.raw,cache=new Map(),cards=[]
function mark(s,x,y,size=26,color=ink){
 if(!cache.has(s)){
  const el=ad.tags(doc.convert(s,{display:false}),'svg')[0]
  const [l,t,w,h]=ad.getAttribute(el,'viewBox').split(/ +/).map(Number)
  const body=ad.innerHTML(el)
  if(body.includes('merror'))throw Error(s)
  cache.set(s,{body,X:-l-w/2,Y:-t-h/2})
 }
 const {body,X,Y}=cache.get(s)
 return `<g pointer-events="none" color="${color}" transform="translate(${x} ${y}) scale(${size/1000}) translate(${X} ${Y})">${body}</g>`
}
const path=(d,c=ink,w=1.8,props='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" ${props}/>`
const dot=(x,y,r,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const ring=(x,y,r,fill='none',c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="1.8" fill="${fill}"/>`
const edge=(id,d,s,x,y,size=25)=>path(d,ink,1.8,`id="${id}" marker-end="url(#tip)"`)+(s?mark(s,x,y,size):'')
const start=(x,y,r=30)=>edge('start',`M${x-r-47} ${y}h45`)
function state(id,x,y,name,final=false,out){
 const r=out===undefined?30:37
 return ring(x,y,r,bg)+(final?ring(x,y,r-5):'')+
 `<circle id="s${id}" cx="${x}" cy="${y}" r="${r-(final?6:1)}" fill="${mint}" opacity="0"/>`+
 (out===undefined?mark(name,x,y,27):mark(name,x,y-16,23)+path(`M${x-r} ${y}h${r*2}`,ink,1.5)+mark(out,x,y+17,21,gold))
}
// Equal chord and radius for all self-loops, even on split states.
function loop(id,x,y,s,r=30,side=-1,labelSide=false){
 const half=14,radius=21,base=y+side*Math.sqrt((r+1)**2-half**2)
 const height=radius+Math.sqrt(radius**2-half**2)
 const d=`M${x+side*half} ${base}a${radius} ${radius} 0 1 1 ${-2*side*half} 0`
 return edge(id,d,s,labelSide?x+43:x,base+side*(labelSide?height/2:height+21),24)
}
function tape(word,y,output){
 const n=word.length
 let str=''
 for(let i=0;i<n;i++){
  const x=270+(i-(n-1)/2)*38
  str+=`<g data-step="${i+1}" style="cursor:pointer"><rect x="${x-19}" y="${y-22}" width="38" height="44" fill="transparent"/>`+
   mark(word[i],x,y,25)+path(`M${x-10} ${y+19}h20`,mint,2.7,`data-cursor="${i+1}" opacity="0"`)+'</g>'
  if(output)str+='<g data-output="'+(i+1)+'">'+mark(output[i+1],x,y+39,22,gold)+'</g>'
 }
 if(output)str+=mark(output[0],270-(n+1)*19,y+39,22,gold)
 return str
}
function choices(items,x,y,size=25){
 return items.map((s,i)=>`<g data-value="${i}" opacity="${+!i}">${mark(s,x,y,size,gold)}</g>`).join('')
}
function player({frames,period,poster}){
 const svg=document.currentScript.ownerSVGElement
 const find=s=>svg.querySelector(s),all=s=>[...svg.querySelectorAll(s)]
 const states=all('circle[id^="s"]'),cursor=all('[data-cursor]'),values=all('[data-value]'),cells=all('[data-cell]')
 const tokens=all('[data-token]'),needle=find('#needle'),band=find('#bar')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let playing=!reduce,t=poster,prev=performance.now(),index=-1,pending=false
 const paint=()=>{
  const i=Math.floor(t),f=frames[i],next=frames[(i+1)%frames.length],fraction=t-i
  const p=next.via?Math.max(0,Math.min(1,(fraction-.54)/.46)):0
  if(i!==index){
   index=i
   states.forEach(el=>el.setAttribute('opacity',f.active.includes(el.id.slice(1)) ? .22 : 0))
   cursor.forEach(el=>el.setAttribute('opacity',+el.dataset.cursor===f.read?1:0))
   all('[data-output]').forEach(el=>el.setAttribute('opacity',+el.dataset.output<=f.read?1:0))
   values.forEach(el=>el.setAttribute('opacity',+el.dataset.value===f.value?1:0))
   cells.forEach(el=>el.setAttribute('opacity',+el.dataset.cell<=f.value?1:0))
   if(band)band.setAttribute('height',f.value*26)
  }
  if(needle){
   const v=f.value+(next.wait?fraction:0)
   needle.setAttribute('transform','rotate('+(v*45)+' 424 167)')
  }
  tokens.forEach((token,j)=>{
   const id=next.via?.[j]
   if(f.at&&j===0&&(!id||p===0)){
    token.setAttribute('opacity',1)
    token.setAttribute('cx',f.at[0]);token.setAttribute('cy',f.at[1])
    return
   }
   token.setAttribute('opacity',id&&p>0?1:0)
   if(!id||p===0)return
   const line=find('#'+id),pt=line.getPointAtLength(p*line.getTotalLength())
   token.setAttribute('cx',pt.x);token.setAttribute('cy',pt.y)
  })
 }
 function schedule(){if(playing&&!pending){pending=true;requestAnimationFrame(step)}}
 function step(now){
  pending=false
  if(!playing)return
  t=(t+Math.max(0,Math.min(100,now-prev))/period)%frames.length
  prev=now;paint();schedule()
 }
 function seek(i){playing=false;t=(i+frames.length)%frames.length;paint()}
 function toggle(){playing=!playing;prev=performance.now();schedule()}
 svg.addEventListener('click',e=>{
  const hit=e.target.closest('[data-step]')
  if(hit){
   const n=+hit.dataset.step
   const candidates=frames.map((f,i)=>f.read===n?i:-1).filter(i=>i>=0)
   seek(candidates.find(i=>i>index)??candidates[0])
  }else toggle()
 })
 svg.addEventListener('keydown',e=>{
  if(e.key===' ')toggle()
  else if(e.key==='Home')seek(0)
  else if(e.key==='ArrowRight')seek(index+1)
  else if(e.key==='ArrowLeft')seek(index-1)
  else return
  e.preventDefault()
 })
 let zoom=1,left=0,top=0
 function fit(){svg.setAttribute('viewBox',[left,top,540/zoom,346/zoom].join(' '))}
 svg.addEventListener('wheel',e=>{
  e.preventDefault()
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const k=Math.max(.65,Math.min(4,zoom*Math.exp(-.0015*e.deltaY)))
  left=p.x-(p.x-left)*zoom/k;top=p.y-(p.y-top)*zoom/k;zoom=k;fit()
 },{passive:false})
 svg.addEventListener('dblclick',()=>{left=top=0;zoom=1;fit()})
 paint();schedule()
}
function study(name,title,body,frames,poster=0,period=1250){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 346" tabindex="0" role="img" aria-label="${title}" style="background:${bg};user-select:none;outline:none" stroke-linecap="round" stroke-linejoin="round">
<title>${title}</title>
<defs><marker id="tip" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L10 6 1 11" fill="none" stroke="${ink}" stroke-width="1.8"/></marker></defs>
${body}
<circle data-token="0" r="5" fill="${mint}" opacity="0"/><circle data-token="1" r="5" fill="${mint}" opacity="0"/>
<script><![CDATA[;(${player})(${JSON.stringify({frames,poster,period})})]]></script></svg>`
 writeFileSync(new URL('05-'+name+'.svg',import.meta.url),svg)
 cards.push(`<section><iframe loading="lazy" sandbox="allow-scripts" title="${title}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></iframe><pre hidden>${svg.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre><button aria-pressed="false" aria-label="Toggle SVG source">&lt;/&gt;</button></section>`)
}
const frame=(active,read,via,value=0)=>({active:active.split(''),read,via:via?[via].flat():null,value})
// Even parity and a Moore transducer. Both count ones, modulo different bases.
function count(word,n){
 let q=0
 const states=[frame('0',0)]
 for(const [i,s] of [...word].entries()){
  const old=q
  q=(q+Number(s))%n
  states.push(frame(String(q),i+1,'e'+old+q,q))
 }
 return states
}
{
 const w='101101'
 study('parity','01 · Even number of ones',start(173,184)+state(0,173,184,'q_0',true)+state(1,367,184,'q_1')+
 loop('e00',173,184,'0')+loop('e11',367,184,'0')+
 edge('e01','M199 168Q270 122 341 168','1',270,124)+edge('e10','M341 200Q270 246 199 200','1',270,245)+tape(w,294),count(w,2))
}
{
 const w='aaac',states=[frame('0',0),frame('012',0,['up','down'])]
 for(let i=1;i<w.length;i++)states.push(frame('12',i,['aa','ab']))
 states.push(frame('3',w.length,w.at(-1)==='b'?'b':'c'))
 study('epsilon','02 · Silent branching and simultaneous active states',start(107,162)+state(0,107,162,'q_0')+
 state(1,270,91,'q_1')+state(2,270,233,'q_2')+state(3,433,162,'q_3',true)+
 edge('up','M135 150L241 104',tex`\varepsilon`,180,104)+edge('down','M135 174L241 220',tex`\varepsilon`,180,221)+
 loop('aa',270,91,'a',30,-1,true)+loop('ab',270,233,'a',30,1,true)+
 edge('b','M298 103L404 149','b',360,104)+edge('c','M298 221L404 175','c',360,221)+tape(w,316),states,2)
}
{
 const w='110101',states=count(w,3)
 study('moore','03 · Moore machine, number of ones modulo three',start(143,206,37)+
 state(0,143,206,'q_0',false,'0')+state(1,270,111,'q_1',false,'1')+state(2,397,206,'q_2',false,'2')+
 edge('e01','M173 184L239 134','1',191,139)+edge('e12','M300 133L366 183','1',349,139)+edge('e20','M359 206H182','1',270,226)+
 loop('e00',143,206,'0',37)+loop('e11',270,111,'0',37)+loop('e22',397,206,'0',37)+tape(w,265,states.map(f=>String(f.value))),states,3)
}
// The stack initially holds the bottom marker. Parentheses are input symbols.
{
 const w='(()())',states=[frame('0',0)]
 let h=0
 for(const [i,s] of [...w].entries()){
  h+=s==='('?1:-1
  states.push(frame('0',i+1,s==='('?'push':'pop',h))
 }
 states.push(frame('1',w.length,'empty'))
 const stack=path('M395 61V246H469V61',muted,2)+mark('Z_0',432,224,24,gold)+path('M396 203H468',muted,1.3)+
 [1,2,3].map(i=>`<g data-cell="${i}" opacity="0">${mark('X',432,224-43*i,25,gold)+path('M396 '+(203-43*i)+'H468',muted,1.3)}</g>`).join('')
 study('stack','04 · Balanced parentheses with a stack',start(138,162)+state(0,138,162,'q')+state(1,317,162,'f',true)+
 loop('push',138,162,tex`(\,,\,\varepsilon\to X`)+
 loop('pop',138,162,tex`)\,,\,X\to\varepsilon`,30,1)+
 edge('empty','M168 162H285',tex`\varepsilon,Z_0\to Z_0`,228,132,22)+stack+tape(w,310),states,2)
}
{
 const w='aaabbb',states=[frame('0',0)]
 let n=0
 for(const [i,s] of [...w].entries()){
  n+=s==='a'?1:-1
  states.push(frame(s==='a'?'0':'1',i+1,s==='a'?'add':w[i-1]==='a'?'first':'sub',n))
 }
 states.push(frame('2',w.length,'zero',n))
 const meter=path('M464 101V218H500',muted,1.5)+
 '<g transform="translate(480 218) scale(1 -1)"><rect id="bar" width="12" height="0" x="-6" fill="'+gold+'" rx="2"/></g>'+
 [0,1,2,3,4].map(i=>path('M459 '+(218-i*26)+'h10',muted,1.5)).join('')+
 mark('n',480,74,26)+choices(['0','1','2','3'],480,245,24)
 study('counter','05 · One counter for equal runs of a and b',start(99,184)+state(0,99,184,'p')+state(1,247,184,'q')+state(2,393,184,'f',true)+
 loop('add',99,184,'a,\\,+1')+loop('sub',247,184,'b,\\,-1')+
 edge('first','M129 184H215',tex`b,\,-1`,172,156,22)+edge('zero','M277 184H361',tex`\varepsilon,\,n=0`,319,156,21)+
 meter+tape(w,291),states,3)
}
// The second event occurs alternately after three and five time units.
{
 const states=[]
 for(const delay of [3,5]){
  states.push(frame('0',0),frame('1',1,'reset'))
  for(let t=1;t<=delay;t++)states.push({...frame('1',1,null,t),wait:true})
  const ok=delay>=2&&delay<=4
  states.push(frame(ok?'2':'3',2,ok?'ok':'late',delay))
 }
 const clock=ring(424,167,68,'none',muted)+Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45} 424 167)">${path('M424 101v8',ink,1.6)}</g>`).join('')+
 path('M492 167A68 68 0 0 1 424 235',mint,4)+mark('0',424,80,22)+mark('2',511,167,22)+mark('4',424,255,22)+
 mark('x',360,102,24,muted)+path('M424 167V114',gold,2.7,'id="needle"')+dot(424,167,4,gold)
 study('clock','06 · Timed response after three or five units',start(83,169)+state(0,83,169,'p')+state(1,224,169,'q')+
 state(2,308,71,'f',true)+state(3,308,267,'r')+edge('reset','M113 169H192',tex`a,\,x:=0`,153,139,21)+
 edge('ok','M244 146L287 95',tex`b,\ 2\le x\le4`,196,70,21)+
 edge('late','M244 192L287 243',tex`b,\ x<2\lor x>4`,188,255,20)+clock+tape('ab',316),states,3,940)
}
// A path labelled by a word can hide arbitrarily many single transitions.
// Keep the ends horizontal, including the final run into the arrowhead.
function route(id,x1,x2,y,s){
 const n=Math.max(2,Math.round((x2-x1-16)/23)),half=(x2-x1-16)/(2*n)
 let d=`M${x1} ${y}h4`
 for(let i=0;i<2*n;i++){
  const h=i%2?6:-6
  d+=`c${half/3} ${h} ${2*half/3} ${h} ${half} 0`
 }
 return edge(id,d+'h12',s,(x1+x2)/2,y-26,27)
}
// Each end is a segment of a concentric ellipse, cut by a vertical chord.
function machine(y,rx,ry,cut,inset){
 const cap=(side,pad)=>{
  const a=rx-inset-pad,b=ry-inset-pad,d=cut+pad
  const h=b*Math.sqrt(1-(d/a)**2),x=270+side*d
  return path(`M${x} ${y-h}A${a} ${b} 0 0 ${+(side>0)} ${x} ${y+h}Z`)
 }
 const offset=(cut+rx-inset)/2
 return `<ellipse cx="270" cy="${y}" rx="${rx}" ry="${ry}" stroke="${ink}" stroke-width="1.8" fill="none"/>`+
 cap(-1,0)+cap(1,0)+cap(1,6)+mark('I',270-offset,y-31,28)+mark('F',270+offset,y-31,28)
}
{
 const body=machine(176,216,125,121,12)+mark('Q',270,29,25)+
 route('u',125,264,176,'u')+route('v',275,414,176,'v')+
 dot(120,176,4)+dot(270,176,4)+dot(420,176,4)+
 mark('p',120,198,22)+mark('q',270,198,22)+mark('r',420,198,22)
 study('paths','07 · A path from an initial state to a final state through q',body,[frame('',0),frame('',1,'u'),frame('',2,'v')].map((f,i)=>({...f,at:[120+150*i,176]})),0,2150)
}
{
 const body=machine(156,143,100,62,10)+mark(tex`\mathcal A`,270,91,29)+
 start(79,156,24)+ring(79,156,24,bg)+ring(79,156,19)+mark('s',79,156,25)+
 ring(461,156,24,bg)+ring(461,156,19)+mark('f',461,156,25)+
 edge('in','M103 156H175',tex`\varepsilon`,114,126)+
 route('word',186,353,156,'w')+dot(181,156,4)+dot(359,156,4)+
 edge('out','M364 156H435',tex`\varepsilon`,426,126)+
 edge('again','M359 161C359 338 181 338 181 162',tex`\varepsilon`,270,315)
 study('star','08 · Kleene star with empty word and repeated traversals',body,
 [frame('',0),frame('',1,'in'),frame('',2,'word'),frame('',3,'again'),frame('',4,'word'),frame('',5,'out')].map((f,i)=>({...f,at:[[79,191],[181,156],[359,156],[181,156],[359,156],[461,191]][i]})),0,1700)
}
writeFileSync(new URL('05-automata.html',import.meta.url),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>D Draw · Automata</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:8px;background:#090a0b;color:${ink}}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:1220px;margin:auto}
section{position:relative;aspect-ratio:540/346;border-radius:9px;overflow:hidden;background:${bg}}
iframe,pre{position:absolute;inset:0;width:100%;height:100%;margin:0;border:0}
pre{overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:35px 15px 15px;font:12px/1.6 monospace}
button{position:absolute;top:6px;right:6px;color:#b9c9d2;background:${bg};border:none;padding:7px;cursor:pointer;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}
@media(hover:none){button{opacity:1}}@media(max-width:620px){main{grid-template-columns:1fr}}
</style><main>${cards.join('')}</main><script>
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const [frame,pre]=b.parentElement.children
 frame.hidden=!frame.hidden;pre.hidden=!frame.hidden;b.setAttribute('aria-pressed',String(frame.hidden))
}
</script></html>`)
