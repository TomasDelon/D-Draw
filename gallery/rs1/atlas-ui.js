function mountAtlas(){
 const {groups,topics}=catalog
 const menu=document.querySelector('#family'),search=document.querySelector('#find')
 const next=document.querySelector('#next'),prev=document.querySelector('#prev')
 const active=new Map()
 const revised=[22,19,7,88]
 const reports=new WeakMap()
 window.addEventListener('message',e=>reports.get(e.source)?.(e.data?.nextCase))
 // Only mirror the selected preset into the host. The exported SVG owns all
 // state transitions and runs without this observer.
 function reportCase(){
  const target=document.querySelector('[data-action]')
  if(!target)return
  new MutationObserver(()=>parent.postMessage({nextCase:Number(target.getAttribute('data-next'))},'*'))
   .observe(target,{attributes:true,attributeFilter:['data-next']})
 }
 const pages=[{name:'Selección · Novedades',ids:revised.slice(0,4)}]
 groups.forEach((name,i)=>pages.push({name:(i+1).toString().padStart(2,'0')+' · '+name,ids:Array.from({length:5},(_,k)=>5*i+k+1)}))
 for(let i=0;i<3;i++)pages.push({name:'Serie · '+['Firmas','Cifrado','Certificados'][i],ids:Array.from({length:4},(_,k)=>121+i*4+k)})
 const filtered=document.querySelector('#newOnly')
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 let credentials,notation,visible
 const title=id=>id<=120?topics[id-1]:credentials[id-121].title
 function updateMenu(){
  const old=menu.value
  menu.replaceChildren()
  const term=norm(search.value.trim())
  visible=[]
  pages.forEach(({name,ids},i)=>{
   if(!i&&(term||filtered.checked))return
   const subset=ids.filter(id=>(!filtered.checked||revised.includes(id))&&norm([name,title(id),String(id).padStart(3,'0')].join(' ')).includes(term))
   if(subset.length){
    const value=String(i)
    menu.add(new Option(name,value))
    visible[i]=subset
   }
  })
  if(visible[old])menu.value=old
  renderCards()
 }
 function paint(card,id,j){
  const row=id>120?credentials[id-121]:atlas(id,j,notation,measure,credentials)
  const {caption,count}=row
  const source=appearance.source(row.source)
  const portable=source.includes('scenario=choice(')
  let selected=j
  const spec=engine.parse(source).spec
  const interactive=spec.controls.length>0
  const format=interactive?'interactive-svg':source.includes('fade(')&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'animated-svg':'static-svg'
  const {svg}=__load('sdk/navigation.cjs').attach(engine.renderer(spec,{}).render(format),format,true)
  const pic=card.querySelector('.pic')
  if(interactive){
   const frame=document.createElement('iframe')
   frame.sandbox='allow-scripts'
   frame.title=title(id)
   frame.srcdoc='<style>body{margin:0;background:transparent}html,body,svg{display:block;width:100%;height:100%}'+gestureStyles+'</style>'+svg
   if(portable)frame.srcdoc+='<script>('+reportCase+')()<\/script>'
   pic.replaceChildren(frame)
   if(portable)reports.set(frame.contentWindow,next=>{
    if(!frame.isConnected||!Number.isInteger(next)||next<0||next>=count)return
    selected=(next+count-1)%count
    active.set(id,selected)
    const current=atlas(id,selected,notation,measure,credentials)
    card.querySelector('footer span').textContent=current.caption
    showProgram(card.querySelector('pre'),appearance.source(current.source))
   })
  }else{
   pic.innerHTML=svg
   pic.querySelector('svg').removeAttribute('tabindex')
  }
  showProgram(card.querySelector('pre'),source)
  const files=card.querySelector('.files')
  const save=(extension,content,type)=>{
   const url=URL.createObjectURL(new Blob([content],{type}))
   const link=document.createElement('a')
   link.href=url
   link.download='RS1-'+String(id).padStart(3,'0')+'-'+(selected+1)+'.'+extension
   link.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  files.children[0].onclick=()=>save('dd',card.querySelector('pre').textContent+'\n','text/plain')
  files.children[1].onclick=()=>{
   const current=selected===j?svg:__load('sdk/navigation.cjs').attach(
    engine.renderer(engine.parse(card.querySelector('pre').textContent).spec,{}).render(format),format,true).svg
   save('svg',current,'image/svg+xml')
  }
  card.querySelector('footer').hidden=!(count>1)
  card.querySelector('footer span').textContent=({21:'Pulsa un campo',24:'Pulsa un campo',43:'Pulsa los bits dorados',13:'Arrastra el extremo del mensaje',18:'Pulsa a · arrastra el instante',17:'Arrastra el borde de la ventana',6:'Arrastra el receptor',20:'Arrastra el punto de la curva',36:'Arrastra el corte del prefijo',89:caption+' · mueve la fecha'})[id]||caption||''
  const shift=dir=>{const target=(selected+count+dir)%count;active.set(id,target);paint(card,id,target)}
  card.querySelector('.back').onclick=()=>shift(-1)
  card.querySelector('.forward').onclick=()=>shift(1)

 }
 function renderCards(){
  const ids=visible[menu.value]||[]
  prev.disabled=next.disabled=menu.length<2
  list.replaceChildren()
  if(!ids.length)list.textContent='Sin coincidencias'
  for(const id of ids){
   const card=document.createElement('article')
   card.innerHTML='<header><small></small><strong></strong><button aria-label="Ver código" aria-expanded="false">&lt;/&gt;</button></header><div class="flip"><div class="pic"></div><div class="code-face" hidden><pre></pre><div class="files"><button>Descargar .dd</button><button>Descargar SVG</button></div></div></div><footer><button class="back" aria-label="Caso anterior">‹</button><span aria-live="polite"></span><button class="forward" aria-label="Caso siguiente">›</button></footer>'
   card.querySelector('small').textContent=id<=120?String(id).padStart(3,'0'):'S'+(id-120)
   card.querySelector('strong').textContent=title(id)
   bindSource(card)
   list.append(card)
   paint(card,id,active.get(id)||0)
  }
 }
 function advance(dir){
  if(!menu.length)return
  menu.selectedIndex=(menu.selectedIndex+dir+menu.length)%menu.length
  renderCards()
 }
 next.onclick=()=>advance(1);prev.onclick=()=>advance(-1)
 search.oninput=filtered.onchange=updateMenu;menu.onchange=renderCards
 return (values,data)=>{
  if(values!==conventions[0]&&values!==conventions[1]&&values!==conventions[2]){
   for(let id=1;id<=120;id++){
    const row=atlas(id,0,values,measure,data)
    for(let j=1;j<row.count;j++)atlas(id,j,values,measure,data)
   }
  }
  credentials=data;notation=values
  search.placeholder='Buscar '+(topics.length+credentials.length)+' temas'
  updateMenu()
 }
}
