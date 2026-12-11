import {list,draw,figure} from '../catalog.mjs';
import {svg} from '../index.mjs';
const $=id=>document.getElementById(id);
const all=list(), dialog=$('viewer'), items=new Map();
const order=['Topology','Surfaces','Spatial curves','Differential geometry','Multivariable calculus','Linear algebra','Analysis','Complex analysis','Differential equations','Numerical analysis','Probability','Statistics','Graph theory','Theoretical computer science','Combinatorics','Fractal geometry','Euclidean geometry','Reference examples','Flashcards'];
const domains=[...new Set([...order,...all.map(i=>i.category)])].filter(cat=>all.some(i=>i.category===cat));
let playing=0;
let theme='dark', filter='All', item, args, xml, transparent=false, pending=0;
const make=(tag,cls,s='')=>{const node=document.createElement(tag);node.className=cls;node.textContent=s;return node};
function blob(data){return new Blob([data],{type:'image/svg+xml;charset=utf-8'})}
function show(img,data){
  if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);
  img.src=URL.createObjectURL(blob(data));
}
function save(content,name){
  const a=make('a','');a.href=URL.createObjectURL(content);a.download=name;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
const adjusted=x=>x.id==='tangent'?{labels:'auto'}:{};
function preview(node){
  if(node.dataset.theme===theme)return;
  const x=items.get(node);
  const source=draw(x.id,adjusted(x),{theme});
  show(node.querySelector('img'),source);
  node.dataset.theme=theme;
}
const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting)preview(e.target);
},{rootMargin:'260px'});
function update(){
  let count=0;
  const q=$('search').value.toLowerCase().trim().split(/\s+/);
  for(const [node,x] of items){
    const matches=filter==='All'||filter==='Flashcards'&&x.source==='Flashcards'||filter==='Components'&&x.component||
      filter==='2'&&x.dimension===2&&x.source!=='Flashcards'||filter==='3'&&x.dimension===3;
    const terms=[x.id,x.title,x.category,x.source,x.component||'',x.description].join(' ').toLowerCase();
    node.hidden=!matches||!!$('domain').value&&x.category!==$('domain').value||!q.every(word=>terms.includes(word));
    if(!node.hidden) count++;
  }
  for(const section of document.querySelectorAll('.domain')){
    const n=section.querySelectorAll('article:not([hidden])').length;
    section.hidden=!n;section.querySelector('h2 span').textContent=n;
  }
  $('count').textContent=count+(count===1?' drawing':' drawings');
  $('empty').hidden=count>0;
}
function setup(){
  for(const cat of domains){
    $('domain').add(new Option(cat,cat));
    const section=make('section','domain'), heading=make('h2','',cat), grid=make('div','gallery');
    heading.append(make('span',''));section.append(heading,grid);$('gallery').append(section);
    for(const x of all.filter(i=>i.category===cat)){
      const card=make('article','example'+(x.source==='Flashcards'?' compact':''));
      card.dataset.id=x.id;items.set(card,x);
      const head=make('div','example-head'), canvas=make('button','drawing'), img=make('img',''),foot=make('div','foot');
      head.append(make('h3','',x.title),make('span','dimension',x.source==='Flashcards'?'Card':x.dimension+'D'));
      card.append(head);if(x.source!=='Flashcards')card.append(make('p','',x.description));
      img.alt=x.title;canvas.setAttribute('aria-label','Open '+x.title);canvas.append(img);canvas.onclick=()=>openFigure(x);
      const edit=make('button','',Object.keys(x.props).length?'Adjust':'Enlarge'),download=make('button','','Download SVG');
      edit.onclick=canvas.onclick;download.onclick=()=>save(blob(draw(x.id,adjusted(x),{theme})),x.id+'.svg');
      foot.append(make('span','',x.component||x.id),edit,download);
      card.append(canvas,foot);grid.append(card);observer.observe(card);
    }
  }
  const empty=make('p','','No matches. Try a different filter or search term.');empty.id='empty';$('gallery').append(empty);update();
}
$('theme').onclick=()=>{
  theme=theme==='dark'?'light':'dark';
  document.body.classList.toggle('light',theme==='light');
  $('theme').textContent=theme==='light'?'Dark mode':'Light mode';
  for(const [node] of items){observer.unobserve(node);observer.observe(node)}
};
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
  filter=b.dataset.view;
  for(const other of document.querySelectorAll('[data-view]'))other.setAttribute('aria-pressed',String(b===other));
  $('domain').value='';update();
};
$('search').oninput=$('domain').onchange=update;
function paint(){
  if(pending)cancelAnimationFrame(pending);
  pending=0;
  try{
    const opts={theme,background:!transparent};
    const scene=figure(item.id,args,opts);
    $('viewer-title').textContent=scene.title??item.title;
    $('canvas').alt=scene.title??item.title;
    xml=svg(scene,opts);
    show($('canvas'),xml);
    $('caption').textContent=scene.description??(item.source==='Flashcards'?'':item.description);
    $('status').textContent='';
    const props=JSON.stringify(args),settings=JSON.stringify(opts);
    $('snippet').textContent=item.component?
      'import { '+item.component+', svg } from "./index.mjs"\n\nconst drawing = '+item.component+'('+props+')\nconst image = svg(drawing, '+settings+')':
      'import { draw } from "./catalog.mjs"\n\nconst image = draw("'+item.id+'", '+props+', '+settings+')';
    $('copy').textContent='Copy code';
    $('save').disabled=$('png').disabled=$('copy').disabled=false;
  }catch(e){
    $('status').textContent=e.message;
    $('save').disabled=$('png').disabled=$('copy').disabled=true;
  }
}
function controls(){
  $('params').replaceChildren();
  for(const [key,spec] of Object.entries(item.props)){
    const group=make('div',''),label=make('label','',spec.label),out=make('output','');
    const input=make(spec.enum?'select':'input','');
    input.id='p-'+key;label.htmlFor=input.id;
    if(spec.enum)for(const v of spec.enum)input.add(new Option(v[0].toUpperCase()+v.slice(1),v));
    else {input.type='range';input.min=spec.minimum;input.max=spec.maximum;input.step=spec.step;label.append(out)}
    if(item.id==='binomial-study'&&key==='highlight')input.max=args.n??item.props.n.default;
    input.value=args[key]??(item.id==='binomial-study'&&key==='highlight'?Math.min(spec.default,args.n??item.props.n.default):spec.default);
    out.textContent=input.value;
    input.oninput=()=>{
      stop();
      args[key]=spec.enum?input.value:Number(input.value);
      out.textContent=input.value;
      if(item.id==='binomial-study'&&key==='n'){
        const h=$('p-highlight');h.max=args.n;args.highlight=Math.min(Number(h.value),args.n);h.value=args.highlight;h.parentElement.querySelector('output').textContent=h.value;
      }
      if(item.id==='normal-area'){
        const other=key==='hi'?'lo':'hi',o=$('p-'+other);
        if(Number($('p-lo').value)>=Number($('p-hi').value)){
          const gap=key==='hi'?-0.05:0.05;
          o.value=(args[key]+gap).toFixed(2);args[other]=Number(o.value);
          if(args[key]===args[other]){
            input.value=(args[other]-gap).toFixed(2);args[key]=Number(input.value);out.textContent=input.value;
          }
          o.parentElement.querySelector('output').textContent=o.value;
        }
      }
      if(!pending)pending=requestAnimationFrame(paint);
    };
    group.append(label,input);$('params').append(group);
  }
}
function openFigure(x){
  stop();
  item=x;args=adjusted(x);transparent=false;
  if(['sphere-study','paraboloid-section-study','linear-map-study'].includes(x.id)&&innerWidth<560)args.layout='stack';
  $('play').hidden=x.id!=='sphere-study';
  $('transparent').setAttribute('aria-pressed','false');
  $('viewer-title').textContent=x.title;$('canvas').alt=x.title;
  $('reset').hidden=!Object.keys(x.props).length;$('code').open=false;
  controls();paint();dialog.showModal();dialog.scrollTop=0;
}
$('close').onclick=()=>dialog.close();
function stop(){
  if(playing) cancelAnimationFrame(playing);
  playing=0;
  $('play').textContent='Play';
}
$('play').onclick=()=>{
  if(playing) return stop();
  const slider=$('p-height');
  const angle=Math.acos(Number(slider.value)/.95);
  const start=performance.now();
  $('play').textContent='Pause';
  function tick(time){
    const h=Number((.95*Math.cos(angle+2*Math.PI*(time-start)/7000)).toFixed(2));
    if(h!==args.height){
      args.height=h;
      slider.value=h;
      slider.parentElement.querySelector('output').textContent=slider.value;
      paint();
    }
    playing=requestAnimationFrame(tick);
  }
  playing=requestAnimationFrame(tick);
};
$('reset').onclick=()=>{stop();args={};controls();paint()};
$('transparent').onclick=()=>{transparent=!transparent;$('transparent').setAttribute('aria-pressed',String(transparent));paint()};
dialog.addEventListener('close',()=>{stop();if(pending)cancelAnimationFrame(pending);pending=0;URL.revokeObjectURL($('canvas').src);});
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
$('save').onclick=()=>{stop();if(pending)paint();save(blob(xml),item.id+'.svg')};
$('png').onclick=async()=>{
  stop();
  if(pending)paint();
  const name=item.id,svg=xml;
  const canvas=make('canvas',''),img=new Image(),u=URL.createObjectURL(blob(svg));
  try{
    img.src=u;await img.decode();
    const [, ,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    canvas.width=w*3;canvas.height=h*3;canvas.getContext('2d').drawImage(img,0,0,w*3,h*3);
    canvas.toBlob(b=>b?save(b,name+'.png'):$('status').textContent='PNG encoding failed.');
  }catch(e){$('status').textContent='PNG encoding failed. '+e.message}
  finally{URL.revokeObjectURL(u)}
};
$('copy').onclick=async()=>{
  stop();
  try{await navigator.clipboard.writeText($('snippet').textContent);$('copy').textContent='Copied'}
  catch{const r=document.createRange();r.selectNodeContents($('snippet'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('copy').textContent='Selected. Copy with keyboard'}
};
setup();
const selected=all.find(x=>x.id===location.hash.slice(1));
if(selected)openFigure(selected);
