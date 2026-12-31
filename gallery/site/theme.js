// Themes are settings, shared by the shell, authoring tool and gallery.
// Keep the two modes independently editable and never store a user's drawing.
function createAppearance(defaults){
 const presets={
  Atlas:{dark:defaults.dark,light:{...defaults.light,tertiary:'#9d571f'}},
  Cobalt:{
   dark:{primary:'#839cff',secondary:'#72d4ff',tertiary:'#ffc281',quaternary:'#c1a7ff'},
   light:{primary:'#2944c1',secondary:'#146b9c',tertiary:'#9d5622',quaternary:'#6c41aa'}
  },
  Iris:{
   dark:{primary:'#be9aff',secondary:'#ff9dbf',tertiary:'#85d5ff',quaternary:'#f7c489'},
   light:{primary:'#7133ad',secondary:'#b72b62',tertiary:'#006e94',quaternary:'#905226'}
  },
  Ember:{
   dark:{primary:'#ff927d',secondary:'#ffcf85',tertiary:'#8ed5ff',quaternary:'#caa3ff'},
   light:{primary:'#b73520',secondary:'#98530e',tertiary:'#2866a1',quaternary:'#69359e'}
  }
 }
 const roles=Object.keys(defaults.dark)
 const key='dd-appearance-v1'
 let state={name:'Atlas',mode:'dark',changes:{}}
 const hex=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/.test(c)
 function allowed(c,mode){
  const light=s=>[1,3,5].reduce((a,k,i)=>{
   const v=parseInt(s.slice(k,k+2),16)/255
   return a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  },.05)
  const bg=light(c.paper),ink=light(c.ink)
  return (mode==='dark'?ink/bg:bg/ink)>=4.5
 }
 function values(name=state.name,mode=state.mode){
  return {...defaults[mode],...presets[name][mode],...state.changes[name+mode]}
 }
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved&&Object.hasOwn(presets,saved.name)&&['dark','light'].includes(saved.mode)){
   state.name=saved.name
   state.mode=saved.mode
   for(const name of Object.keys(presets))for(const mode of ['dark','light']){
    const changes=saved.changes?.[name+mode]
    if(changes&&Object.entries(changes).every(([role,c])=>roles.includes(role)&&hex(c))&&allowed({...values(name,mode),...changes},mode))
     state.changes[name+mode]=changes
   }
  }
 }catch{}
 const style=document.documentElement.style
 function apply(){
  const c=values(),dark=state.mode==='dark'
  const defaultPaper=c.paper===defaults[state.mode].paper
  const page=defaultPaper?(dark?'#0a0b0c':'#f6f7f8'):c.paper
  // Keep the UI legible even when a drawing deliberately uses a faint ink.
  const readable=color=>allowed({ink:color,paper:page},state.mode)?color:ink
  const accentColor=state.name==='Atlas'&&c.secondary===defaults[state.mode].secondary?(dark?'#85e2c3':'#146c58'):c.secondary
  const ink=defaultPaper&&c.ink===defaults[state.mode].ink?(dark?'#f0f3f5':'#161d22'):c.ink
  const accent=readable(accentColor)
  const mutedColor=c.muted===defaults[state.mode].muted?(dark?'#a3acb2':'#53646c'):c.muted
  const vars={page,surface:c.paper,ink,mute:readable(mutedColor),blue:readable(c.primary),accent,gold:readable(c.tertiary),iris:readable(c.quaternary),warning:readable(c.warning),
   'on-accent':allowed({ink:accent,paper:'#0a0b0c'},'dark')?'#091411':'#fff',
   line:'color-mix(in srgb,'+ink+' 14%,'+page+')',
   'soft-bg':'color-mix(in srgb,'+ink+' 6%,'+page+')',
   selection:'color-mix(in srgb,'+accent+' 20%,'+page+')',
   'scroll-thumb':'color-mix(in srgb,'+ink+' 34%,'+page+')'}
  for(const [k,v] of Object.entries(vars))style.setProperty('--'+k,v)
  style.colorScheme=state.mode
  document.documentElement.dataset.appearance=state.mode
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',page)
 }
 function update(name,mode,change){
  const id=name+mode
  if(change===null)delete state.changes[id]
  else if(change){
   if(!allowed({...values(name,mode),...change},mode))return false
   state.changes[id]={...state.changes[id],...change}
  }
  state.mode=mode;state.name=name
  try{localStorage.setItem(key,JSON.stringify(state))}catch{}
  apply()
  return true
 }
 apply()
 function settings(){
  const colors=values()
  const custom=roles.some(k=>colors[k]!==defaults[state.mode][k])
  return {theme:state.mode,colors:custom?colors:null}
 }
 // Explicit scene paints are part of the program. Translate the atlas's
 // drafting inks before compilation, retaining physical materials, masks,
 // quoted labels and comments. The code face shows this very same input.
 function source(text){
  if(!text.startsWith('scene(')||/^\s*\w+\s*=\s*palette\(\s*\)/m.test(text))return text
  const {theme,colors}=settings()
  if(theme==='dark'&&!colors)return text
  const c=colors||defaults[theme]
  const map=new Map(roles.map(role=>[defaults.dark[role],c[role]]))
  const light=theme==='light'
  const mix=(x,y,n)=>'#'+[1,3,5].map(i=>Math.round(parseInt(x.slice(i,i+2),16)*(1-n)+parseInt(y.slice(i,i+2),16)*n).toString(16).padStart(2,'0')).join('')
  // The earlier catalog predates palette(). Its line and label colors were
  // literal RGB. Preserve authored surface gradients, lights and stencil
  // masks. Only translate known drafting tokens, not arbitrary hex strings.
  map.set('#101214',c.paper)
  map.set('#101418',c.paper)
  const neutral=['#101113','#121c27','#101820','#152029','#142337','#142335','#142434','#142131','#142435','#0f1a24','#121922']
  for(const color of neutral)map.set(color,light?mix(c.paper,c.primary,.055):c.paper)
  if(light){
   for(const [color,role] of [['#203b39','secondary'],['#3d3026','tertiary'],['#52466f','quaternary'],['#253e58','primary'],['#50382b','tertiary']])
    map.set(color,mix(c.paper,c[role],.32))
  }
  const assets=new Set(Array.from(text.matchAll(/^\s*asset\(\s*(\w+)/gm),m=>m[1]))
  function drafting(value,role){
   const color=value.toLowerCase()
   if(map.has(color))return map.get(color)
   if(color==='#ffffff'||color==='#000000')return value
   const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
   const lo=Math.min(r,g,b),hi=Math.max(r,g,b),d=hi-lo
   if(hi<142)return value
   if(d<48)return light||role?c[lo>175?'ink':'muted']:value
   if(hi<182&&d<80)return light?c.muted:value
   if(hi<196)return value
   const hue=hi===r?(g-b)/d:hi===g?2+(b-r)/d:4+(r-g)/d
   return c[hue<.36?'warning':hue<1.46?'tertiary':hue<3.12?'secondary':hue<4.4?'primary':'quaternary']
  }
  return text.replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|#[a-f0-9]{6}\b/gi,(value,i)=>{
   if(value[0]!=='#')return value
   const line=text.slice(text.lastIndexOf('\n',i)+1,i).trimStart()
   if(/\b(?:glow|linear|radial|stop|candle|flame|light|lit|texture|body3|particles|disk|emitter)\(/.test(line))return value
   const role=/^(?:[a-z]\w*=)?(?:tex|mark|label|texCase)\(/i.test(line)||/^\w+\s*=\s*$/.test(line)
   if(!role&&!/^(?:\w+=)?(?:circle|path|dash|ellipse|rect|roundRect|ray|link|angle|vectorAt|dimension|arrow|tint)\(/.test(line)){
    // A user-defined asset may take a drafting ink as an argument. Keep
    // custom material colors intact instead of inferring roles by hue.
    const call=line.match(/^(?:\w+=)?(\w+)\(/)?.[1]
    if(!assets.has(call))return value
    return map.get(value.toLowerCase())??value
   }
   return drafting(value,role)
  })
 }
 return {get mode(){return state.mode},get name(){return state.name},names:Object.keys(presets),values,update,settings,source}
}
