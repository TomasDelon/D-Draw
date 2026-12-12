const groups=Array.from(new Set(cases.map(c=>c.group)));
cases.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
const states=new Map();
let demo,player,current=0,level=1,lastEquations='',linked='',formulaInfo={};
// Keep the expression DOM stable while pointer-driven values update.
const equationFocus=presentation.focusTimer((k,d)=>{
 eq.classList.toggle('tracing',!!d);
 for(const t of eq.querySelectorAll('[data-term]'))t.classList.toggle('active',t.dataset.term===k);
});
function describe(k,links,marker,mode='idle'){
 linked=k&&links[k]?k:'';
 eq.toggleAttribute('data-md-dragging',mode==='drag');equationFocus.set(linked,mode);equationFocus.refresh();
}
function showError(message){const n=$('explain');n.textContent=String(message||'');n.hidden=!message}
function equations(rows,links){
 formulaInfo=links;
 const next=JSON.stringify([rows,Object.keys(links)]);
 if(next===lastEquations)return;
 lastEquations=next;
 for(const [i,row] of rows.entries()){
  const line=eq.children[i]||document.createElement('div');if(!line.isConnected)eq.append(line);
  for(const [j,term] of row.entries()){
   const [k,s,c,ranges]=Array.isArray(term)?term:['',String(term),'ink'];
   const enabled=!!k&&!!links[k],tag=enabled?'BUTTON':'SPAN';
   let t=line.children[j];
   if(!t||t.tagName!==tag){const n=document.createElement(tag);if(t)t.replaceWith(n);else line.append(n);t=n}
   if(enabled){t.dataset.term=k;t.type='button';t.className='term';t.setAttribute('aria-label',s+'. '+links[k].join('. '))}
   else{t.removeAttribute('data-term');t.removeAttribute('aria-label');t.className='formula-text'}
   t.style.color=color(c||'ink');presentation.setTerm(t,s,ranges??quantityRanges(demo.id,k,s,i,j));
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
function status(z){level=z}
function download(source){
 const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
 const a=document.createElement('a');a.href=url;a.download='math-'+demo.id+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function go(index){
 clearTimeout(timeout);
 current=(index+cases.length)%cases.length;
 if(player){const saved=player.snapshot();if(saved)states.set(demo.id,saved);player.destroy();player=null}
 demo=cases[current];$('title').textContent=demo.title;
 document.title=demo.title+' · Math Diagrams';showError('');
 eq.replaceChildren();lastEquations='';level=1;describe('',{},'');
 player=(demo.native?mountNative:mountStudy)(demo,states.get(demo.id),{describe,equations,status,download:xml=>download(xml)});
 try{history.replaceState(null,'','#'+demo.id)}catch{}
 window.scrollTo(0,0);
}
$('prev').onclick=()=>go(current-1);$('next').onclick=()=>go(current+1);
const systemTheme=matchMedia('(prefers-color-scheme: dark)');
let themeMode='auto',resolvedTheme='light';
try{const saved=localStorage.getItem('math-diagrams-theme');if(['auto','light','dark'].includes(saved))themeMode=saved}catch{}
function applyTheme(mode,refresh=true){
 themeMode=mode;const previous=resolvedTheme;resolvedTheme=mode==='auto'?(systemTheme.matches?'dark':'light'):mode;
 Object.assign(colors,resolvedTheme==='dark'?darkColors:lightColors);document.documentElement.dataset.theme=resolvedTheme;
 // Set explicit backgrounds even in hosts that inject a default document canvas.
 for(const surface of [document.documentElement,document.body,document.querySelector('.layout'),document.querySelector('main')]){
  if(surface)surface.style.setProperty('background-color','var(--page)','important');
 }
 document.documentElement.style.colorScheme=resolvedTheme;
 $('theme').value=mode;$('theme-icon').setAttribute('href',resolvedTheme==='dark'?'#i-moon':'#i-sun');
 try{localStorage.setItem('math-diagrams-theme',mode)}catch{}
 if(refresh&&player&&previous!==resolvedTheme){
  lastEquations='';equationFocus.clear();
  if(demo.native){const saved=player.snapshot();player.destroy();player=mountNative(demo,saved)}else player.action('theme');
 }
}
$('theme').onchange=e=>applyTheme(e.target.value);
systemTheme.addEventListener('change',()=>{if(themeMode==='auto')applyTheme('auto')});
applyTheme(themeMode,false);
addEventListener('keydown',e=>{
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.defaultPrevented)return;
 if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();go(current+(e.key==='PageUp'?-1:1));return}
 const k=e.key.toLowerCase(),a=(e.ctrlKey||e.metaKey)?(k==='z'?(e.shiftKey?'redo':'undo'):k==='y'?'redo':null):({escape:'reset','+':'in','=':'in','-':'out','0':'fit'})[k];
 if(a){e.preventDefault();player.action(a)}
 else if(e.shiftKey&&k==='s'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();player.action('save')}
});
addEventListener('hashchange',()=>{const n=cases.findIndex(d=>d.id===location.hash.slice(1));if(n>=0&&n!==current)go(n)});
go(Math.max(0,cases.findIndex(d=>d.id===location.hash.slice(1))));
