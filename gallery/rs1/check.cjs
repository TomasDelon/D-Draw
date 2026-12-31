const {chromium}=require('../../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const dir=__dirname+'/../../output/rs1/'
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({viewport:{width:1250,height:940}})
  p.setDefaultTimeout(4500);const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  await p.goto(pathToFileURL(dir+'Atlas-RS1.html').href)
  const audit=await p.evaluate(()=>{
   const menu=document.querySelector('#family')
   const sheets=[],warnings=[],same=[],all=new Set()
   let total=0
   for(let i=1;i<=27;i++){
    menu.value=i;menu.onchange()
    const cards=[...document.querySelectorAll('article')]
    if(cards.length!==(i>24?4:5))throw Error('Missing family '+i)
    for(const card of cards){
     const key=card.querySelector('small').textContent,seen=new Set()
     all.add(key)
     sheets.push(card.outerHTML)
     const first=card.querySelector('pre').textContent
     do{
      const svg=card.querySelector('.pic svg'),src=card.querySelector('pre').textContent
      if(!svg&&card.querySelector('iframe')){
       if(!src.startsWith('scene(')||seen.has(src))throw Error('Missing or duplicated case '+key)
       seen.add(src);total++;card.querySelector('.forward').click();continue
      }
      if(!src.startsWith('scene(')||/undefined|NaN/.test(svg.outerHTML))throw Error(key)
      if(seen.has(src))throw Error('Duplicate '+key)
      seen.add(src);total++
      const bounds=svg.getBoundingClientRect()
      const labels=[...svg.querySelectorAll('g[color]')].map(e=>e.getBoundingClientRect())
      if(labels.some(a=>a.left<bounds.left-1||a.top<bounds.top-1||a.right>bounds.right+1||a.bottom>bounds.bottom+1))warnings.push('clip '+key)
      if(labels.some((a,i)=>labels.slice(i+1).some(c=>Math.min(a.right,c.right)-Math.max(a.left,c.left)>1&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>1)))warnings.push('overlap '+key)
      if(card.querySelector('footer').hidden)break
      card.querySelector('.forward').click()
     }while(card.querySelector('pre').textContent!==first&&seen.size<12)
     if(!card.querySelector('footer').hidden&&seen.size===1)same.push(key)
    }
   }
   window.sheets=sheets
   return {warnings:[...new Set(warnings)],same,total,topics:all.size}
  })
  console.log(audit)
  for(const [id,x,y,dx] of [[6,504,57,-100],[20,296,273,102],[13,356,113,84],[18,310,162,100],[17,132,113,106],[36,484,101,-153],[89,335,230,121]]){
   await p.selectOption('#family',String(Math.ceil(id/5)))
   const holder=p.locator('article').nth((id-1)%5).locator('iframe')
   await holder.scrollIntoViewIfNeeded()
   const frame=holder.contentFrame()
   const svg=frame.locator('svg')
   await svg.waitFor()
   const before=await svg.innerHTML(),bounds=await svg.boundingBox()
   const X=bounds.x+x*bounds.width/600,Y=bounds.y+y*bounds.height/340
   await p.mouse.move(X,Y)
   await p.mouse.down()
   await p.mouse.move(X+dx*bounds.width/600,Y,{steps:5})
   await p.mouse.up()
   await p.waitForTimeout(100)
   assert.ok(before!==await svg.innerHTML(),'drag '+id+' '+JSON.stringify(errors))
  }
  assert.equal(audit.topics,132);assert.equal(audit.total,336);assert.deepEqual(audit.same,[]);assert.deepEqual(audit.warnings,[])
  if(process.argv.includes('--sheets')){
   for(let i=0;i<6;i++){
    await p.evaluate(i=>{
     let el=document.querySelector('#review')
     if(!el){
      el=document.createElement('section');el.id='review'
      el.style='position:absolute;top:0;left:0;display:grid;grid-template-columns:repeat(5,250px);background:#101214'
      document.body.append(el)
     }
     el.innerHTML=window.sheets.slice(i*20,i*20+20).join('')
     el.querySelectorAll('footer').forEach(e=>e.remove())
    },i)
    await p.locator('#review').screenshot({path:dir+'sheet'+i+'.png'})
   }
   await p.evaluate(()=>document.querySelector('#review').remove())
  }
  for(const [id,x,y,expected] of [[22,92,170,'MAC'],[26,106,210,'Respuesta 2'],[47,209,291,'TTL 4']]){
   await p.selectOption('#family',String(Math.ceil(id/5)))
   const card=p.locator('article').nth((id-1)%5)
   const figure=card.frameLocator('iframe').locator('svg').first()
   await figure.scrollIntoViewIfNeeded()
   assert.equal(await figure.evaluate(svg=>getComputedStyle(svg).touchAction),'pan-y')
   const bounds=await figure.boundingBox()
   await p.mouse.click(bounds.x+x*bounds.width/600,bounds.y+y*bounds.height/340)
   await card.locator('footer span').filter({hasText:expected}).waitFor()
   assert.equal(await card.locator('footer span').textContent(),expected)
   assert.match(await card.locator('pre').textContent(),/scenario=choice\([1-4],/)
   await figure.press('Home')
   await p.waitForFunction(i=>document.querySelectorAll('article')[i].querySelector('pre').textContent.includes('scenario=choice(0,'),(id-1)%5)
  }
  await p.selectOption('#family','3')
  const downloadCard=p.locator('article').nth(2)
  await downloadCard.locator('header button').click()
  await downloadCard.locator('.forward').click()
  for(const ext of ['dd','svg']){
   const pending=p.waitForEvent('download')
   await downloadCard.getByText('Descargar '+(ext==='dd'?'.dd':'SVG')).click()
   const file=await pending
   assert.equal(file.suggestedFilename(),'RS1-013-2.'+ext)
   const contents=require('node:fs').readFileSync(await file.path(),'utf8')
   if(ext==='dd'){
    assert.equal(contents.trim(),(await downloadCard.locator('pre').textContent()).trim())
    assert.equal(require('../../sdk').sampleDrawing(contents,0).observations.signals.payload,16)
   }else{
    const tab=await b.newPage()
    await tab.goto('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(contents))
    assert.equal(await tab.locator('parsererror').count(),0)
    await tab.locator('svg [data-control]').first().waitFor()
    const widths=await tab.evaluate(()=>{
     const root=document.documentElement
     const wheel=deltaY=>{
      root.dispatchEvent(new WheelEvent('wheel',{clientX:240,clientY:120,deltaY,cancelable:true}))
      return root.viewBox.baseVal.width
     }
     return [wheel(4000),wheel(-4000),wheel(4000)]
    })
    assert.deepEqual(widths,[600,150,600])
    await tab.close()
   }
  }
  await p.setViewportSize({width:365,height:820})
  await p.check('#newOnly')
  const revised=await p.evaluate(()=>{
   const menu=document.querySelector('#family')
   let count=0
   for(const option of menu.options){
    menu.value=option.value;menu.onchange()
    count+=document.querySelectorAll('article').length
   }
   return count
  })
  assert.equal(revised,4)
  await p.fill('#find','FIFO')
  await p.selectOption('nav select',{index:1})
  await p.click('#edit')
  await p.fill('input[name=A]','P')
  await p.click('form button')
  assert.equal(await p.locator('form').isHidden(),true)
  await p.fill('#find','')
  await p.uncheck('#newOnly')
  await p.selectOption('#family','16')
  const first=p.locator('article').first()
  await first.scrollIntoViewIfNeeded()
  const before=await first.locator('.pic').boundingBox()
  await p.locator('header button').first().click()
  assert.deepEqual(await first.locator('.code-face').boundingBox(),before)
  assert(!await first.locator('.pic').isVisible())
  assert(await first.locator('pre').evaluate(pre=>pre.scrollHeight>pre.clientHeight))
  assert.match(await p.locator('pre').first().innerText(),/k_\{P/)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),365)
  await first.locator('pre').press('Escape')
  assert(await first.locator('.pic').isVisible())
  await p.locator('.mode-toggle').click()
  assert.equal(await p.locator('html').getAttribute('data-appearance'),'light')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),365)
  const notation=await p.locator('nav select').boundingBox()
  assert(notation.width>=125)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
