const $=q=>document.querySelector(q)
function el(tag,parent,text,cls){
 const e=document.createElement(tag);if(cls)e.className=cls
 if(text)e.textContent=text
 parent.append(e);return e
}
const labels={ink:'Ink',primary:'Construction',secondary:'Relation',tertiary:'Focus',quaternary:'Comparison',warning:'Warning',muted:'Context',grid:'Guides',paper:'Paper'}
const symbols=new Map()
const icons={code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',picture:'M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M16 7h1v1h-1z'}
function icon(b,key,label){
 b.title=label;b.setAttribute('aria-label',label)
 if(symbols.has(key)){b.replaceChildren(symbols.get(key).cloneNode(true));return}
 b.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'
 symbols.set(key,b.firstChild)
}
const spanishLabels=['Tinta','Construcción','Relación','Énfasis','Comparación','Advertencia','Contexto','Guías','Fondo']
Object.assign(icons,{
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.4',
  next:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',down:'M6 9l6 6 6-6',
  external:'M6 18 18 6M6 6h12v12',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0',
  moon:'M20.7 14.6A9.1 9.1 0 0 1 9.4 3.3a9.1 9.1 0 1 0 11.3 11.3Z',
  play:'M6 4l13 8-13 8Z',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  copy:'M8 8h12v13H8zM15 5V3H4v13h1'
 })
