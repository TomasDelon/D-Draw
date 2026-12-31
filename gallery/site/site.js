// Routes also work in the single-file distribution. Old illustration links
// are durable URLs, including entries folded under an alternate view.
function createWebsite(){
 const root=document.documentElement
 const main=$('main'),galleryTitle=$('body>header'),filters=$('body>nav')
 const full=landing!=='collection',hosted=$('#dd-compiler').hasAttribute('data-url')
 const repo='https://github.com/TomasDelon/D-Draw'
 const pages={home:tr('Home','Inicio'),'quick-start':tr('Quick start','Guía rápida'),reference:tr('Reference','Referencia'),gallery:tr('Gallery','Galería'),playground:tr('Playground','Editor')}
 // The small hosted companions link back to the full site. A named offline
 // study collection can travel independently of it.
 const onlineExtras=!full&&/^https?:$/.test(location.protocol)
 const hostPath='./?lang='+(es?'es':'en')
 // Reuse the gallery's compiled drawings and editable sources. Only the
 // selected cover gets a player, and it keeps playing until the reader moves on.
 const demos=[...featuredExperiments.map(id=>byId.get(id)).filter(Boolean),...rows.filter(r=>r.id.startsWith('visual-'))]
 let demo=0,current=null,view='',transfer
 root.classList.add('website')
 function link(parent,href,title,cls,glyph){
  const a=el('a',parent,title,cls)
  a.href=href
  if(glyph){
   const mark=el('span',a)
   icon(mark,glyph,title)
   mark.setAttribute('aria-hidden','true')
   mark.removeAttribute('title')
  }
  return a
 }
 const mast=el('div',document.body,null,'mast')
 const skip=link(mast,'#content',tr('Skip to content','Ir al contenido'),'skip')
 skip.onclick=e=>{e.preventDefault();main.focus()}
 main.tabIndex=-1;main.id='content'
 document.body.prepend(mast)
 const brand=link(mast,full?'#home':onlineExtras?hostPath+'#home':'#gallery',null,'brand')
 el('span',brand,'Ð');brand.append('-Draw')
 brand.setAttribute('aria-label','Ð-Draw')
 const navigation=el('div',mast,null,'pages')
 navigation.setAttribute('role','navigation')
 navigation.setAttribute('aria-label',tr('Main','Principal'))
 for(const [key,title] of Object.entries(pages)){
  const external=!full&&!['gallery','playground'].includes(key)
  if(external&&!onlineExtras)continue
  link(navigation,(external?hostPath:'')+'#'+key,title).dataset.page=key
 }
 const actions=el('div',mast,null,'mast-actions')
 const github=link(actions,repo,null,'github')
 github.setAttribute('aria-label','GitHub')
 github.title='GitHub'
 github.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .8a11.5 11.5 0 0 0-3.64 22.41c.57.1.78-.25.78-.55v-2.15c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.11 3.05a4.46 4.46 0 0 1 1.19 3.1c0 4.42-2.7 5.4-5.27 5.69.42.36.78 1.06.78 2.14v3.15c0 .31.21.66.79.55A11.5 11.5 0 0 0 12 .8"/></svg>'
 installSettings(actions,reason=>{
  if(reason==='colors')repaint()
  current?.update?.(reason)
 })
 galleryTitle.querySelector('h1').textContent=latestOnly&&rows.every(r=>r.id.startsWith('tl-'))?tr('Formal languages','Lenguajes formales'):latestOnly?tr('Latest drawings','Novedades'):pages.gallery
 const compact=matchMedia('(max-width: 700px)')
 function hint(){
  search.placeholder=compact.matches?tr('Search','Buscar'):tr('Search drawings or code','Buscar dibujos o código')
 }
 hint()
 compact.addEventListener('change',hint)
 filters.querySelector('#interval').title=$('#interval').getAttribute('aria-label')
 for(const opt of $('#interval').options)opt.textContent=opt.value==='fr'?']a, b[':'(a, b)'
 const footer=el('footer',document.body)
 const credit=el('div',footer,tr('Lead developer ','Desarrollador principal '))
 link(credit,'https://github.com/TomasDelon','Tomás Delon')
 const links=el('div',footer,null,'foot-links')
 if(onlineExtras)link(links,hostPath+'#gallery',tr('Full gallery','Galería completa'))
 if(hosted){
  link(links,'rs1/',tr('Networks','Redes'))
  link(links,'tl.html',tr('Formal languages','Lenguajes formales'))
 }
 if(hosted)link(links,'offline.zip',tr('Offline edition','Versión sin conexión'),'','download')
 link(links,repo+'/blob/HEAD/LICENSE',tr('MIT license','Licencia MIT'))
 link(links,repo,'GitHub','','external')

 function home(){
  const hero=el('section',main,null,'hero')
  const intro=el('div',hero,null,'intro')
  link(intro,repo,tr('Open source · MIT','Código abierto · MIT'),'eyebrow')
  const heading=el('h1',intro,tr('Science, ','Ciencia '))
  el('em',heading,tr('drawn in code.','en código.'))
  el('p',intro,tr('A minimalist programming language for creating interactive and animated scientific illustrations in SVG.','Un lenguaje de programación minimalista para crear ilustraciones científicas interactivas y animadas en SVG.'))
  const buttons=el('div',intro,null,'cta')
  link(buttons,'#quick-start',tr('Get started','Empezar'),'solid','next')
  link(buttons,'#playground',pages.playground,'secondary','code')
  const demoArea=el('div',hero,null,'display')
  const frame=el('div',demoArea,null,'display-frame')
  const pager=el('div',demoArea,null,'pager')
  const prev=el('button',pager)
  const caption=el('div',pager)
  caption.setAttribute('aria-live','polite')
  const next=el('button',pager)
  icon(prev,'back',tr('Previous drawing','Dibujo anterior'))
  icon(next,'next',tr('Next drawing','Dibujo siguiente'))
  function change(by){
   if(frame.firstChild)releaseCard(frame.firstChild)
   frame.replaceChildren();caption.replaceChildren()
   demo=(demo+by+demos.length)%demos.length
   const r=demos[demo]
   tile(r,frame)
   el('small',caption,'FIG. '+String(demo+1).padStart(2,'0'))
   el('span',caption,titleOf(r))
  }
  prev.onclick=()=>change(-1);next.onclick=()=>change(1)
  change(0)
  const more=el('section',main,null,'more')
  const title=el('div',more,null,'more-heading')
  el('h2',title,tr('From the gallery','De la galería'))
  link(title,'#gallery',tr('View gallery','Ver galería'),'','next')
  const grid=el('div',more,null,'grid')
  for(const id of ['scene-disk','scene-drop','scene-lorenz'])tile(byId.get(id),grid)
 }
 function route(){
  const hash=location.hash.slice(1)
  const [page,id]=hash.split('/')
  const destination=Object.hasOwn(pages,page)?page:hash?'gallery':landing
  view=!full&&destination!=='playground'?'gallery':destination
  if(view==='home'&&!demos.length)view='gallery'
  current?.dispose?.()
  current=null
  clearView()
  root.classList.remove('curated')
  root.dataset.view=view
  galleryTitle.hidden=filters.hidden=view!=='gallery'
  for(const item of navigation.children){
   if(item.dataset.page===view)item.setAttribute('aria-current','page')
   else item.removeAttribute('aria-current')
  }
  document.title=(view==='gallery'?galleryTitle.querySelector('h1').textContent+' · Ð-Draw':view==='home'?'Ð-Draw · '+tr('Scientific illustrations in code','Ilustraciones científicas con código'):pages[view]+' · Ð-Draw')
  window.scrollTo(0,0)
  if(view==='home')home()
  else if(view==='gallery'){
   const target=byId.has(hash)
   edition=latestOnly?'latest':target||hash==='all'?'all':hash==='lab'?'lab':hash==='latest'&&latest.length?'latest':'selection'
   if(!featured.length&&edition==='selection')edition='all'
   search.value='';$('#section').value='';mode=''
   filter()
   if(target)locate()
  }else if(view==='playground'){
   current=playground(main,id,transfer,link)
   transfer=null
  }else current=lessons(main,view,id,link,repo)
 }
 return {route,transfer(row,source){transfer={row,source}}}
}
