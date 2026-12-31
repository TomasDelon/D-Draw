// Documents live in this tab. The only persisted data is the visual settings.
// Source is never inserted as HTML. Only compiler output can enter a frame.
const playgroundFiles=new Map()
function playground(main,id,incoming,link){
 const fallback=byId.get('visual-orbit')||rows[0]
 const row=byId.get(id)||fallback
 const starter=()=>originalSource(row)
 let fileKey=workbench.key(row)
 let ticket=0,url=null,result=null,drawing=null,disposed=false
 const heading=el('div',main,null,'page-heading play-title')
 el('h1',heading,tr('Playground','Editor'))
 const fileTools=el('div',heading,null,'file-tools')
 const picker=el('select',fileTools)
 picker.setAttribute('aria-label',tr('Example','Ejemplo'))
 const favorites=['visual-orbit','visual-weave','triangle-altitude','machine-01','scene-membrane','lab-critical-angle','studio-torus','scene-lorenz','scene-press']
 for(const name of new Set([row.id,...favorites])){
  const example=byId.get(name)
  if(example)el('option',picker,titleOf(example)).value=name
 }
 picker.value=row.id
 picker.onchange=()=>{location.hash='playground/'+picker.value}
 const open=el('button',fileTools,tr('Open file','Abrir archivo'),'secondary')
 const upload=el('input',fileTools)
 upload.type='file';upload.hidden=true
 upload.accept='.dd,.svg'
 open.onclick=()=>upload.click()
 const split=el('div',main,null,'workspace')
 const left=el('div',split,null,'pane')
 const header=el('div',left,null,'pane-heading')
 const name=el('strong',header)
 const run=el('button',header,tr('Run','Ejecutar'),'solid run')
 const play=el('span',run)
 icon(play,'play','');play.setAttribute('aria-hidden','true');run.prepend(play)
 run.title=tr('Run · Ctrl + Enter / Cmd + Enter','Ejecutar · Ctrl + Intro / Cmd + Intro')
 run.setAttribute('aria-keyshortcuts','Control+Enter Meta+Enter')
 const code=el('div',left,null,'writing')
 const gutter=el('div',code,null,'numbers')
 const colorLayer=el('pre',code,null,'mirror')
 gutter.setAttribute('aria-hidden','true')
 colorLayer.setAttribute('aria-hidden','true')
 const area=el('textarea',code)
 area.wrap='off';area.maxLength=8192;area.autocapitalize='off';area.spellcheck=false
 area.setAttribute('autocorrect','off')
 area.setAttribute('aria-label',tr('Source code','Código fuente'))
 const edits=el('div',left,null,'pane-actions')
 const reset=el('button',edits,tr('Reset','Restaurar'),'reset')
 const copy=el('button',edits,tr('Copy','Copiar'),'copy')
 const save=el('button',edits,tr('Save .dd','Guardar .dd'),'download-dd')
 const right=el('div',split,null,'pane')
 const keyline=el('div',right,null,'pane-heading')
 el('strong',keyline,tr('Preview','Vista previa'))
 const format=el('select',keyline)
 format.setAttribute('aria-label',tr('SVG format','Formato SVG'))
 for(const [key,value] of Object.entries(modes))if(key){
  const singular={'interactive-svg':tr('Interactive','Interactivo'),'animated-svg':tr('Animated','Animado'),'static-svg':tr('Static','Estático')}
  el('option',format,singular[key]||value).value=key
 }
 const canvas=el('div',right,null,'canvas')
 const out=el('div',right,null,'pane-actions')
 const status=el('div',out,null,'play-status')
 status.setAttribute('role','status')
 const download=el('button',out,'SVG','download-svg')
 const foot=el('div',main,null,'workspace-guide')
 el('span',foot,tr('Ctrl + Enter / Cmd + Enter to run. Your code stays in this tab.','Ctrl + Intro / Cmd + Intro para ejecutar. El código se queda en esta pestaña.'))
 if(landing!=='collection')link(foot,'#reference',tr('Language reference','Referencia del lenguaje'),'','next')

 function getFile(incoming){
  const raw=starter()
  const file=playgroundFiles.get(fileKey)
  if(incoming?.row===row){
   if(!file||file.text===incoming.source||file.text===file.base)
    return {text:incoming.source,base:raw,format:row.format,filename:row.id}
   // A previous unsaved editor buffer wins over opening the stock example.
   if(incoming.source!==raw&&incoming.source!==file.text)file.incoming=incoming.source
  }
  if(file)return file
  return {text:workbench.text(row)??raw,base:raw,format:row.format,filename:row.id}
 }
 let file,alternative
 function restore(selection){
  fileKey=workbench.key(row)
  const saved=getFile(selection)
  if(saved.text===saved.base)saved.text=starter()
  saved.base=starter()
  set(saved)
 }
 function sync(){
  colorLayer.scrollTop=gutter.scrollTop=area.scrollTop
  colorLayer.scrollLeft=area.scrollLeft
 }
 function paint(){
  showProgram(colorLayer,area.value)
  const count=area.value.split('\n').length
  if(gutter.childElementCount!==count){
   gutter.replaceChildren()
   for(let i=1;i<=count;i++)el('span',gutter,String(i))
  }
  sync()
  save.disabled=copy.disabled=run.disabled=!area.value.trim()
  reset.disabled=area.value===starter()&&format.value===row.format
 }
 function record(){
  file.text=area.value;file.format=format.value
  playgroundFiles.set(fileKey,file)
 }
 function note(text,error=false){
  status.textContent=text
  status.title=text
  status.classList.toggle('error',error)
 }
 function change(){
  ticket++
  record();paint()
  gutter.querySelector('.bad')?.classList.remove('bad')
  download.disabled=!result||result.source!==file.text.trim()||file.format!==result.format||result.key!==JSON.stringify(appearance.settings())
  note(download.disabled?tr('Run to update','Ejecuta para actualizar'):tr('Compiled locally','Compilado localmente'))
 }
 function set(next){
  file=next
  alternative?.remove()
  if(file.incoming){
   alternative=el('button',edits,tr('Use gallery edit','Usar edición de la galería'))
   alternative.onclick=()=>set({text:file.incoming,base:starter(),format:row.format,filename:row.id})
  }
  name.textContent=file.filename+'.dd'
  name.title=name.textContent
  format.value=file.format
  area.value=file.text
  area.scrollTop=area.scrollLeft=0
  change()
  render()
 }
 function fail(error){
  if(error.line>0)gutter.children[error.line-1]?.classList.add('bad')
  note(error.message,true)
 }
 async function render(){
  const source=area.value.trim(),type=format.value
  if(!source)return
  const serial=++ticket,key=JSON.stringify(appearance.settings())
  download.disabled=run.disabled=true
  gutter.querySelector('.bad')?.classList.remove('bad')
  note(tr('Compiling…','Compilando…'))
  try{
   const next=await workbench.compile(source,type)
   if(disposed||serial!==ticket)return
   const blob=await vector(next.svg,new AbortController().signal)
   if(disposed||serial!==ticket)return
   const target=URL.createObjectURL(blob)
   const frame=document.createElement('iframe')
   frame.title=tr('Compiled drawing','Dibujo compilado')
   frame.setAttribute('sandbox','allow-scripts')
   frame.src=target
   canvas.replaceChildren(frame)
   if(url)URL.revokeObjectURL(url)
   url=target
   drawing=frame
   result={...next,key,source,format:type}
   note(next.warnings?.[0]||tr('Compiled locally','Compilado localmente'))
   download.textContent=next.portable?tr('Save SVG','Guardar SVG'):tr('Plain SVG','SVG plano')
   download.disabled=false
  }catch(error){if(!disposed&&serial===ticket)fail(error)}
  finally{if(!disposed&&serial===ticket)run.disabled=false}
 }
 function saveAs(text,type,extension){
  const target=URL.createObjectURL(new Blob([text],{type}))
  const a=el('a',main)
  a.href=target;a.download=file.filename+extension;a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(target),3000)
 }
 area.oninput=change
 area.onscroll=sync
 area.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();if(!run.disabled)render()}
 }
 reset.onclick=()=>set({text:starter(),base:starter(),filename:row.id,format:row.format})
 save.onclick=()=>saveAs(file.text.trimEnd()+'\n','text/plain;charset=utf-8','.dd')
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(file.text);copy.textContent=tr('Copied','Copiado')}
  catch{
   area.select()
   copy.textContent=document.execCommand('copy')?tr('Copied','Copiado'):tr('Selected','Seleccionado')
  }
  setTimeout(()=>copy.textContent=tr('Copy','Copiar'),1500)
 }
 download.onclick=()=>{if(result&&!download.disabled)saveAs(result.portable||result.svg,'image/svg+xml','.svg')}
 run.onclick=render
 format.onchange=()=>{change();render()}
 upload.onchange=async()=>{
  const selected=upload.files[0]
  if(!selected)return
  upload.value=''
  const serial=++ticket
  try{
   const svg=/\.svg$/i.test(selected.name)
   if(selected.size>(svg?6*1024*1024:32768))throw Error(tr('File too large','Archivo demasiado grande'))
   const text=await selected.text()
   const doc=svg?await workbench.recover(text):{input:text.trim(),format:format.value}
   if(disposed||serial!==ticket)return
   if(!doc.input||doc.input.length>area.maxLength)throw Error(tr('Expected 1 to 8192 source characters','Se necesitan entre 1 y 8192 caracteres de código'))
   set({text:doc.input,base:starter(),format:doc.format,filename:selected.name.replace(/\.(dd|svg)$/i,'')})
  }catch(error){if(!disposed&&serial===ticket){run.disabled=false;fail(error)}}
 }
 function update(reason){
  // The two interval conventions are distinct programs. Each one owns its
  // own draft even when switching conventions without leaving the editor.
  if(reason==='interval'){
   if(row.us&&fileKey!==workbench.key(row))restore()
   return
  }
  if(reason==='min-zoom'&&format.value!=='interactive-svg')return
  const base=starter()
  // Explicit edits always take precedence over a new preview preference.
  if(file.text===file.base){area.value=base;file.text=base;paint()}
  file.base=base
  render()
 }
 restore(incoming)
 const size=new ResizeObserver(sync)
 size.observe(area)
 return {update,dispose(){
  disposed=true
  size.disconnect()
  drawing?.remove()
  if(url)URL.revokeObjectURL(url)
 }}
}
