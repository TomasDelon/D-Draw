const groups=Array.from(new Set(cases.map(c=>c.group)));
cases.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
const visited=new Set(),states=new Map(),pad=n=>String(n).padStart(2,'0');
let demo,player,current=0,level=1,lastEquations='',linked='',formulaInfo={};
// Keep the expression DOM stable while pointer-driven values update.
const equationFocus=presentation.focusTimer((k,d)=>{
 eq.classList.toggle('tracing',!!d);
 for(const t of eq.querySelectorAll('[data-term]'))t.classList.toggle('active',t.dataset.term===k);
});
function describe(k,links,marker){
 linked=k&&links[k]?k:'';
 equationFocus.set(linked,'hover');equationFocus.refresh();
 const [label,desc]=links[linked]||['',''];
 $('property').textContent=marker||label;$('explain').textContent=desc;
}
function equations(rows,links){
 formulaInfo=links;
 const next=JSON.stringify([rows,Object.keys(links)]);
 if(next===lastEquations)return;
 lastEquations=next;
 for(const [i,row] of rows.entries()){
  const line=eq.children[i]||document.createElement('div');if(!line.isConnected)eq.append(line);
  for(const [j,term] of row.entries()){
   const [k,s,c]=Array.isArray(term)?term:['',String(term),'ink'];
   const enabled=!!k&&!!links[k],tag=enabled?'BUTTON':'SPAN';
   let t=line.children[j];
   if(!t||t.tagName!==tag){const n=document.createElement(tag);if(t)t.replaceWith(n);else line.append(n);t=n}
   if(enabled){t.dataset.term=k;t.type='button';t.className='term';t.setAttribute('aria-label',s+'. '+links[k].join('. '))}
   else{t.removeAttribute('data-term');t.removeAttribute('aria-label');t.className='formula-text'}
   t.style.color=color(c||'ink');presentation.setTerm(t,s,quantityRanges(demo.id,k,s,i,j));
  }
  while(line.children.length>row.length)line.lastChild.remove();
 }
 while(eq.children.length>rows.length)eq.lastChild.remove();
 equationFocus.refresh();
}
function termAt(target){return target?.closest?.('button[data-term]')}
function link(t){player?.action('link',t?.dataset.term||'')}
eq.addEventListener('pointerover',e=>{const t=termAt(e.target);if(e.pointerType!=='touch'&&t&&t!==termAt(e.relatedTarget))link(t)});
eq.addEventListener('pointerout',e=>{const t=termAt(e.target);if(e.pointerType!=='touch'&&t&&t!==termAt(e.relatedTarget))link(null)});
eq.addEventListener('focusin',e=>link(termAt(e.target)));
eq.addEventListener('focusout',e=>{if(termAt(e.target)!==termAt(e.relatedTarget))link(null)});
let timeout;
eq.addEventListener('click',e=>{const t=termAt(e.target);if(!t)return;link(t);clearTimeout(timeout);timeout=setTimeout(()=>link(null),2200)});
function status(z,p,back,forward){
 level=z;
 $('fit').textContent=Math.round(z*100)+'%';$('out').disabled=z<=1.000001;$('in').disabled=z>=(demo.native?6:4);
 $('undo').disabled=!back;$('redo').disabled=!forward;$('redo').hidden=!forward;
 $('magnet').hidden=demo.native?!Object.keys(demo.snaps||{}).length:demo.snapping===false;
 for(const [i,b]of [...$('presets').querySelectorAll('button')].entries()){
  const values=demo.presets[i][1];
  const selected=Object.entries({...demo.initial,...values}).every(([k,v])=>p[k]===v);
  b.setAttribute('aria-pressed',String(selected));
 }
}
function download(source){
 const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
 const a=document.createElement('a');a.href=url;a.download='math-'+demo.id+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function showList(){
 const q=$('search').value.toLowerCase().trim(),list=$('list');
 list.replaceChildren();
 for(const group of groups){
  const groupCases=cases.filter(d=>d.group===group&&(!q||[group,d.title,d.hint,d.note,...d.presets.map(p=>p[0])].join(' ').toLowerCase().includes(q)));
  if(!groupCases.length)continue;
  const title=document.createElement('h3');title.textContent=group;list.append(title);
  for(const d of groupCases){
   const i=cases.indexOf(d),b=document.createElement('button'),n=document.createElement('span');
   n.textContent=pad(i+1);b.append(n,d.title);b.dataset.id=d.id;
   if(visited.has(d.id))b.className='seen';
   if(i===current)b.setAttribute('aria-current','page');
   b.onclick=()=>go(i);list.append(b);
  }
 }
 if(!list.children.length)list.textContent='No matches. Try “angle” or “area”.';
}
function go(index){
 clearTimeout(timeout);document.body.classList.remove('open');
 current=(index+cases.length)%cases.length;
 if(player){states.set(demo.id,player.snapshot());player.destroy();player=null}
 demo=cases[current];visited.add(demo.id);
 $('title').textContent=demo.title;$('group').textContent=demo.group;
 $('hint').textContent=demo.hint;$('note').textContent=demo.note;
 $('currentGuide').textContent=demo.hint+' '+demo.note;
 $('index').textContent=pad(current+1)+' / '+cases.length;
 $('count').textContent=cases.length;
 $('progress').textContent=visited.size+' of '+cases.length+' diagrams opened';
 $('unseen').style.visibility=visited.size===cases.length?'hidden':'visible';
 $('presets').replaceChildren();const label=document.createElement('span');label.textContent='Try a case';$('presets').append(label);
 demo.presets.forEach(([s,v])=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>player.action('preset',v);$('presets').append(b)});
 $('search').value='';showList();
 const b=$('list').querySelector('[aria-current]');
 if(b&&b.offsetTop+b.offsetHeight>$('list').scrollTop+$('list').offsetHeight)$('list').scrollTop=b.offsetTop-$('list').offsetHeight/2;
 else if(b&&b.offsetTop<$('list').scrollTop+100)$('list').scrollTop=Math.max(0,b.offsetTop-180);
 $('more').open=false;eq.replaceChildren();lastEquations='';level=1;describe('',{},'');status(1,{},false,false);
 player=(demo.native?mountNative:mountStudy)(demo,states.get(demo.id));
 try{history.replaceState(null,'','#'+demo.id)}catch{}
 window.scrollTo(0,0);
}
$('search').oninput=showList;
$('search').onkeydown=e=>{if(e.key==='Enter')$('list').querySelector('button')?.click()};
$('prev').onclick=()=>go(current-1);$('next').onclick=()=>go(current+1);
$('unseen').onclick=()=>go(cases.findIndex(d=>!visited.has(d.id)));
$('menu').onclick=()=>{document.body.classList.add('open');$('search').focus()};
$('closeList').onclick=$('shade').onclick=()=>document.body.classList.remove('open');
$('help').onclick=()=>$('guide').showModal();
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
let themeMode='auto',resolvedTheme='light';
try{const saved=localStorage.getItem('math-diagrams-theme');if(['auto','light','dark'].includes(saved))themeMode=saved}catch{}
function applyTheme(mode,refresh=true){
 themeMode=mode;const previous=resolvedTheme;resolvedTheme=mode==='auto'?(systemTheme.matches?'dark':'light'):mode;
 Object.assign(colors,resolvedTheme==='dark'?darkColors:lightColors);document.documentElement.dataset.theme=resolvedTheme;
 $('theme').value=mode;$('theme-icon').setAttribute('href',resolvedTheme==='dark'?'#i-moon':'#i-sun');
 try{localStorage.setItem('math-diagrams-theme',mode)}catch{}
 if(refresh&&player&&previous!==resolvedTheme){
  lastEquations='';equationFocus.clear();
  if(demo.native){const saved=player.snapshot();player.destroy();player=mountNative(demo,saved)}else player.action('theme');
 }
}
$('theme').onchange=e=>applyTheme(e.target.value);
systemTheme.addEventListener('change',()=>{if(themeMode==='auto')applyTheme('auto')});
$('reading').onchange=e=>{document.documentElement.dataset.presentation=e.target.checked?'reading':'explore';equationFocus.clear();player?.action('presentation')};
applyTheme(themeMode,false);
for(const id of ['undo','redo','reset','save','in','out','fit'])$(id).onclick=()=>{player.action(id);if(['redo','reset','save'].includes(id))$('more').open=false};
addEventListener('pointerdown',e=>{if($('more').open&&!$('more').contains(e.target))$('more').open=false});
for(const id of ['snap','tips'])$(id).onchange=()=>player.action(id,$(id).checked);
for(const b of document.querySelectorAll('button[aria-label]'))b.title=b.getAttribute('aria-label');
addEventListener('keydown',e=>{
 if($('guide').open)return;
 if(e.key==='Escape'&&document.body.classList.contains('open')){document.body.classList.remove('open');return}
 if(['INPUT','SELECT'].includes(e.target.tagName)||e.defaultPrevented)return;
 const k=e.key.toLowerCase(),a=(e.ctrlKey||e.metaKey)?(k==='z'?(e.shiftKey?'redo':'undo'):k==='y'?'redo':null):({escape:'reset','+':'in','=':'in','-':'out','0':'fit'})[k];
 if(a){e.preventDefault();player.action(a)}
});
addEventListener('hashchange',()=>{const n=cases.findIndex(d=>d.id===location.hash.slice(1));if(n>=0&&n!==current)go(n)});
go(Math.max(0,cases.findIndex(d=>d.id===location.hash.slice(1))));
