const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const dir=__dirname+'/../output/gallery/'
async function test(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1250,height:910}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(dir+'D-Draw.html').href)
  await page.waitForSelector('iframe')
  await page.waitForTimeout(600)
  const count=await page.locator('article').count()
  console.log(count, 'tiles',await page.locator('iframe').count(),'frames')
  assert.ok(count>380)
  await page.screenshot({path:dir+'desktop.png'})
  const tile=page.locator('article').first()
  await tile.getByLabel('Show source').click()
  assert.ok((await tile.locator('pre').innerText()).includes('renderPhysics'))
  await tile.getByLabel('Show figure').click()
  await tile.getByLabel('Enlarge').click()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.large').count(),0)
  for(const [group,width] of [['Definitions',1250],['Automata',1150],['Definitions',390],['Chemistry',960],['Surfaces and curves',1150]]){
   await page.setViewportSize({width,height:900})
   await page.selectOption('select',group)
   await page.waitForTimeout(550)
   await page.screenshot({path:dir+group+width+'.png'})
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   const frame=tile.frameLocator('iframe')
   await frame.locator('svg').first().waitFor({timeout:3000})
   assert.equal(await frame.locator('parsererror').count(),0)
   if(group==='Definitions'){
    const eps=frame.locator('[data-bind="eps"]')
    const box=await eps.locator('circle').first().boundingBox()
    const before=await eps.getAttribute('aria-valuenow')
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2-35,{steps:5})
    await page.mouse.up()
    assert.notEqual(await eps.getAttribute('aria-valuenow'),before)
    await eps.press('End')
    assert.equal(await eps.getAttribute('aria-valuenow'),'0.78')
    assert.ok((await frame.locator('svg').first().textContent()).includes('⌊1/ε⌋ + 1 = 2'))
    assert.equal(await frame.locator('[data-bind]').count(),2)
   }
   if(group==='Automata'){
    const state=frame.locator('[data-step][display="inline"] circle[data-current-state]')
    assert.equal(await state.getAttribute('data-current-state'),'E')
    await frame.locator('svg').first().press('ArrowRight')
    assert.equal(await state.getAttribute('data-current-state'),'O')
   }
   console.log(group,width,await frame.locator('svg').count())
  }
  await page.selectOption('select','@Physics')
  assert.ok(await page.locator('section').count()>=5)
  await page.selectOption('select','')
  await page.fill('input','double pendulum')
  assert.ok(await page.locator('article').count())
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
