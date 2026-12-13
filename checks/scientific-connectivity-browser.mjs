import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import profiles from '../sdk/profiles.cjs';
import {allShowcases} from '../examples/scientific/connectivity-showcases.mjs';

// Use the SDK's pinned Playwright installation, with optional local overrides.
const require=createRequire(new URL('../sdk/package.json',import.meta.url));
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const executablePath=process.env.CHROME_PATH??process.env.CHROMIUM_PATH;
const out=resolve(process.argv[2]??'output/scientific-connectivity');
// Optional third argument is a separate, reviewed screenshot folder. A baseline
// must be captured with the same Chromium build, OS, fonts and device scale.
const baseline=process.argv[3]&&realpathSync(process.argv[3]);
assert.notEqual(realpathSync(out),baseline,'Keep baseline images separate from the output directory');
const sha=data=>createHash('sha256').update(data).digest('hex');
const rows=JSON.parse(readFileSync(join(out,'report.json'),'utf8'));
assert.deepEqual(rows.map(r=>r.id),allShowcases.map(make=>make().id));
const {palette}=profiles.defaultProfile();
const fileUrl=name=>pathToFileURL(join(out,name)).href;

// Runs unchanged in an isolated SVG document and in the inline gallery.
function inspect({colors,original}){
  const roots=document.documentElement.localName==='svg'
    ?[document.documentElement]:[...document.querySelectorAll('.figure > svg')];
  const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
  const problems=[],counts=[];
  const rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')';
  for(const [i,root] of roots.entries()){
    const name=root.querySelector('title').textContent;
    const fail=message=>problems.push(name+' / '+message);
    if(original&&(root!==original[i].root||root.outerHTML!==original[i].markup))fail('SVG replaced or modified');
    const box=root.viewBox.baseVal,rect=root.getBoundingClientRect();
    if(!rect.width||!rect.height)fail('Empty SVG viewport');
    const nodes=[...root.querySelectorAll('[data-node-id]')],edges=[...root.querySelectorAll('[data-edge-id]')];
    counts.push([nodes.length,edges.length]);
    for(const el of [root,...root.querySelectorAll('[color],[stroke],[fill],[marker-end],[href],[xlink\\:href]')]){
      for(const attr of ['color','stroke','fill']){
        const role=el.getAttribute(attr)?.match(/^var\(--md-([a-z]+),/)?.[1];
        if(role&&getComputedStyle(el)[attr]!==rgb(colors[role]))fail(attr+' differs from '+role);
      }
      for(const attr of ['marker-end','href','xlink:href']){
        const value=el.getAttribute(attr);
        if(!value)continue;
        const id=attr==='marker-end'?value.match(/^url\(#([^)]+)\)$/)?.[1]:value.match(/^#(.+)$/)?.[1];
        const target=id&&document.getElementById(id);
        if(!target||!root.contains(target)||(attr==='marker-end'&&target.localName!=='marker'))fail('Broken reference '+value);
      }
    }
    if(getComputedStyle(root).color!==rgb(colors.ink)||getComputedStyle(root.querySelector(':scope > rect')).fill!==rgb(colors.paper))fail('Incorrect ink or paper');
    for(const item of [...nodes,...edges,...root.querySelectorAll('[data-tex]')]){
      const b=item.getBBox();
      if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.x<box.x||b.y<box.y||b.x+b.width>box.x+box.width||b.y+b.height>box.y+box.height)fail('Clipped '+JSON.stringify(item.dataset));
    }
    for(const node of nodes){
      const shape=node.firstElementChild,label=node.querySelector('[data-tex]');
      if(!label)continue;
      const {x,y,width,height}=label.getBBox(),pad=parseFloat(getComputedStyle(shape).strokeWidth)/2;
      if(![x-pad,x+width+pad].every(u=>[y-pad,y+height+pad].every(v=>shape.isPointInFill(new DOMPoint(u,v)))))fail('Label outside '+node.dataset.nodeId);
    }
    const formulas=[...root.querySelectorAll('[data-tex] svg')];
    for(const label of formulas){
      const r=label.getBoundingClientRect();
      if(r.left<rect.left-1||r.right>rect.right+1||r.top<rect.top-1||r.bottom>rect.bottom+1)fail('Clipped formula viewport');
    }
    // Probe each centerline against the padded formula boxes in user units.
    // This catches crossings through labels, independently of arrowhead QA.
    if(!original){
      const labels=formulas.map(label=>label.parentElement.getBBox());
      for(const edge of edges){
        const path=edge.firstElementChild,length=path.getTotalLength();
        const pad=parseFloat(getComputedStyle(path).strokeWidth)/2+.5;
        for(let s=0;s<length;s+=.75){
          const p=path.getPointAtLength(s);
          const index=labels.findIndex(b=>p.x>=b.x-pad&&p.x<=b.x+b.width+pad&&p.y>=b.y-pad&&p.y<=b.y+b.height+pad);
          if(index!==-1){
            fail('Edge '+edge.dataset.edgeId+' crosses '+formulas[index].parentElement.dataset.tex);
            break;
          }
        }
      }
    }
  }
  if(original&&document.documentElement.scrollWidth>innerWidth)problems.push('Horizontal overflow');
  if(ids.length!==new Set(ids).size)problems.push('Duplicate IDs');
  return {counts,problems};
}

const browser=await chromium.launch({headless:true,executablePath});
const report=[],errors=[],network=[];
try{
  const context=await browser.newContext({offline:true,reducedMotion:'reduce',deviceScaleFactor:1});
  context.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  for(const row of rows){
    const filename=row.id+'.svg';
    assert.equal(sha(readFileSync(join(out,filename))),row.sha256,filename);
    await page.goto(fileUrl(filename));
    assert.deepEqual(await page.evaluate(inspect,{colors:palette.light}),{counts:[[row.nodes,row.edges]],problems:[]},filename);
  }
  for(const width of [1280,390]){
    await page.setViewportSize({width,height:900});
    await page.goto(fileUrl('connectivity.html'));
    const button=page.locator('#theme-toggle');
    assert.equal(await page.locator('button').count(),1);
    assert.deepEqual(await page.locator('.figure').evaluateAll(fs=>fs.map(f=>f.dataset.example)),rows.map(r=>r.id));
    const original=await page.evaluateHandle(()=>[...document.querySelectorAll('.figure > svg')].map(root=>({root,markup:root.outerHTML})));
    const hashes={};
    for(const theme of ['light','dark','light']){
      const dark=theme==='dark';
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      assert.equal(await button.getAttribute('aria-pressed'),String(dark));
      assert.equal(await button.textContent(),dark?'Light mode':'Dark mode');
      const result=await page.evaluate(inspect,{colors:palette[theme],original});
      assert.deepEqual(result.problems,[]);
      assert.deepEqual(result.counts,rows.map(r=>[r.nodes,r.edges]));
      const name='browser-'+width+'-'+theme+'.png';
      await page.mouse.move(0,0);
      const png=await page.screenshot({fullPage:true,animations:'disabled'});
      if(hashes[theme]){
        assert.equal(sha(png),hashes.light,'Light pixels changed after toggling back');
        break;
      }
      writeFileSync(join(out,name),png);
      hashes[theme]=sha(png);
      if(baseline)assert.equal(hashes[theme],sha(readFileSync(join(baseline,name))),'Visual regression in '+name);
      await button.click();
    }
    await original.dispose();
    assert.notEqual(hashes.light,hashes.dark);
    assert.deepEqual(errors,[]);
    assert.deepEqual(network,[]);
    report.push({width,svgCount:rows.length,standaloneLight:rows.length,browser:browser.version(),
      sameSvgMarkup:true,sameSvgElements:true,lightRoundTrip:true,themeColorsChecked:true,
      screenshotSha256:hashes,baseline:baseline?'matched':'not supplied',errors,network});
  }
}finally{await browser.close()}
writeFileSync(join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
