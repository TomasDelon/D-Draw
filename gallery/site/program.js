// Populate code from tokens, never from user-authored HTML. Whitespace is
// part of the program and must survive selection, copy, download and editing.
function showProgram(pre,source){
 if(pre.dataset.highlighted==='true'&&pre.textContent===source)return
 const content=document.createDocumentFragment()
 const tokens=/("(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|#[\da-f]{6}\b|\b[A-Za-z_]\w*(?=\s*\()|(?:\b\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/gi
 let start=0
 for(const m of source.matchAll(tokens)){
  const s=m[0]
  if(m.index>start)content.append(source.slice(start,m.index))
  const span=document.createElement('span')
  span.className=s.startsWith('//')?'comment':s[0]==='"'||s[0]==='#'?'literal':/^[.\d]/.test(s)?'number':'call'
  span.textContent=s
  content.append(span)
  start=m.index+s.length
 }
 content.append(source.slice(start))
 pre.replaceChildren(content)
 pre.dataset.highlighted='true'
}
