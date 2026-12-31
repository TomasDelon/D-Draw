'use strict'
// Exercise the hosted distribution with a local request fixture and the
// downloadable single file with the network disabled. No running server.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const playwright=require('../sdk/node_modules/playwright')
const sdk=require('../sdk')
const base=path.resolve(__dirname,'../output/gallery')
const site=path.resolve(process.env.DD_SITE||path.join(base,'site'))
const origin='https://atlas.test/'
const openPage=async(p,id)=>{
 await p.evaluate(id=>location.hash=id,id)
 await p.waitForFunction(id=>document.documentElement.dataset.view===id.split('/')[0],id)
}
async function ready(p,selector='article'){
 const card=p.locator(selector).first()
 const svg=card.frameLocator('iframe').locator('svg').first()
 await svg.waitFor()
 return svg
}
async function noOverflow(p,label){
 const stats=await p.evaluate(async()=>{
  await document.fonts.ready
  const root=document.documentElement
  const style=getComputedStyle(root)
  // Firefox's headless user stylesheet forces scrollbar-width:none.
  // Inspect the author rule as well as the actual resolved thumb color.
  const styled=Array.from(document.styleSheets).some(sheet=>Array.from(sheet.cssRules).some(rule=>rule.selectorText==='*'&&rule.style.scrollbarWidth==='thin'))
  return [innerWidth,root.scrollWidth,style.scrollbarColor,style.scrollbarWidth,styled]
 })
 assert(stats[1]<=stats[0]+1,label+' viewport overflow '+stats.join(' '))
 if(stats[2]!==undefined&&stats[2]!=='')assert.notEqual(stats[2],'auto')
 if(stats[3]!==undefined&&stats[3]!=='')assert(stats[4]&&['thin','none'].includes(stats[3]))
}
const sleepFrames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
const experiments=['scene-salts','lab-glass-spectrum','lab-twin-ripples','scene-membrane','scene-caustic']
// Inspect the scene's paint, excluding focus changes on the frame itself.
const animates=svg=>svg.evaluate(async root=>{
 // A mesh can switch to a canvas after its SVG poster has loaded.
 const read=()=>Array.from(root.querySelectorAll('[data-bind],[data-layer],canvas'),n=>
  n.localName==='canvas'?n.toDataURL():n.outerHTML).join('\n')
 const initial=read()
 const deadline=performance.now()+(matchMedia('(prefers-reduced-motion: reduce)').matches?350:2400)
 // WebKit can take several hundred milliseconds to paint the first masked
 // wavefront on a software renderer. Allow it to present, then test for movement.
 do{
  await new Promise(resolve=>setTimeout(resolve,130))
  if(read()!==initial)return true
 }while(performance.now()<deadline)
 return false
})
async function reloadCover(p){
 await p.reload()
 // WebKit can restore a focused gallery tile below the fold. The cover
 // intentionally has no player until it is visible again.
 await p.locator('.display article').scrollIntoViewIfNeeded()
}
async function nextStudy(p){
 for(const id of experiments){
  await ready(p,'.display #'+id)
  await p.locator('.pager button').last().click()
 }
 await ready(p,'.display #visual-weave')
}
async function checkHighlights(p,columns){
 const cards=await p.locator('.more .grid article').evaluateAll(nodes=>nodes.map(c=>{
  const {x,y,width,height}=c.getBoundingClientRect()
  return {id:c.id,x,y,width,height}
 }))
 assert.equal(cards.length,9,'nine home page samples')
 assert.equal(new Set(cards.map(c=>c.id)).size,9,'each sample is distinct')
 const lines=new Map()
 for(const {id,y,width,height} of cards){
  assert(!experiments.includes(id)&&!id.startsWith('visual-'),id+' repeats a cover')
  assert(Math.abs(width-height)<1,id+' is square')
  lines.set(y,(lines.get(y)||0)+1)
 }
 assert.deepEqual([...lines.values()],Array.from({length:Math.ceil(9/columns)},(_,i)=>Math.min(columns,9-i*columns)))
 if(columns===2)assert(Math.abs(cards[8].x+cards[8].width/2-(cards[0].x+cards[1].x+cards[1].width)/2)<1,'center the last tablet card')
 return cards.map(c=>c.id)
}
async function swap(p,selector){
 const card=p.locator(selector).first()
 await card.scrollIntoViewIfNeeded()
 const svg=await ready(p,selector)
 const frame=card.locator('iframe')
 const surface=card.locator('figure')
 const button=card.locator('.tools button')
 await sleepFrames(p)
 const before=await surface.boundingBox()
 const url=await frame.getAttribute('src')
 const image=await frame.boundingBox()
 for(const key of ['x','y','width','height'])assert(Math.abs(before[key]-image[key])<.6,key+' iframe matches drawing')
 const dims=await svg.evaluate(svg=>[innerWidth,innerHeight,svg.getBoundingClientRect().width,svg.getBoundingClientRect().height])
 assert(Math.abs(dims[0]-dims[2])<1.1&&Math.abs(dims[1]-dims[3])<1.1,'root SVG fills iframe '+dims)
 const pos=await card.evaluate(c=>[c.offsetTop,c.offsetHeight,c.parentElement.scrollHeight])
 await button.click()
 const panel=card.locator('.source')
 const after=await panel.boundingBox()
 assert.equal(await surface.isVisible(),false)
 assert.equal(await button.getAttribute('aria-expanded'),'true')
 for(const key of ['x','y','width','height'])assert(Math.abs(before[key]-after[key])<.6,selector+' '+key+' '+[before[key],after[key]])
 assert.deepEqual(await card.evaluate(c=>[c.offsetTop,c.offsetHeight,c.parentElement.scrollHeight]),pos)
 const pre=panel.locator('pre')
 assert.equal(await pre.textContent(),await card.evaluate(c=>originalSource(c.row)))
 const scrolled=await pre.evaluate(el=>{
  el.scrollTop=500;el.scrollLeft=500
  return [el.scrollHeight>el.clientHeight,el.scrollTop,el.scrollWidth>el.clientWidth,el.scrollLeft,getComputedStyle(el).overflow]
 })
 assert.equal(scrolled[4],'auto')
 if(scrolled[0])assert(scrolled[1]>0)
 if(scrolled[2])assert(scrolled[3]>0)
 await pre.focus()
 await p.keyboard.press('Escape')
 assert(await surface.isVisible())
 assert.equal(await frame.getAttribute('src'),url)
 return scrolled
}
async function main(engine){
 const b=await playwright[engine].launch()
 try{
  const p=await b.newPage({viewport:{width:1366,height:900},reducedMotion:'reduce'})
  const errors=[],requests=[]
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',async r=>{
   const url=new URL(r.request().url())
   if(!['http:','https:'].includes(url.protocol))return r.continue()
   assert.equal(url.origin+'/',origin)
   const name=url.pathname.slice(1)||'index.html'
   requests.push(name)
   assert.match(name,/^(?:index\.html|inter-latin\.woff2|(?:drawings\/|compiler-)[a-f0-9]{64}\.bin)$/)
   await r.fulfill({path:path.join(site,name)})
  })
  await p.goto(origin+'?lang=es')
  const candle=await ready(p,'.display #scene-salts')
  assert.equal(await animates(candle),false,'respect reduced motion on first load')
  assert.equal(await p.locator('.more iframe').count(),0,'keep the second row idle at the fold')
  const first=await p.locator('.display article').evaluate(c=>c.row.svg)
  assert.equal(await p.locator('link[rel=preload][as=fetch]').getAttribute('href'),first,'preload the actual first cover')
  assert.deepEqual([...new Set(requests.filter(name=>name.startsWith('drawings/')))], [first], 'load only the visible cover')
  const samples=await checkHighlights(p,3)
  for(const id of samples)await swap(p,'.more #'+id)
  await p.evaluate(()=>scrollTo(0,0))
  await p.waitForFunction(()=>!document.querySelector('.more iframe'))
  assert.equal(await p.locator('.brand').textContent(),'ÐDraw')
  assert.equal(await p.locator('.brand').getAttribute('aria-label'),'ÐDraw')
  assert.match(await p.title(),/^ÐDraw · /)
  assert.match(decodeURIComponent(await p.locator('link[rel=icon]').getAttribute('href')),/>Ð<\/text>/)
  for(const size of [320,375,700,768,841,1024,1440,1600]){
   await p.setViewportSize({width:size,height:825})
   await noOverflow(p,'home')
   await checkHighlights(p,size<=700?1:size<=840?2:3)
   const overlap=await p.evaluate(()=>{
    const nav=document.querySelector('.pages').getBoundingClientRect()
    const actions=document.querySelector('.mast-actions').getBoundingClientRect()
    const title=document.querySelector('.intro h1 em')
    return (nav.right>actions.left+1&&nav.top<actions.bottom-1)||title.scrollWidth>title.clientWidth+1
   })
   assert(!overlap,engine+' header at '+size)
  }
  await p.setViewportSize({width:1366,height:900})
  assert.match(await p.locator('footer').textContent(),/Tomás Delon/)
  assert.equal(await p.locator('.brand').getAttribute('href'),'#home')
  await p.mouse.move(2,2)
  const hover=await p.evaluate(()=>matchMedia('(hover:hover) and (pointer:fine)').matches)
  if(hover){
   const tools=p.locator('.display .tools')
   assert.equal(await tools.evaluate(n=>getComputedStyle(n).opacity),'0')
   await p.locator('.display article').hover()
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('.display .tools')).opacity==='1')
  }
  await p.emulateMedia({reducedMotion:'no-preference'})
  await reloadCover(p)
  for(const id of experiments){
   const card='.display #'+id
   const figure=await ready(p,card)
   assert.equal(await p.locator('.display iframe').count(),1)
   assert(await animates(figure),id+' changes with time')
   if(id==='scene-salts')await swap(p,card)
   await p.locator('.pager button').last().click()
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await ready(p,'.display #visual-weave')
  assert.equal(await p.frameLocator('.display iframe').locator('ellipse').count(),192)
  // Every cover is a working diagram. Moving the control also checks that
  // switching to the source keeps the user's construction intact.
  for(const [index,{id}] of require('../gallery/visual.cjs')().entries()){
   if(index)await p.locator('.pager button').last().click()
   const card='.display #'+id
   const figure=await ready(p,card)
   const control=figure.locator('[data-control]').first()
   assert.equal(await control.getAttribute('role'),'slider')
   const read=()=>control.getAttribute('aria-valuenow')
   const start=await read()
   assert.notEqual(start,null)
   await control.press('ArrowRight')
   await figure.locator('[data-control]:not([aria-valuenow="'+start+'"])').first().waitFor()
   const changed=await read()
   assert.notEqual(changed,start,id+' responds to the keyboard')
   if(!index||id==='visual-wave'){
    await swap(p,card)
    assert.equal(await read(),changed,id+' preserves the drawing when showing code')
   }
   await control.press('Home')
   await figure.locator('[data-control][aria-valuenow="'+start+'"]').first().waitFor()
   assert.equal(await read(),start,id+' returns to the authored state')
  }
  await p.locator('.pages [data-page="gallery"]').click()
  await p.locator('html[data-view=gallery] article').first().waitFor()
  await ready(p)
  assert((await p.locator('article').count())>100)
  assert((await swap(p,'article'))[0],'long code block scrolls')
  assert(!requests.some(r=>r.startsWith('compiler-')),'default browsing must not require a compiler')
  for(const size of [320,375,700,770,1024,1440]){
   await p.setViewportSize({width:size,height:825})
   await noOverflow(p,'gallery')
   if(size===375||size===770)await swap(p,'article')
  }
  await p.locator('[data-edition=latest]').click()
  assert.equal(await p.locator('article').count(),6)
  await p.locator('.pages [data-page="home"]').click()
  await p.locator('.pager button').last().click()
  await ready(p,'.display #scene-salts')
  await p.locator('.pager button').first().click()
  await ready(p,'.display #visual-envelope')
  await p.locator('.pager button').last().click()
  await nextStudy(p)
  await p.locator('.preferences summary').click()
  await p.locator('[data-preset=Iris]').click()
  await p.locator('[data-mode-name=light]').click()
  assert.equal(await p.locator('.roles input').count(),9)
  const custom='#532ca0'
  await p.locator('input[data-role=primary]').evaluate((el,color)=>{
   el.value=color
   el.dispatchEvent(new Event('change'))
  },custom)
  const customStroke=()=>p.frameLocator('.display iframe').locator('ellipse').first()
  await customStroke().waitFor()
  assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--blue').trim()),custom)
  const colored=await customStroke().getAttribute('stroke')
  assert(colored&&colored!=='none')
  await p.locator('input[data-role=ink]').evaluate(el=>{
   el.value='#ffffff';el.dispatchEvent(new Event('change'))
  })
  assert.match(await p.locator('.setting-status').textContent(),/4,5/)
  await reloadCover(p)
  await nextStudy(p)
  await customStroke().waitFor()
  assert.equal(await customStroke().getAttribute('stroke'),colored)
  assert.equal(await p.locator('html').getAttribute('data-appearance'),'light')
  await openPage(p,'quick-start')
  await require('./live-labels.cjs').dragLabels(p,await ready(p,'.first-lesson article'),'ABCH')
  const starter=await p.locator('.lesson-code pre').textContent()
  assert(starter.includes('drag(-1,2'))
  await p.locator('.first-lesson .cta a').click()
  const area=p.locator('.writing textarea')
  const download=p.locator('.download-svg')
  await p.locator('.download-svg:enabled').waitFor()
  assert.equal(await area.inputValue(),starter)
  const good=starter.replace('drag(-1,2','drag(4,2')
  await area.fill(good)
  assert(await download.isDisabled())
  await area.press('Control+Enter')
  await p.locator('.download-svg:enabled').waitFor()
  const done=await p.locator('.canvas iframe').getAttribute('src')
  const downloading=p.waitForEvent('download')
  await download.click()
  const delivered=await downloading
  const file=await delivered.path()
  const svg=fs.readFileSync(file,'utf8')
  const revision=sdk.recoverRevision(svg)
  assert.equal(revision.manifest.source.input,good)
  assert.equal(revision.manifest.source.options.profile.palette.light.primary,custom)
  await area.fill('scene(100,100,1)\nbad()')
  await p.locator('.run').click()
  await p.locator('.play-status.error').waitFor()
  assert(await download.isDisabled())
  assert.equal(await p.locator('.canvas iframe').getAttribute('src'),done)
  const open=p.locator('input[type=file]')
  await open.setInputFiles({name:'a.dd',mimeType:'text/plain',buffer:Buffer.from(starter)})
  await p.locator('.download-svg:enabled').waitFor()
  assert.equal(await area.inputValue(),starter)
  await open.setInputFiles({name:'b.svg',mimeType:'image/svg+xml',buffer:Buffer.from(svg)})
  await p.waitForFunction(source=>document.querySelector('.writing textarea').value===source,good)
  await p.locator('.download-svg:enabled').waitFor()
  await p.setViewportSize({width:365,height:795})
  for(const page of ['home','quick-start','reference','playground/triangle-altitude']){
   await openPage(p,page)
   await noOverflow(p,page)
   await ready(p,page.startsWith('playground')?'.canvas':'article')
  }
  assert.equal(await area.inputValue(),good)
  await p.setViewportSize({width:1366,height:900})
  const convention=async mode=>{
   await p.locator('.preferences summary').click()
   await p.locator('.render-settings select').last().selectOption(mode)
   await p.keyboard.press('Escape')
  }
  await openPage(p,'home')
  await openPage(p,'playground/uniform')
  const french=await area.inputValue()
  assert.match(french,/,fr\)/)
  const frEdit=french.replace('2.55','2.62')
  await area.fill(frEdit)
  await convention('us')
  const american=await area.inputValue()
  assert.match(american,/,us\)/)
  const usEdit=american.replace('2.55','2.69')
  await area.fill(usEdit)
  await openPage(p,'home')
  await openPage(p,'playground/uniform')
  assert.equal(await area.inputValue(),usEdit)
  await convention('fr')
  assert.equal(await area.inputValue(),frEdit)
  await p.locator('.download-svg:enabled').waitFor()
  await openPage(p,'reference')
  const slugs=await p.locator('.index a').evaluateAll(nodes=>nodes.map(a=>a.hash))
  assert(slugs.includes('#reference/palette')&&slugs.length>=16)
  for(const slug of slugs){
   await p.evaluate(slug=>location.hash=slug,slug)
   await p.waitForFunction(slug=>document.querySelector('.index a[aria-current]')?.hash===slug,slug)
   await ready(p)
   assert.equal(await p.locator('.lesson-code pre').textContent(),await p.locator('article').evaluate(c=>originalSource(c.row)))
   const url=new URL(await p.locator('.next-links a').first().getAttribute('href'))
   const prefix='/TomasDelon/D-Draw/blob/HEAD/sdk/skills/math-diagrams/references/'
   assert.equal(url.hostname,'github.com')
   assert(url.pathname.startsWith(prefix))
   assert(fs.existsSync(path.resolve(__dirname,'../sdk/skills/math-diagrams/references/',url.pathname.slice(prefix.length))),slug+' links to an existing reference')
   await noOverflow(p,slug)
  }
  await p.locator('aside input').fill('altitude')
  await p.locator('aside input').press('Enter')
  await p.waitForURL(/#reference\/geometry/)
  await p.locator('.preferences summary').click()
  await p.locator('.preferences a').click()
  await p.locator('html[lang=en] .index').waitFor()
  assert.equal(await p.locator('html').getAttribute('data-appearance'),'light')
  await openPage(p,'playground/studio-torus')
  await p.locator('.download-svg:enabled').waitFor()
  await p.locator('.preferences summary').click()
  const paper='#ffefd5'
  await p.locator('input[data-role=paper]').evaluate((el,color)=>{
   el.value=color
   el.dispatchEvent(new Event('change'))
  },paper)
  await p.keyboard.press('Escape')
  await p.locator('.download-svg:enabled').waitFor()
  const solid=await ready(p,'.canvas')
  const layer=solid.locator('[data-original]')
  const initial=await layer.innerHTML()
  await solid.press('ArrowRight')
  await sleepFrames(p)
  assert((await layer.innerHTML())!==initial,'3D view responds to orbit')
  assert.equal(await solid.locator('rect').first().getAttribute('fill'),paper)
  const saving=p.waitForEvent('download')
  await download.click()
  const exported=fs.readFileSync(await (await saving).path(),'utf8')
  assert.equal(sdk.recoverRevision(exported).manifest.source.options.profile.palette.light.paper,paper)
  await p.goto(origin+'#visual-wave')
  await swap(p,'#visual-wave')
  assert.deepEqual(errors,[])
  const local=await b.newPage({viewport:{width:390,height:820},hasTouch:true})
  local.on('pageerror',e=>errors.push(e.message))
  const network=[]
  local.on('request',req=>{if(/^https?:/.test(req.url()))network.push(req.url())})
  // WebKit's offline emulation also denies file://. Deny every web request.
  await local.route(/^https?:/,r=>r.abort())
  await local.goto(pathToFileURL(path.join(base,'D-Draw-Web.html')).href)
  await ready(local,'.display #scene-salts')
  await noOverflow(local,'touch')
  assert.deepEqual(await checkHighlights(local,1),samples)
  await local.locator('.display .tools button').tap()
  await local.locator('.display article.code pre').waitFor()
  await local.locator('.display .open-play').tap()
  await local.locator('.download-svg:enabled').waitFor()
  await ready(local,'.canvas')
  assert.equal(await local.locator('.writing textarea').inputValue(),fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes/salts.dd'),'utf8').trim())
  assert.deepEqual(network,[])
  assert.deepEqual(errors,[])
  console.log(engine,'passed,',slugs.length,'topics, code swap, scrolling, palettes, portable editing, touch, offline')
 }finally{await b.close()}
}
;(async()=>{for(const engine of process.argv.length>2?process.argv.slice(2):['chromium','firefox','webkit'])await main(engine)})().catch(err=>{console.error(err);process.exitCode=1})
