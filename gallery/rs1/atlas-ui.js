function mountAtlas(){
 const {groups,topics}=catalog
 const menu=document.querySelector('#family'),search=document.querySelector('#find')
 const next=document.querySelector('#next'),prev=document.querySelector('#prev')
 const active=new Map(),skip=new Set([6,18,22,34,43,53,63,67,76,77,78,80,88,89])
 const pages=[{name:'Selección · Novedades',ids:[12,47,83,114]}]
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
   if(!i&&term)return
   const subset=ids.filter(id=>(!filtered.checked||id<=120&&!skip.has(id))&&norm([name,title(id),String(id).padStart(3,'0')].join(' ')).includes(term))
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
  const {source,caption,count}=row
  const spec=engine.parse(source).spec
  const interactive=spec.controls.length>0
  const svg=engine.renderer(spec,{}).render(interactive?'interactive-svg':source.includes('fade(')&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'animated-svg':'static-svg').svg
  const pic=card.querySelector('.pic')
  if(interactive){
   const frame=document.createElement('iframe')
   frame.sandbox='allow-scripts'
   frame.title=title(id)
   frame.srcdoc='<style>body{margin:0}svg{display:block;width:100%}</style>'+svg
   pic.replaceChildren(frame)
  }else{
   pic.innerHTML=svg
   pic.querySelector('svg').removeAttribute('tabindex')
  }
  card.querySelector('pre').textContent=source
  card.querySelector('footer').hidden=!(count>1)
  card.querySelector('footer span').textContent=({6:'Arrastra el receptor',20:'Arrastra el punto de la curva',36:'Arrastra el corte del prefijo',89:j===1?'Otro dominio · mueve la fecha':'Nombre válido · mueve la fecha'})[id]||caption||''
  const shift=dir=>{const target=(j+count+dir)%count;active.set(id,target);paint(card,id,target)}
  card.querySelector('.back').onclick=()=>shift(-1)
  card.querySelector('.forward').onclick=()=>shift(1)
  pic.classList.toggle('action',count>1&&!interactive)
  pic.onclick=count>1&&!interactive?e=>{
   const rect=pic.querySelector('svg').getBoundingClientRect()
   const x=(e.clientX-rect.left)*600/rect.width,y=(e.clientY-rect.top)*340/rect.height
   let target
   if((id===21||id===24)&&y>99&&y<213&&x>=40&&x<=556)
    target=[14,34,42,50,60].findIndex(end=>x<40+8.6*end)
   if(id===22&&x>=40&&x<560&&y>109)target=[1,2,0,3,4][Math.floor((x-40)/104)]
   if((id===26||id===28)&&y>=42&&y<302)target=Math.floor((y-42)/65)
   if(id===43&&y<83&&x>=210&&x<295)target=j^(x<252?2:1)
   if((id===47||id===48)&&y>=119&&y<311)target=Math.floor((y-119)/48)
   if((id===39||id===40)&&y>205&&x>=36&&x<564)target=Math.floor((x-36)/132)
   if(id===14&&x>=51&&x<563)target=Math.round((x-100)/103)
   if(id===56&&y<=125)target=[146,289,384,492,572].findIndex(end=>x<end)
   if([1,2,29,45].includes(id)&&y<144&&x>=60&&x<540)target=Math.floor((x-60)/160)
   shift(target>=0&&target<count?target-j:1)
  }:null
 }
 function renderCards(){
  const ids=visible[menu.value]||[]
  prev.disabled=next.disabled=menu.length<2
  list.replaceChildren()
  if(!ids.length)list.textContent='Sin coincidencias'
  for(const id of ids){
   const card=document.createElement('article')
   card.innerHTML='<header><small></small><strong></strong><button aria-label="Código D Draw" aria-expanded="false">&lt;/&gt;</button></header><div class="pic"></div><footer><button class="back" aria-label="Caso anterior">‹</button><span aria-live="polite"></span><button class="forward" aria-label="Caso siguiente">›</button></footer><pre hidden></pre>'
   card.querySelector('small').textContent=id<=120?String(id).padStart(3,'0'):'S'+(id-120)
   card.querySelector('strong').textContent=title(id)
   const btn=card.querySelector('button'),pre=card.querySelector('pre')
   btn.onclick=()=>{pre.hidden=!pre.hidden;btn.setAttribute('aria-expanded',!pre.hidden)}
   paint(card,id,active.get(id)||0)
   list.append(card)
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
  credentials=data;notation=values;updateMenu()
 }
}
