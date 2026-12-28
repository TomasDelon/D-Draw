'use strict'

// Retain the original walk and its edge IDs. A cursor counts consumed
// symbols, independently of how many silent moves lead to a configuration.
function prepare(walk){
 walk.algorithm??=walk.vertices?'run':'nfa'
 const input=[...walk.word]
 if(input.includes('ε'))throw TypeError('Use an empty word for ε in a trace')
 if(walk.vertices)walk.steps=walk.vertices.map((id,i)=>({
  states:[id],edges:i?[walk.edges[i-1]]:[]
 }))
 let cursor=0
 for(const [i,step] of walk.steps.entries()){
  step.cursor??=cursor+(i&&!step.closure?1:0)
  step.symbol=!i||step.kind==='delay'||step.kind==='blocked'?null:step.cursor===cursor?'ε':input[cursor]
  cursor=step.cursor
 }
 walk.steps.at(-1).stop??=walk.accepted?'accept':'reject'
}

// Keep the initial arrow inside the frame and reserve independent margins
// above and below the states for loops and their labels.
function layout(spec,radius,pitches,rows,scale){
 const loops=spec.edges.filter(e=>e.from===e.to)
 const multipleAutoLoops=loops.some(e=>!e.side&&loops.some(f=>e!==f&&e.from===f.from))
 const lateral=multipleAutoLoops||loops.some(e=>e.side==='left'||e.side==='right')
 const reserve=multipleAutoLoops||spec.annotations||spec.edges.some(e=>Math.abs(e.bend)>35)
 const margin=side=>radius+(reserve||loops.some(e=>(e.side||'top')===side)?64:32)
 // Keep long update labels on the axis of their loops. Reserve enough
 // space between neighboring loops as well as at the outside margins.
 const widths=spec.layers.map(()=>({top:0,bottom:0}))
 for(const edge of loops){
  if(edge.pin||edge.side==='left'||edge.side==='right')continue
  const side=edge.side||'top'
  const column=widths[spec.layers.findIndex(layer=>layer.includes(edge.from))]
  const half=require('./typeset.cjs')(edge.tex||edge.label).width*9*scale
  column[side]=Math.max(column[side],Math.ceil(half))
 }
 const offsets=[0]
 for(let i=1;i<widths.length;i++){
  let x=offsets[i-1]+pitches[i-1]
  if(rows===1)for(const side of ['top','bottom'])if(widths[i][side]){
   for(let j=0;j<i;j++)if(widths[j][side])
    x=Math.max(x,offsets[j]+widths[j][side]+widths[i][side]+12)
  }
  offsets.push(x)
 }
 const span=offsets.at(-1)
 const numeric=['timed','counter'].includes(spec.walk.algorithm)
 const baseWidth=Math.ceil(Math.max((numeric?324:262)*scale,2*(radius+(lateral?66:44))+span))
 const origin=(baseWidth-span)/2+(lateral?0:16)
 let before=0,after=0
 widths.forEach(({top,bottom},i)=>{
  const x=origin+offsets[i],room=Math.max(top,bottom)+16
  before=Math.max(before,Math.ceil(room-x))
  after=Math.max(after,Math.ceil(room+x-baseWidth))
 })
 const width=baseWidth+before+after,left=origin+before
 const top=margin('top'),space=(rows-1)*(radius*2+52)
 const positions=new Map()
 spec.layers.forEach((layer,i)=>layer.forEach((id,j)=>{
  positions.set(id,[left+offsets[i],top+(layer.length===1?space/2:space*j/(layer.length-1))])
 }))
 // On a fork, try mirrored label positions before looking for extra room.
 function outward({from,to}){
  const [x,y]=positions.get(from),[u,v]=positions.get(to)
  return (u-x)*(y+v-2*top-space)<0
 }
 return {width,height:top+space+margin('bottom'),positions,outward}
}

// MathJax emits stand-alone paths. A long word repeats the same outlines
// across frames. Keep one local copy of each identical glyph in this SVG.
function shareGlyphs(svg,id){
 const definitions=new Map()
 const body=svg.replace(/<path data-c="[0-9A-F]+" d="[^"]+"><\/path>/g,path=>{
  if(!definitions.has(path))definitions.set(path,id+'-glyph-'+definitions.size)
  return '<use href="#'+definitions.get(path)+'"/>'
 })
 const defs=[...definitions].map(([path,id])=>'<g id="'+id+'">'+path+'</g>').join('')
 return body.replace('</title>',()=>'</title><defs>'+defs+'</defs>')
}

function panel(spec,nodes,framed,width,height,colors,scale){
 const {walk,id}=spec
 const math=require('./typeset.cjs')
 const names=new Map(nodes.map(n=>[n.id,n.label]))
 const {ink,muted}=colors
 const {steps}=walk
 const size=20*scale
 const literal=s=>s==='_'?'\\_':s
 const input=['ε',...[...walk.word].map((s,i)=>walk.times?'('+literal(s)+','+walk.times[i]+')':s)]
 // Each input glyph jumps to the end of that prefix, including closure.
 // Use independent hit areas so the hollow space around a glyph also works.
 const prefix=[]
 steps.forEach((s,i)=>{
  if(s.kind==='delay')return
  prefix[s.cursor+(s.kind==='blocked'?1:0)]=i
 })
 const cell=Math.ceil(Math.max(28*scale,...input.map(s=>math(literal(s)).width*size+8)))
 const pitch=walk.times?Math.ceil(size*1.6):cell
 const columns=Math.max(1,Math.floor((width-24)/cell))
 const rows=Math.ceil(input.length/columns)
 function at(i){
  const row=Math.floor(i/columns),count=Math.min(columns,input.length-row*columns)
  return [width/2+(i%columns-(count-1)/2)*cell,height+row*pitch+pitch/2]
 }
 let strip=''
 if(input.length>1&&columns>1){
  const [x,y]=at(0)
  strip+='<path d="M'+(x+cell/2)+' '+(y-pitch*.3)+'v'+pitch*.6+'" fill="none" stroke="'+muted+'" opacity=".5"/>'
 }
 input.forEach((s,i)=>{
  const [x,y]=at(i)
  // A machine may halt before it reaches this input position.
  const target=prefix[i]??steps.length-1
  strip+='<g data-prefix="'+i+'" data-part="'+target+'" style="cursor:pointer">'+
    '<rect x="'+(x-cell/2)+'" y="'+(y-pitch/2)+'" width="'+cell+'" height="'+pitch+'" fill="transparent"/>'+
    math(literal(s)).draw([x,y],size,muted)+'</g>'
 })
 const baseline=height+rows*pitch+32*scale
 const total=Math.ceil(baseline+30*scale)
 framed=framed.replace('<svg ','<svg id="'+id+'-trace" ')
  .replace('viewBox="0 0 '+width+' '+height+'"','viewBox="0 0 '+width+' '+total+'"')
  .replace('<rect width="'+width+'" height="'+height+'"','<rect width="'+width+'" height="'+total+'"')
  .replace('</svg>',()=>strip+'</svg>')

 // Keep the source configuration, read symbol and destination on one
 // baseline. Truncate only the displayed tail, never the recorded memory.
 const label=id=>'{'+names.get(id)+'}'
 const room=(width-82*scale)/2
 function configuration(step){
  if(step.kind==='blocked')return math('∅')
  if(step.clock!==undefined||step.counter!==undefined){
   const memory=step.clock!==undefined?'x='+step.clock:'n='+step.counter
   return math('('+label(step.states[0])+','+memory+')')
  }
  if(walk.vertices)return math(label(step.states[0]))
  const stack=step.stack!==undefined
  if(!stack&&!step.states.length)return math('∅')
  const values=stack?[...step.stack].map(literal):nodes.filter(n=>step.states.includes(n.id)).map(n=>label(n.id))
  const format=list=>stack?'('+label(step.states[0])+','+(list.join('')||'ε')+')':'\\{'+list.join(',')+'\\}'
  function fit(list,force=false){
   const src=format(list)
   if(src.length>240)return
   const glyph=math(src)
   if(force||glyph.width*size<=room)return glyph
  }
  // Prefer an exact stack such as A^{12}Z over an ambiguous AAAAA...
  const full=values.length<=12&&fit(values,values.length<=1)
  if(full)return full
  if(stack&&values.length){
   const runs=step.stack.match(/(.)\1*/g)
   const compact=runs.length<=12&&fit(runs.map(run=>literal(run[0])+(run.length>1?'^{'+run.length+'}':'')))
   if(compact)return compact
  }
  for(let n=Math.min(values.length-1,10);n>=0;n--){
   const abbreviated=fit([...values.slice(0,n),'\\ldots'],n<=1)
   if(abbreviated)return abbreviated
  }
  throw RangeError('Shorten state labels for trace()')
 }
 const configs=steps.map(configuration)
 const status={accept:'\\checkmark',reject:'\\times',limit:'\\ldots',cycle:'\\circlearrowleft'}
 function marker(i){
  const step=steps[i],{cursor,symbol,stop}=step
  const [x,y]=at(cursor)
  let marks=math(literal(input[cursor])).draw([x,y],size,ink)
  const underline=walk.times&&!cursor?size*.85:cell*.6
  marks+='<path d="M'+(x-underline/2)+' '+(y+pitch*.4)+'h'+underline+'" fill="none" stroke="'+ink+'" stroke-width="'+1.8*scale+'" stroke-linecap="round"/>'
  if(step.kind==='blocked'){
   const [u,v]=at(cursor+1)
   const half=math(literal(input[cursor+1])).width*size/2+2
   marks+='<path data-blocked="'+(cursor+1)+'" d="M'+(u-half)+' '+(v+size*.36)+'L'+(u+half)+' '+(v-size*.36)+'" fill="none" stroke="'+ink+'" stroke-width="'+1.4*scale+'"/>'
  }
  const event=step.elapsed?'+'+step.elapsed:step.closure?'ε^{*}':literal(step.attempt??symbol)
  const from=configs[i-1],to=configs[i]
  const gap=step.elapsed?Math.max(2.8,math(event).width*.83+.8):2.8
  const span=i?from.width+gap+to.width:to.width
  const em=Math.min(size,(width-70*scale)/span,28*scale/Math.max(from?.height||0,to.height))
  const left=(width-span*em)/2
  if(i){
   const center=left+(from.width+gap/2)*em
   marks+=from.draw([left+from.width*em/2,baseline],em,muted)
   marks+=math('\\longrightarrow').draw([center,baseline],em,ink)
   marks+=math(event).draw([center,baseline-em*.76],em*.83,ink)
  }
  marks+=to.draw([width-left-to.width*em/2,baseline],em,ink)
  if(stop)marks+=math(status[stop]).draw([width-left+20*scale,baseline],size,ink)
  const memory=step.clock!==undefined?' data-clock="'+step.clock+'" data-instant="'+step.time+'"':
   step.counter!==undefined?' data-counter="'+step.counter+'"':''
  return '<g data-cursor="'+cursor+'" data-stop="'+(stop||'')+'"'+memory+'>'+marks+'</g>'
 }
 return {framed,marker}
}
module.exports={prepare,layout,panel,shareGlyphs}
