// Raster check for the *painted* contact. Render the actual SVG and two
// independent silhouettes, so an opaque node cannot conceal a penetrating tip.
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
import {renderGraph,automaton} from '../examples/scientific/connectivity.mjs';

const require=createRequire(new URL('../sdk/package.json',import.meta.url));
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const out=resolve(process.argv[2]??'output/contact');
mkdirSync(out,{recursive:true});
const cases=[];
for(const theme of ['light','dark'])for(const arrowhead of ['open','filled']){
  const profile={vectors:{arrowhead}};
  function add(name,g,edge='e',node='b',custom=profile){
    cases.push({name,theme,arrowhead,edge,node,svg:renderGraph(g,theme,custom).artifact.svg});
  }
  add('parity loop',automaton(),'zero0','q0');
  add('reciprocal',automaton(),'one01','q1');
  add('initial circle',automaton(),null,'q0');
  const box={shape:'box',width:80,height:40,cornerRadius:12};
  function pair(name,at,target={},attrs={},custom){
    add(name,{id:'probe',title:name,nodes:[{id:'a',at},{id:'b',at:[310,175],...target}],
      edges:[{id:'e',from:'a',to:'b',...attrs}]},'e','b',custom);
  }
  pair('horizontal',[90,175]);
  pair('vertical',[310,48],box);
  pair('diagonal',[95,54]);
  pair('rounded corner',[90,65],box);
  pair('dashed bend',[100,225],box,{bend:34,dashed:true});
  pair('heavy stroke',[95,175],{},{width:4},{geometry:{strokeScale:1.6},vectors:{arrowhead,arrowSize:6}});
  add('box loop',{id:'probe',title:'Loop',nodes:[{...box,id:'b',at:[240,150]}],edges:[{id:'e',from:'b',to:'b'}]});
  add('initial box',{id:'probe',title:'Initial',nodes:[{...box,id:'b',at:[240,150],initial:'top'}],edges:[]},null);
}

async function measure({svg,edge,node,zoom}){
  const holder=document.createElement('div');
  holder.innerHTML=svg;
  document.body.replaceChildren(holder);
  const root=holder.querySelector('svg'),shape=root.querySelector('[data-node-id="'+node+'"]').firstElementChild;
  const arrow=edge?root.querySelector('[data-edge-id="'+edge+'"] path'):shape.parentNode.querySelector('line');
  if(!arrow?.hasAttribute('marker-end'))throw Error('Missing arrow');
  const {x,y}=arrow.getPointAtLength(arrow.getTotalLength());
  const size=36*zoom;
  async function raster(mode){
    const layer=root.cloneNode(false);
    for(const defs of root.querySelectorAll(':scope > defs'))layer.append(defs.cloneNode(true));
    if(mode==='composite'){
      layer.append(root.querySelector(':scope > rect').cloneNode(true));
      layer.append(arrow.cloneNode(),shape.cloneNode());
    }else if(mode==='target'){
      const n=shape.cloneNode();
      n.setAttribute('fill','black');
      n.setAttribute('fill-opacity','1');
      layer.append(n);
    }else{
      const a=arrow.cloneNode();
      // Keep marker, suppress shaft. Do not let the shaft hide a short tip.
      if(mode==='marker')a.setAttribute('stroke-opacity','0');
      layer.append(a);
    }
    layer.setAttribute('viewBox',[x-18,y-18,36,36].join(' '));
    for(const k of ['width','height'])layer.setAttribute(k,size);
    const img=new Image(),canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(layer));
    await img.decode();
    ctx.drawImage(img,0,0);
    return mode==='composite'?canvas.toDataURL():ctx.getImageData(0,0,size,size).data;
  }
  const [target,marker,complete,crop]=await Promise.all(['target','marker','complete','composite'].map(raster));
  // Adjacent pixels at >=20% coverage count as contact. Two high-coverage
  // masks at the same pixel count as intrusion. A second 12x pass separates
  // subpixel gaps from anti-aliasing. No renderer geometry is reused.
  let contact=false,markerInside=0,shaftInside=0;
  for(let j=1;j<size-1;j++)for(let i=1;i<size-1;i++){
    const p=4*(j*size+i)+3;
    if(target[p]>178){
      if(marker[p]>178)markerInside++;
      if(complete[p]>178)shaftInside++;
    }
    if(!contact&&marker[p]>=51){
      for(const row of [-size,0,size])for(const col of [-1,0,1])
        if(target[p+4*(row+col)]>=51)contact=true;
    }
  }
  return {crop,contact,markerInside,shaftInside};
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH??process.env.CHROMIUM_PATH});
const results=[];
try{
  const page=await browser.newPage({offline:true});
  for(const {name,theme,arrowhead,...fixture} of cases){
    for(const zoom of [1,12]){
      const {crop,...metrics}=await page.evaluate(measure,{...fixture,zoom});
      const file=[theme,arrowhead,name.replaceAll(' ','-'),zoom].join('-')+'.png';
      writeFileSync(join(out,file),Buffer.from(crop.split(',')[1],'base64'));
      results.push({name,theme,arrowhead,zoom,file,...metrics});
    }
  }
  const failures=results.filter(r=>!r.contact||r.markerInside||r.shaftInside);
  const report={browser:browser.version(),total:results.length,failures:failures.length,results};
  writeFileSync(join(out,'contact.json'),JSON.stringify(report,null,2)+'\n');
  console.log({browser:report.browser,total:report.total,failed:failures.length});
  if(failures.length){
    console.error(failures.slice(0,12));
    process.exitCode=1;
  }
}finally{await browser.close()}
