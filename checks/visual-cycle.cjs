// Offline visual evidence for all currently available cycle studies.
// Run from the repository root with the local browser environment sourced.
const fs = require('node:fs');
const path = require('node:path');
const {generateDiagram} = require('../sdk');
const {chromium} = require('../sdk/node_modules/playwright');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'sdk/examples/studies');
const out = path.join(root, 'output/cycle/visual');
const files = fs.readdirSync(source).filter(x => /^cycle-.*\.dd$/.test(x)).sort();
const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
(async () => {
  if (!files.length) throw Error('No cycle studies found');
  fs.mkdirSync(out, {recursive:true});
  const browser = await chromium.launch({headless:true, args:['--no-sandbox'], ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {})});
  const report = {generated:new Date().toISOString(), browser:browser.version(), studies:files.length, limitations:'Initial static SVG only; text bounding rectangles can overstate glyph overlap. Edge hits sample path centerlines at roughly 3 CSS pixels and can include intentional label-on-edge placements. Other marks, clipping paths, motion, interaction, and other browsers are not checked.', cases:[], errors:[]};
  try {
    for (const theme of ['light','dark']) for (const width of [320,720]) {
      const page = await browser.newPage({viewport:{width:width+40,height:800},deviceScaleFactor:1});
      await page.route(/^https?:/, route => route.abort());
      const cards = [];
      for (const file of files) {
        try {
          const svg = generateDiagram(fs.readFileSync(path.join(source,file),'utf8'), {format:'static-svg',theme}).svg;
          await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${width}px;height:auto}</style>${svg}`);
          const metrics = await page.evaluate(() => {
            const svg = document.querySelector('svg'), canvas = svg.getBoundingClientRect();
            const rect = r => ({x:r.x-canvas.x,y:r.y-canvas.y,width:r.width,height:r.height});
            const visible = el => {const s=getComputedStyle(el);return s.display!=='none' && s.visibility!=='hidden' && +s.opacity!==0 && el.getClientRects().length;};
            const labels = [...svg.querySelectorAll('text')].filter(el => visible(el) && !el.closest('[aria-hidden="true"]')).map((el,i) => ({id:i,text:el.textContent.trim(),box:rect(el.getBoundingClientRect())})).filter(x => x.text && x.box.width && x.box.height);
            const offCanvas = labels.filter(({box:b}) => b.x < -0.5 || b.y < -0.5 || b.x+b.width > canvas.width+0.5 || b.y+b.height > canvas.height+0.5);
            const overlaps=[];
            for(let i=0;i<labels.length;i++) for(let j=i+1;j<labels.length;j++) {const a=labels[i].box,b=labels[j].box, w=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x),h=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);if(w>1&&h>1&&w*h/Math.min(a.width*a.height,b.width*b.height)>.05) overlaps.push({a:labels[i].text,b:labels[j].text,area:+(w*h).toFixed(1)});}
            const edgeHits=[];
            for(const p of svg.querySelectorAll('path')) {
              if(!visible(p) || p.closest('defs,marker,clipPath,mask') || !p.getTotalLength) continue;
              const g=p.closest('[id*="-edge-"]'); if(!g) continue;
              let len;try{len=p.getTotalLength()}catch{continue} const matrix=p.getScreenCTM();if(!matrix)continue;
              const n=Math.min(1000,Math.max(2,Math.ceil(len/3)));
              for(const label of labels){let hits=0;for(let i=0;i<=n;i++){const q=p.getPointAtLength(len*i/n).matrixTransform(matrix),b=label.box,x=q.x-canvas.x,y=q.y-canvas.y;if(x>b.x&&x<b.x+b.width&&y>b.y&&y<b.y+b.height)hits++;}if(hits>=2)edgeHits.push({label:label.text,edge:g.id,samples:hits});}
            }
            return {canvas:{width:canvas.width,height:canvas.height},labelCount:labels.length,offCanvas,overlaps,edgeHits};
          });
          report.cases.push({file,theme,width,...metrics});
          cards.push(`<article><h2>${escape(file)}</h2><div class="art">${svg}</div><p>${metrics.labelCount} labels · ${metrics.offCanvas.length} outside · ${metrics.overlaps.length} label overlaps · ${metrics.edgeHits.length} edge hits</p></article>`);
        } catch(e) {report.errors.push({file,theme,width,error:String(e.stack||e)});cards.push(`<article><h2>${escape(file)}</h2><pre>${escape(String(e))}</pre></article>`);}
      }
      await page.setViewportSize({width:width+40,height:800});
      await page.setContent(`<style>body{margin:10px;background:${theme==='dark'?'#181c24':'#eee'};color:${theme==='dark'?'#eee':'#222'};font:14px system-ui}article{margin:0 0 16px}h2{font-size:14px;margin:0 0 4px}p{margin:3px 0}.art{width:${width}px;background:${theme==='dark'?'#10141c':'white'}}svg{display:block;width:100%;height:auto}</style>${cards.join('')}`);
      await page.screenshot({path:path.join(out,`${theme}-${width}.png`),fullPage:true});
      await page.close();
    }
  } finally {await browser.close();fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(report,null,2)+'\n');}
  console.log(`${files.length} studies; ${report.cases.length} cases; ${report.errors.length} errors; evidence: ${out}`);
  if(report.errors.length) process.exitCode=1;
})().catch(error=>{console.error(error);process.exitCode=1});
