const {chromium}=require('../../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const mode of ['mist','surface'])for(const width of [990,375]){
   const page=await b.newPage({viewport:{width,height:1700},offline:true})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(pathToFileURL(__dirname+'/../../output/gallery/Polarization.html').href+(mode==='surface'?'?cloud=surface':''))
   const tick=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   await tick()
   for(const tile of await page.locator('section').all()){
    const canvas=tile.locator('canvas'),field=tile.locator('.field')
    const box=await field.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
    async function read(v){
      await page.mouse.click(x+v*box.width*.38,y)
      await tick()
      return canvas.evaluate((el,v)=>{
        const {data}=el.getContext('2d').getImageData(0,0,el.width,el.height)
        if(v===0)el.baseline=data
        let blue=0,amber=0,hash=0,coverage=0,edges=0
        // Count sharp cloud boundaries on the background independently of atom edges.
        for(let i=0;i<data.length;i+=4){
          if(el.baseline[i]===16&&el.baseline[i+1]===16&&el.baseline[i+2]===16){
            if(data[i+1]>30)coverage++
            if(i>=4&&el.baseline[i-3]===16&&Math.abs(data[i+1]-data[i-3])>35)edges++
          }
          const d=data[i+2]-data[i]
          blue+=Math.max(0,d);amber+=Math.max(0,-d)
          hash=(hash*31+data[i])|0
        }
        return {blue,amber,hash,coverage,edges}
      },v)
    }
    const zero=await read(0),plus=await read(1),minus=await read(-1)
    assert.ok(plus.blue>zero.blue&&plus.amber>zero.amber)
    assert.ok(minus.blue>zero.blue&&minus.amber>zero.amber)
    assert.notEqual(plus.hash,minus.hash)
    assert.equal(zero.coverage,0)
    for(const result of [plus,minus]){
      assert.ok(result.coverage>3000,'missing density surfaces')
      if(mode==='surface')assert.ok(result.edges>150,'indistinct surface boundaries')
      else assert.ok(result.edges<10,'abrupt mist boundaries')
    }
    assert.deepEqual(await read(0),zero)
    const area=await canvas.boundingBox(),cx=area.x+area.width/2,cy=area.y+area.height/2
    await page.mouse.move(cx,cy);await page.mouse.down()
    await page.mouse.move(cx+93,cy+56,{steps:5});await page.mouse.up()
    const rotated=await read(0)
    assert.notEqual(rotated.hash,zero.hash)
    await page.mouse.move(cx,cy);await page.mouse.wheel(0,-420)
    await tick()
    assert.notEqual((await read(0)).hash,rotated.hash)
    if(mode==='mist'){
      const enlarged=await read(1)
      assert.ok(enlarged.coverage>3000&&enlarged.edges<10,'rough or missing mist at zoom')
      await read(0)
    }
    await page.mouse.dblclick(cx,cy)
    assert.deepEqual(await read(0),rotated)
   }
   assert.deepEqual(errors,[])
   console.log(mode,width,'passed')
   await page.close()
  }
 }finally{await b.close()}
})()
