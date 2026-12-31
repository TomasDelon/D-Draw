// The same controls configure every view, including exported drawings.
function installSettings(actions,changed){
 const a=appearance,details=$('details'),summary=$('summary')
 const modeToggle=el('button',actions,null,'mode-toggle')
 actions.append(details)
 details.className='preferences'
 const zoom=$('#min-zoom'),interval=$('#interval')
 const labelsByRole=Object.entries(labels).map(([role,label],i)=>[role,es?spanishLabels[i]:label])
 const panel=el('div',details,null,'preferences-panel')
 details.replaceChildren(summary,panel)
 summary.setAttribute('aria-label',tr('Visual settings','Ajustes visuales'))
 const heading=el('div',panel,null,'setting-row')
 el('strong',heading,tr('Appearance','Apariencia'))
 const languageToggle=el('a',heading,es?'English':'Español')
 languageToggle.hreflang=es?'en':'es'
 function languageLink(){
  const url=new URL(location.href)
  url.searchParams.set('lang',languageToggle.hreflang)
  languageToggle.href=url
 }
 if(interval){languageLink();window.addEventListener('hashchange',languageLink)}
 else languageToggle.remove()
 const modes=el('div',panel,null,'display-modes')
 for(const mode of ['dark','light']){
  const b=el('button',modes,mode==='dark'?tr('Dark','Oscuro'):tr('Light','Claro'))
  b.dataset.modeName=mode
  const mark=el('span',b)
  icon(mark,mode==='dark'?'moon':'sun',b.textContent)
  b.prepend(mark)
  b.onclick=()=>apply(a.name,mode)
 }
 const paletteTitle=el('div',panel,null,'setting-row')
 el('strong',paletteTitle,tr('Palette','Paleta'))
 const reset=el('button',paletteTitle,tr('Reset colors','Restaurar colores'))
 reset.onclick=()=>apply(a.name,a.mode,null)
 const palettes=el('div',panel,null,'presets')
 const colors=el('div',panel,null,'roles')
 const status=el('p',panel,null,'setting-status')
 status.setAttribute('role','status')
 for(const name of a.names){
  const btn=el('button',palettes,name)
  btn.dataset.preset=name
  btn.onclick=()=>apply(name,a.mode)
 }
 if(zoom&&interval){
  const prefs=el('div',panel,null,'render-settings')
  const minRow=el('label',prefs,tr('Minimum zoom','Zoom mínimo'),'setting-row')
  minRow.append(zoom)
  const intRow=el('label',prefs,tr('Intervals','Intervalos'),'setting-row')
  // The gallery keeps its interval selector immediately accessible too.
  const notation=interval.cloneNode(true)
  notation.removeAttribute('id')
  intRow.append(notation)
  notation.onchange=()=>{
   interval.value=notation.value
   interval.dispatchEvent(new Event('change'))
  }
  for(const field of [zoom,interval]){
   const key='dd-'+field.id
   try{
    const saved=localStorage.getItem(key)
    if(Array.from(field.options).some(opt=>opt.value===saved))field.value=saved
   }catch{}
   field.addEventListener('change',()=>{
    try{localStorage.setItem(key,field.value)}catch{}
    notation.value=interval.value
    changed(field.id)
   })
  }
  notation.value=interval.value
 }
 function swatches(parent,c){
  const row=el('span',parent,null,'swatches')
  for(const name of ['primary','secondary','tertiary','quaternary'])el('i',row).style.background=c[name]
  return row
 }
 function inputs(){
  if(!details.open){colors.replaceChildren();return}
  if(!colors.childElementCount)for(const [role,label] of labelsByRole){
   const line=el('label',colors)
   const f=el('input',line)
   f.type='color';f.dataset.role=role
   f.setAttribute('aria-label',label)
   el('span',line,label)
   f.onchange=()=>apply(a.name,a.mode,{[role]:f.value})
  }
  for(const field of colors.querySelectorAll('input')){
   field.value=a.values()[field.dataset.role]
   field.title=field.value
  }
 }
 function update(){
  const dark=a.mode==='dark'
  icon(modeToggle,dark?'sun':'moon',dark?tr('Use light mode','Usar modo claro'):tr('Use dark mode','Usar modo oscuro'))
  summary.replaceChildren()
  swatches(summary,a.values())
  const caret=el('span',summary)
  icon(caret,'down',summary.getAttribute('aria-label'))
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.modeName===a.mode))
  for(const b of palettes.children){
   const name=b.dataset.preset
   b.setAttribute('aria-pressed',String(name===a.name))
   b.textContent=name
   swatches(b,a.values(name))
  }
  inputs()
 }
 function apply(name,mode,change){
  const key=JSON.stringify(a.settings())
  status.textContent=a.update(name,mode,change)?'':tr('Keep ink and paper at least 4.5:1 apart in contrast.','Mantén un contraste mínimo de 4,5:1 entre tinta y fondo.')
  update()
  if(key!==JSON.stringify(a.settings()))changed('colors')
 }
 modeToggle.onclick=()=>apply(a.name,a.mode==='dark'?'light':'dark')
 details.addEventListener('toggle',inputs)
 document.addEventListener('pointerdown',e=>{if(!details.contains(e.target))details.open=false})
 document.addEventListener('focusin',e=>{if(!details.contains(e.target))details.open=false})
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&details.open){details.open=false;summary.focus({preventScroll:true})}
 })
 window.addEventListener('hashchange',()=>{details.open=false})
 update()
}
