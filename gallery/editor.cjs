'use strict'
// Shipped as inert compressed data. Only the trusted Studio build is loaded
// in the worker. Source text crosses postMessage as data.
function serve(){
 self.postMessage({ready:true})
 self.onmessage=async({data:{id,source,format,theme='dark',colors,preview,recover}})=>{
  try{
   if(recover){
    const doc=await globalThis.dd.recover(source)
    self.postMessage({id,doc})
    return
   }
   const {svg,portable,warnings}=await globalThis.dd.compile(source,format,theme,null,colors,preview)
   self.postMessage({id,svg,portable,warnings})
  }catch(error){self.postMessage({id,error:error.message,line:error.diagnostic?.line})}
 }
}
function workerSource(){
 const compiler=require('../sdk/scripts/studio-build.cjs').compiler()
 return require('node:zlib').gzipSync(compiler+'\n;('+serve+')()',{level:9}).toString('base64')
}

// Installed once in the atlas. A card holds only its source until opened.
// Edits stay local to this tab, independently for each interval convention.
function editor({el,tr,appearance,refresh}){
 const drafts=new Map(),pending=new Map()
 let process,serial=0
 function stop(error){
  if(process)process.then(w=>w.terminate(),()=>{})
  process=null
  for(const entry of pending.values()){clearTimeout(entry.timer);entry.reject(error)}
  pending.clear()
 }
 async function start(){
  const bundle=document.getElementById('dd-compiler')
  let compressed
  if(bundle.dataset.url){
   const response=await fetch(bundle.dataset.url)
   if(!response.ok)throw Error('HTTP '+response.status)
   compressed=response.body
  }else{
   const data=atob(bundle.textContent),packed=new Uint8Array(data.length)
   for(let i=0;i<data.length;i++)packed[i]=data.charCodeAt(i)
   compressed=new Blob([packed]).stream()
  }
  const stream=compressed.pipeThrough(new DecompressionStream('gzip'))
  const code=await new Response(stream).arrayBuffer()
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  let w
  try{w=new Worker(url)}catch(e){URL.revokeObjectURL(url);throw e}
  // WebKit can resolve a blob worker asynchronously after construction.
  w.onerror=e=>{
   URL.revokeObjectURL(url)
   stop(Error(e.message||tr('Compiler unavailable','Compilador no disponible')))
  }
  w.onmessage=({data})=>{
   if(data.ready){URL.revokeObjectURL(url);return}
   const job=pending.get(data.id)
   if(!job)return
   clearTimeout(job.timer);pending.delete(data.id)
   if(data.error)job.reject(Object.assign(Error(data.error),{line:data.line}))
   else job.resolve(data)
  }
  return w
 }
 const settings=()=>appearance?.settings()??{theme:'dark',colors:null}
 const paintKey=()=>JSON.stringify(settings())
 async function compile(source,format,preview=false,recover=false){
  const options=settings()
  process??=start().catch(e=>{process=null;throw e})
  const w=await process,id=++serial
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>stop(Error(tr('Compilation timed out','La compilación tardó demasiado'))),30000)
   pending.set(id,{resolve,reject,timer})
   w.postMessage({id,source,format,preview,recover,...options})
  })
 }
 function key(r){return r.id+(r.us?':'+document.getElementById('interval').value:'')}
 function mount(card,panel,pre,bar,original,update){
  const row=card.row
  const edit=el('button',bar,tr('Edit','Editar'),'edit')
  let box,area,apply,undo,saveSVG,experiment
  const v=row.variant
  const alternative=()=>original().replace(v.from,()=>v.to)
  if(v){
   experiment=el('button',panel,null,'experiment')
   panel.insertBefore(experiment,pre)
   experiment.onclick=()=>{
    if(current()?.busy)return
    if(current()?.text===alternative()){
     drafts.delete(key(row))
     update();refresh(key(row))
    }else if(!current()||current().text===original()){
     drafts.set(key(row),{text:alternative()})
     render()
    }
   }
  }
  const status=el('div',panel,null,'message')
  status.setAttribute('role','status')
  const current=()=>drafts.get(key(row))
  function sync(){
   const state=current()
   const text=state?.text??original()
   const stale=state&&text.trim()!==(state.source??original())
   const msg=tr('Draft · preview shows the last compiled source.','Borrador · la imagen muestra la última versión compilada.')
   const empty=tr('Write a drawing to compile it.','Escribe un dibujo para compilarlo.')
   status.textContent=!text.trim()?empty:[stale&&!state.busy?msg:'',state?.message].filter(Boolean).join(' ')
   status.classList.toggle('error',Boolean(state?.error))
   if(v){
    const changed=text===alternative()
    experiment.hidden=text!==original()&&!changed
    experiment.disabled=!!state?.busy
    experiment.textContent=changed?tr('↶ Original','↶ Original'):'↗ '+tr(v.en,v.es)
    experiment.setAttribute('aria-pressed',String(changed))
    if(changed){
     pre.dataset.highlighted='false'
     pre.textContent=text.slice(0,v.at)
     const mark=el('mark',pre,v.to)
     pre.append(text.slice(v.at+v.to.length))
     requestAnimationFrame(()=>{
      if(pre.isConnected&&mark.isConnected&&pre.clientHeight)pre.scrollTop=Math.max(0,mark.getBoundingClientRect().top-pre.getBoundingClientRect().top+pre.scrollTop-48)
     })
    }else showProgram(pre,text)
   }else showProgram(pre,text)
   if(!area)return text
   if(area.value!==text)area.value=text
   const compiled=state?.result&&state.source===text.trim()&&state.paint===paintKey()
   saveSVG.disabled=!compiled
   saveSVG.textContent=state?.result&&!state.result.portable?tr('Plain SVG','SVG plano'):'SVG'
   apply.disabled=!!state?.busy||!text.trim()
   undo.disabled=!state
   return text
  }
  function change(){
   const state=current()||{}
   state.text=area.value
   state.message='';state.error=false
   drafts.set(key(row),state)
   update()
  }
  async function render(){
   const k=key(row)
   const state=current()||{text:area.value}
   if(state.busy)return
   const source=state.text.trim()
   if(!source){area.focus();return}
   if(document.activeElement===apply)area.focus({preventScroll:true})
   state.busy=true;state.message=tr('Compiling…','Compilando…');state.error=false
   drafts.set(k,state)
   update()
   try{
    const paint=paintKey(),result=await compile(source,row.format)
    if(drafts.get(k)!==state)return
    state.result=result;state.source=source;state.paint=paint
    state.message=state.text.trim()===source?result.warnings?.[0]||tr('Compiled locally','Compilado localmente'):''
    refresh(k)
   }catch(error){
    if(state.text.trim()===source){
     state.message=tr('Error · ','Error de compilación · ')+error.message;state.error=true
    }
   }finally{
    state.busy=false
    for(const c of document.querySelectorAll('article.code'))if(key(c.row)===k)c.updateSource()
    if(state.error&&document.activeElement===area)status.scrollIntoView({block:'nearest'})
   }
  }
  function setup(){
   box=el('div',panel,null,'editor')
   area=el('textarea',box)
   area.spellcheck=false;area.autocapitalize='off';area.maxLength=8192
   area.setAttribute('aria-label',tr('Drawing source','Código del dibujo'))
   area.oninput=change
   area.onkeydown=e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();render()}
   }
   const controls=el('div',box,null,'actions')
   apply=el('button',controls,tr('Apply','Aplicar'),'apply')
   apply.title=tr('Compile · Ctrl + Enter','Compilar · Ctrl + Enter')
   apply.onclick=render
   undo=el('button',controls,tr('Restore original','Restaurar original'),'restore')
   undo.onclick=()=>{
    area.focus({preventScroll:true})
    drafts.delete(key(row))
    update();refresh(key(row))
   }
   saveSVG=el('button',controls,'SVG','export')
   saveSVG.title=tr('Download the compiled SVG','Descargar el SVG compilado')
   saveSVG.onclick=()=>{
    const result=current()?.result
    if(!result||saveSVG.disabled)return
    const a=el('a',box)
    const url=URL.createObjectURL(new Blob([result.portable||result.svg],{type:'image/svg+xml'}))
    a.href=url;a.download=row.id+'.svg';a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),2000)
   }
   panel.append(status)
  }
  edit.onclick=()=>{
   if(!box)setup()
   pre.hidden=!pre.hidden
   box.hidden=!pre.hidden
   edit.textContent=pre.hidden?tr('Read','Leer'):tr('Edit','Editar')
   update()
   if(pre.hidden){
    area.focus({preventScroll:true})
    panel.scrollTop=0
   }
  }
  return sync
 }
 return {mount,key,compile,recover:async text=>(await compile(text,null,false,true)).doc,source:r=>drafts.get(key(r))?.source,text:r=>drafts.get(key(r))?.text,
  svg(r){const item=drafts.get(key(r));return item&&item.paint===paintKey()?item.result?.svg:undefined}}
}
module.exports={workerSource,editor}
