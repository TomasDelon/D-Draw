(()=>{
 const $=id=>document.getElementById(id);
 if(/^https?:$/.test(location.protocol))$('wordmark').href='./#home';
 const list=data.studies;
 const appearance=createAppearance(data.themes.dark.design.palette);
 // A recovered document can override the website's preferred colors.
 const colors=()=>current.palette?.[theme]??appearance.settings().colors;
 const selection=['oblique-sphere','ring-section','screw-section','torus','wave-surface','twisted-band','altitude','rotation','inversion','cycle-plane-line-circle','thales','varignon',
  'projection','addition','phasor','tangent','rotating-chords','arc-start','secant-contact','cycle-space-perpendicular'];
 const featured=new Set(selection);
 const order=key=>featured.has(key)?selection.indexOf(key):selection.length;
 list.sort((a,b)=>order(a.key)-order(b.key));
 const drafts=new Map();
 let current=list.find(s=>s.key==='oblique-sphere'),format='interactive-svg',theme=appearance.mode,group='Mathematics';
 let serial=0,timer;
 const blob=(text,type='image/svg+xml')=>URL.createObjectURL(new Blob([text],{type}));
 function download(id,text,name){
  const a=$(id);
  if(a.hasAttribute('href'))URL.revokeObjectURL(a.href);
  a.removeAttribute('href');
  a.setAttribute('aria-disabled',String(!text));
  if(text){a.href=blob(text,id==='raw'?'text/plain':'image/svg+xml');a.download=name}
 }
 function invalidate(){
  serial++;
  clearTimeout(timer);
  $('status').className='status';
  $('status').textContent='Checking source…';
  download('plain');download('portable');download('still');
  $('timeline').hidden=$('inspect').hidden=true;
  download('raw',$('source').value,current.key+'.dd');
 }
 function refresh(){
  invalidate();
  const id=serial,source=$('source').value.trim(),key=current.key;
  const edited=source!==current.source;
  $('category').textContent=current.group+(edited?' / Edited':'');
  $('title').textContent=edited?'Custom drawing':current.title;
  $('description').textContent=edited?'The preview follows your source. Reset restores the original study.':current.description;
  $('reset').disabled=!edited;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===format)));
  dd.compile(source,format,theme,current.parent,colors()).then(result=>{
   if(id!==serial)return;
   const live=format==='interactive-svg';
   const el=document.createElement(live?'iframe':'img');
   if(live)el.setAttribute('sandbox','allow-scripts');
   el.title=$('title').textContent;
   if(!live)el.alt=el.title;
   const previous=$('preview').firstElementChild;
   el.src=blob(result.svg);
   $('preview').replaceChildren(el);
   if(previous)URL.revokeObjectURL(previous.src);
   $('hint').textContent=live?gestureHint(source,result):format==='animated-svg'?'SVG animation without JavaScript.':'Static poster for print and image viewers.';
   $('bytes').textContent=new TextEncoder().encode(result.svg).length.toLocaleString('en-US')+' bytes';
   $('status').className='status good';
   $('status').textContent=!result.portable?'Editable export requires a secure browser context.':result.warnings.length?'Rendered. '+result.warnings[0]+'.':'Ready to export';
   const name=key+'-'+format.split('-')[0];
   if(format==='animated-svg'){
    $('timeline').hidden=false;
    $('phase').value=0;
    $('position').textContent='Loop';
    $('phase').oninput=()=>{
     if(id!==serial)return;
     const percent=Number($('phase').value);
     try{
      const {svg,observations}=dd.sample(source,percent/100,theme,colors());
      URL.revokeObjectURL(el.src);
      el.src=blob(svg);
      $('position').textContent=percent+'%';
      $('inspect').hidden=false;
      $('values').textContent=JSON.stringify(observations,null,2);
      $('hint').textContent='Paused on a calculated frame. SVG exports keep the full loop.';
      download('still',svg,key+'-'+percent+'.svg');
     }catch(error){
      download('still');
      $('inspect').hidden=true;
      $('hint').textContent=error.message;
     }
    };
   }
   download('plain',result.svg,name+'.svg');
   download('portable',result.portable,name+'-editable.svg');
  }).catch(error=>{
   if(id!==serial)return;
   $('status').textContent=error.message;
   $('status').className='status bad';
   $('hint').textContent='Showing the last valid drawing. Fix the source to export.';
   $('bytes').textContent='';
  });
 }
 function choose(item){
  $('toast').textContent='';
  if(item!==current&&item.mode)format=item.mode;
  current=item;
  $('example').value=item.key;
  $('source').value=drafts.get(item.key)??item.source;
  for(const button of $('library').children)button.setAttribute('aria-pressed',String(button.dataset.key===item.key));
  refresh();
 }
 function browse(delta){
  const visible=list.filter((_,i)=>!$('library').children[i]?.hidden);
  if(!visible.length)return;
  const i=visible.indexOf(current);
  choose(visible[i<0?(delta>0?0:visible.length-1):(i+delta+visible.length)%visible.length]);
 }
 function filter(){
  const q=$('search').value.toLowerCase().trim();
  let total=0;
  Array.from($('library').children).forEach((el,i)=>{
   const item=list[i];
   const excluded=group==='Mathematics'?!q&&!featured.has(item.key):group!=='All'&&item.group!==group;
   el.hidden=excluded||![item.key,item.title,item.description,item.source].join(' ').toLowerCase().includes(q);
   if(!el.hidden)total++;
  });
  for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.textContent===group));
  $('count').textContent='Study library ('+total+')';
 }
 // Fit only compiler-generated gallery posters. The editable document keeps
 // the full coordinate window needed for motion and dragging.
 function thumbnail(svg){
  const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
  const poster=root.querySelector('#md-poster');
  if(!poster)return svg;
  const background=poster.firstElementChild;
  if(background?.localName==='rect')background.remove();
  root.style.cssText='position:fixed;visibility:hidden;pointer-events:none';
  document.body.append(root);
  try{
   const {x,y,width,height}=poster.getBBox();
   if(!width&&!height)return svg;
   const pad=Math.max(18,Math.max(width,height)*.08);
   const view=[x-pad,y-pad,width+2*pad,height+2*pad];
   return svg.replace(/^<svg[^>]*>/,tag=>tag.replace(/ (width|height)="[^"]*"/g,'')
    .replace(/viewBox="[^"]*"/,'viewBox="'+view.join(' ')+'"'));
  }finally{root.remove()}
 }
 // Build expensive surface thumbnails only when they enter the library viewport.
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   const el=entry.target;
   observer.unobserve(el);
   const item=list[+el.dataset.index];
   try{
    const thumb=el.querySelector('img');
    const {svg}=dd.sample(item.source,0,theme,appearance.settings().colors);
    if(thumb.src)URL.revokeObjectURL(thumb.src);
    thumb.src=blob(item.key.startsWith('gallery-')?svg:thumbnail(svg));
   }catch(error){el.title=error.message}
  }
 },{rootMargin:'140px'});
 function thumbnails(){
  observer.disconnect();
  for(const [i,el] of Array.from($('library').children).entries()){
   el.dataset.index=i;
   observer.observe(el);
  }
 }
 function setTheme(next){
  theme=next;
  if(appearance.mode!==theme)appearance.update(appearance.name,theme);
  document.body.classList.toggle('dark',theme==='dark');
  $('theme').textContent=theme==='light'?'Dark theme':'Light theme';
  thumbnails();
 }
 for(const item of list){
  $('example').add(new Option(item.title,item.key));
  const card=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span');
  card.dataset.key=item.key;
  img.alt='';label.textContent=item.title;card.append(img,label);
  card.onclick=()=>{choose(item);window.scrollTo(0,0)};
  $('library').append(card);
 }
 for(const name of new Set(['Mathematics',...list.map(s=>s.group),'All'])){
  const b=document.createElement('button');
  b.textContent=name;b.onclick=()=>{group=name;filter()};
  $('filters').append(b);
 }
 $('example').onchange=()=>choose(list.find(s=>s.key===$('example').value));
 $('search').oninput=filter;
 $('previous').onclick=()=>browse(-1);
 $('next').onclick=()=>browse(1);
 $('theme').onclick=()=>{setTheme(theme==='light'?'dark':'light');refresh()};
 for(const button of document.querySelectorAll('[data-mode]'))button.onclick=()=>{format=button.dataset.mode;refresh()};
 $('source').oninput=()=>{
  $('toast').textContent='';
  drafts.set(current.key,$('source').value);
  invalidate();timer=setTimeout(refresh,240);
 };
 $('source').onkeydown=event=>{
  if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();refresh()}
 };
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('source').value);$('toast').textContent='Copied source'}
  catch{$('source').select();$('toast').textContent='Press Ctrl or Cmd + C'}
 };
 $('resume').onclick=refresh;
 $('reset').onclick=()=>{drafts.delete(current.key);choose(current)};
 $('open').onclick=()=>$('file').click();
 $('file').onchange=async()=>{
  const file=$('file').files[0];
  if(!file)return;
  $('file').value='';
  try{
   if(file.size>dd.maxBytes)throw Error('Choose a drawing up to 6 MiB');
   const text=await file.text();
   let source=text.trim(),mode='static-svg',palette=theme,parent=null,profile;
   if(file.name.toLowerCase().endsWith('.svg')){
    const result=await dd.recover(text);
    source=result.input;mode=result.format;palette=result.theme;parent=result.revisionId;profile=result.palette;
   }else if(!file.name.toLowerCase().endsWith('.dd')||source.length>8192)throw Error('Choose a .dd file up to 8192 characters');
   const item={key:'local-'+(list.length+1),title:file.name,group:'Local file',source,parent,palette:profile,description:'Loaded from your device.'};
   list.push(item);$('example').add(new Option(item.title,item.key));
   format=mode;
   if(palette!==theme)setTheme(palette);
   choose(item);
   $('toast').textContent='Opened locally';
  }catch(error){$('toast').textContent=error.message}
 };
 filter();choose(current);setTheme(theme);
})();

function gestureHint(source,result){
 const family=__load('sdk/drawing-family.cjs');
 const lab=__load('sdk/lab.cjs').parse(source)?.spec.name;
 const camera=' Scroll to zoom. Alt-drag to pan. Home resets.';
 if(lab){
  const gesture={
   tangentPlane:'Drag the point or the direction handle. Drag the background to orbit.',
   frenet:'Drag the point along the curve or the background to orbit.',
   level3:'Drag the plane vertically or the background to orbit.',
   waves:'Drag the vector tip or scrub along the waveform.',
   optics:'Drag the incoming ray.',
   pendulum:'Drag the bob along its arc.'
  }[lab]||'Drag the highlighted geometry.';
  return gesture+' Space plays or pauses.'+camera;
 }
 if(family.section(source)||source.startsWith('cut('))return 'Drag the plane. Shift-drag to orbit.'+camera;
 if(family.equation(source)||source.startsWith('space()'))return 'Drag to orbit.'+camera;
 if(source.startsWith('gallery(')){
  if(result.svg.includes('Drag the surface'))return 'Drag the surface to orbit or the section to change its parameter.'+camera;
  if(result.svg.includes('Press M'))return 'Drag to orbit. Press M for material.'+camera;
  if(result.svg.includes('Drag horizontally'))return 'Drag horizontally to vary the parameter.'+camera;
  return 'Drag to pan. Scroll to zoom. Home resets.';
 }
 return (result.locked?'Drag along the motion path.':'Drag a control point to explore.')+' Scroll to zoom.';
}
