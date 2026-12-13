import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {generateDiagram:generate,prepareDirect,acceptDirect} = require('./generation.cjs');
const {composeHybrid} = require('./hybrid.cjs');
const out = new URL('./output/hybrid/',import.meta.url);
mkdirSync(out,{recursive:true});
const options = {format:'static-svg'};
const {profileHash,theme} = prepareDirect(options);
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Fixture</title><rect id="md-poster" width="20" height="20" fill="#de116c"/></svg>';
const artifact = acceptDirect({kind:'direct-svg',id:'mark',profileHash,theme,svg,...options},options);
const base = generate('vector'), poster = generate('vector',options);
const baseURL = new URL('base.svg',out);
writeFileSync(baseURL, base.svg);
const results = {};
for (const name of process.argv.length>2 ? process.argv.slice(2) : ['chromium','firefox','webkit']) {
  let browser;
  const errors=[], requests=[], tests=[];
  try {
    const executablePath = process.env[name.toUpperCase()+'_PATH'];
    browser = await pw[name].launch({headless:true,...(executablePath?{executablePath}:{})});
    const ctx = await browser.newContext({viewport:{width:900,height:680}});
    await ctx.route(/^https?:/,route=>{requests.push(route.request().url());return route.abort()});
    const page = await ctx.newPage();
    const pixels = await ctx.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>errors.push(e.message));
    async function openLive(url) {
      await page.goto(url.href);
      await page.waitForFunction(()=>document.documentElement.mathDiagram);
    }
    async function painted(label) {
      const box = await page.evaluate(()=>{
        const group = document.querySelector('svg[data-md-portable] > [data-md-hybrid]') ||
          document.querySelector('[data-md-hybrid]');
        const image = group.querySelector('image');
        const {x,y,width,height} = image.getBoundingClientRect();
        return {x:Math.round(x+width/2),y:Math.round(y+height/2),
          hit:group.contains(document.elementFromPoint(x+width/2,y+height/2))};
      });
      assert.equal(box.hit,false,label+' intercepted a pointer');
      // A DOM node alone does not establish that the nested SVG painted.
      const bytes = await page.screenshot({clip:{x:box.x-2,y:box.y-2,width:4,height:4}});
      const rgb = await pixels.evaluate(async url=>{
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img,0,0);
        return [...ctx.getImageData(2,2,1,1).data];
      },'data:image/png;base64,'+bytes.toString('base64'));
      assert.deepEqual(rgb,[222,17,108,255],label+' missing inset');
      tests.push(label);
    }
    await openLive(baseURL);
    const anchor = await page.evaluate(()=>{
      const root=document.documentElement;
      const r=root.querySelector('#md-handle-vectorX').getBoundingClientRect();
      const point=root.createSVGPoint();
      point.x=r.x+r.width/2;point.y=r.y+r.height/2;
      const p=point.matrixTransform(root.getScreenCTM().inverse());
      return {x:p.x-10,y:p.y-10};
    });
    const layers = [{artifact,...anchor,width:20,height:20},
      {artifact:generate('triangle',options),x:6,y:6,width:90,height:60}];
    const save = (label,data)=>{
      const file = new URL(name+'-'+label+'.svg',out);
      writeFileSync(file,data);
      return file;
    };
    await openLive(save('live',composeHybrid(base,layers).svg));
    await painted('mounted');
    const initial=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot());
    const b=await page.locator('#md-handle-vectorX').boundingBox();
    const x=b.x+b.width/2, y=b.y+b.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x-60,y,{steps:10});
    await page.mouse.up();
    const after=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot());
    assert.notDeepEqual(after.parameters,initial.parameters,'pointer drag through overlay');
    assert.deepEqual(await page.evaluate(()=>document.documentElement.mathDiagram.undo()),initial);
    tests.push('drag through inset and undo');
    const current=await page.evaluate(()=>{
      const api=document.documentElement.mathDiagram;
      api.setParameters({vectorX:-1.2});
      api.setTheme('dark');
      return api.exportSVG();
    });
    assert(!current.includes('<script') && current.includes('data-md-hybrid'));
    await painted('after theme and parameter changes');
    await page.evaluate(()=>document.documentElement.mathDiagram.destroy());
    assert.equal(await page.locator('[data-md-hybrid]').count(),1);
    await painted('destroy and restore poster');
    await page.goto(save('export',current).href);
    await painted('current-state export');
    await page.goto(save('poster',composeHybrid(poster,layers).svg).href);
    await painted('static document');
    await openLive(save('study',composeHybrid(generate('turn',{compress:false}),layers).svg));
    await painted('uncompressed study');
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    results[name]={version:browser.version(),passed:true,tests,requests,errors};
  } catch(error) {
    results[name]={passed:false,tests,requests,errors,failure:String(error.stack||error).slice(0,1200)};
    process.exitCode=1;
  } finally {
    await browser?.close();
  }
}
writeFileSync(new URL('browser.json',out),JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results,null,2));
