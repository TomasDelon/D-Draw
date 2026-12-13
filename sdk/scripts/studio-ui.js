(()=>{
 const $=id=>document.getElementById(id);
 const list=data.studies;
 const drafts=new Map();
 let current=list.find(s=>s.key==='altitude'),format='interactive-svg',theme='light',group='All';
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
  dd.compile(source,format,theme,current.parent).then(result=>{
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
   $('hint').textContent=live?(source.startsWith('space()')?'Drag to orbit. Drag a cutting plane along its normal. Scroll to zoom.':source.startsWith('cut(')?'Drag the plane. Shift-drag to orbit. Scroll to zoom.':result.locked?'Drag along the motion path. Scroll to zoom.':'Drag a control point to explore. Scroll to zoom.'):(format==='animated-svg'?'Looping SVG animation without JavaScript.':'Static poster for print and image viewers.');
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
      const {svg,observations}=dd.sample(source,percent/100,theme);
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
  const i=list.indexOf(current);
  choose(list[(i+delta+list.length)%list.length]);
 }
 function filter(){
  const q=$('search').value.toLowerCase().trim();
  let total=0;
  Array.from($('library').children).forEach((el,i)=>{
   const item=list[i];
   el.hidden=(group!=='All'&&item.group!==group)||![item.key,item.title,item.description,item.source].join(' ').toLowerCase().includes(q);
   if(!el.hidden)total++;
  });
  for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.textContent===group));
  $('count').textContent='Study library ('+total+')';
 }
 async function thumbnails(){
  const selected=theme;
  for(const [i,el] of Array.from($('library').children).entries()){
   const thumb=el.querySelector('img');
   const result=await dd.compile(list[i].source,'static-svg',selected);
   if(selected!==theme)return;
   if(thumb.src)URL.revokeObjectURL(thumb.src);
   thumb.src=blob(result.svg);
  }
 }
 function setTheme(next){
  theme=next;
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
 for(const name of new Set(['All',...list.map(s=>s.group)])){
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
   if(file.size>dd.maxBytes)throw Error('Choose a file smaller than 2 MB');
   const text=await file.text();
   let source=text.trim(),mode='static-svg',palette=theme,parent=null;
   if(file.name.toLowerCase().endsWith('.svg')){
    const result=await dd.recover(text);
    source=result.input;mode=result.format;palette=result.theme;parent=result.revisionId;
   }else if(!file.name.toLowerCase().endsWith('.dd')||source.length>8192)throw Error('Choose a .dd file up to 8192 characters');
   const item={key:'local-'+(list.length+1),title:file.name,group:'Local file',source,parent,description:'Loaded from your device.'};
   list.push(item);$('example').add(new Option(item.title,item.key));
   format=mode;
   if(palette!==theme)setTheme(palette);
   choose(item);
   $('toast').textContent='Opened locally';
  }catch(error){$('toast').textContent=error.message}
 };
 filter();choose(current);thumbnails();
})();
