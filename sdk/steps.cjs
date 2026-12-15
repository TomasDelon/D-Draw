// An invariant drawing with discrete, selectable SVG overlays.
function control(){
 const root=document.currentScript.ownerSVGElement
 const steps=root.querySelectorAll('[data-step]')
 let current=0,timer,down
 function show(i){
  steps[current].setAttribute('display','none')
  current=(i+steps.length)%steps.length
  steps[current].setAttribute('display','inline')
 }
 function stop(){clearInterval(timer);timer=null}
 root.addEventListener('keydown',e=>{
  if(e.key===' '){
   if(timer)stop();else timer=setInterval(()=>show(current+1),800)
  }else if(['ArrowRight','ArrowLeft','Home'].includes(e.key)){
   stop();show(e.key==='Home'?0:current+(e.key==='ArrowRight'?1:-1))
  }else return
  e.preventDefault()
 })
 root.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
 root.addEventListener('click',e=>{
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4||!e.target.closest('[id]'))return
  const part=e.target.closest('[data-part]')
  stop();show(part?Number(part.getAttribute('data-part')):current+1)
 })
}
module.exports=function steps(svg,frames,format,step){
 const live=format==='interactive-svg',motion=format==='animated-svg'
 if(!live&&!motion)return svg.replace('</svg>',()=>'<g data-step="'+step+'">'+frames[step]+'</g></svg>')
 const body=frames.map((frame,i)=>{
  const changes=[0,...i?[i]:[],...i+1<frames.length?[i+1]:[],frames.length]
  const animation=motion?'<animate attributeName="display" calcMode="discrete" dur="'+frames.length*.8+'s" repeatCount="indefinite" values="'+changes.map(k=>k%frames.length===i?'inline':'none').join(';')+'" keyTimes="'+changes.map(k=>k/frames.length).join(';')+'"/>':''
  return '<g pointer-events="none" data-step="'+i+'" display="'+(i?'none':'inline')+'">'+animation+frame+'</g>'
 }).join('')
 return svg.replace('role="img"',live?'role="group" tabindex="0"':'role="img"')
  .replace('</svg>',()=>body+(live?'<script><![CDATA[;('+control+')()]]></script>':'')+'</svg>')
}
