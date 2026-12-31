const es=true,tr=(_,s)=>s
function networkShell(){
 const root=document.documentElement
 const host=location.protocol!=='file:'
 const mast=$('.mast')
 const prefix=host?'../?lang=es':'D-Draw.html'
 // The installed ZIP places the two documents next to one another.
 if(host||location.pathname.endsWith('/RS1.html')){
  $('.brand').href=prefix+'#home'
  const pages=el('div',mast,null,'pages')
  pages.setAttribute('role','navigation')
  for(const [slug,label] of [['home','Inicio'],['quick-start','Guía rápida'],['reference','Referencia'],['gallery','Galería'],['playground','Editor']])
   el('a',pages,label).href=prefix+'#'+slug
 }
 const actions=el('div',mast,null,'mast-actions')
 function sync(){
  const {theme,colors}=appearance.settings()
  root.style.setProperty('--network-paper',theme==='dark'&&!colors?'#101214':appearance.values().paper)
 }
 sync()
 installSettings(actions,()=>{
  sync()
  compile(mode,mode===3?custom:conventions[mode])
 })
}
function bindSource(card){
 const btn=card.querySelector('header button')
 const code=card.querySelector('.code-face')
 const source=code.querySelector('pre')
 source.tabIndex=0
 source.setAttribute('aria-label','Código fuente')
 icon(btn,'code','Ver código')
 btn.onclick=()=>{
  const shown=card.classList.toggle('code')
  code.hidden=!shown
  card.querySelector('.pic').inert=shown
  btn.setAttribute('aria-expanded',String(shown))
  icon(btn,shown?'picture':'code',shown?'Ver dibujo':'Ver código')
 }
 card.onkeydown=e=>{
  if(e.key==='Escape'&&!code.hidden){
   btn.click()
   btn.focus({preventScroll:true})
  }
 }
}
