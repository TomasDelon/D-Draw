'use strict';

// Syntax: {group}, a/b, base_{sub}^{sup}, and [[a,b],[c,d]].
// A slash or script consumes one character or one braced group.
const MAX_LENGTH=512, MAX_DEPTH=12;
const escapeXml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));

function mathNote(text,x,y,color,size=16){
 if(typeof text!=='string')throw new TypeError('text must be a string');
 if(text.length>MAX_LENGTH)throw new RangeError('math note is too long');
 if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(text))throw new TypeError('invalid XML text');
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(size)||size<=0||size>512)throw new RangeError('invalid geometry');
 if(typeof color!=='string'||color.length>128||! /^(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+)$/.test(color))throw new TypeError('invalid color');
 let i=0;
 function sequence(end,depth){
  if(depth>MAX_DEPTH)throw new RangeError('math note nesting is too deep');
  const nodes=[];
  while(i<text.length && !(end&&end.includes(text[i]))){
   let node=atom(depth);
   while(i<text.length && (text[i]==='_'||text[i]==='^')){
    const op=text[i++], value=operand(depth+1);
    node={type:'script',base:node,sub:op==='_'?value:null,sup:op==='^'?value:null};
    // Attach the opposite script to the same base.
    if(i<text.length && ((op==='_'&&text[i]==='^')||(op==='^'&&text[i]==='_'))){
     const next=text[i++], v=operand(depth+1); node[next==='_'?'sub':'sup']=v;
    }
   }
   if(text[i]==='/'){i++;node={type:'frac',top:node,bottom:operand(depth+1)};}
   const previous=nodes[nodes.length-1];
   if(node.type==='text'&&previous?.type==='text')previous.value+=node.value;
   else nodes.push(node);
  }
  return {type:'row',nodes};
 }
 function operand(depth){
  if(i>=text.length)throw new SyntaxError('missing operand');
  return atom(depth);
 }
 function atom(depth){
  if(depth>MAX_DEPTH)throw new RangeError('math note nesting is too deep');
  if(text.startsWith('[[',i)){
   i+=2; const a=sequence(',]',depth+1); expect(','); const b=sequence(']',depth+1); expect(']'); expect(','); expect('[');
   const c=sequence(',]',depth+1); expect(','); const d=sequence(']',depth+1); expect(']'); expect(']');
   return {type:'matrix',cells:[a,b,c,d]};
  }
  if(text[i]==='{'){i++;const n=sequence('}',depth+1);expect('}');return n;}
  if('}_^'.includes(text[i]))throw new SyntaxError('unexpected syntax');
  const cp=String.fromCodePoint(text.codePointAt(i));i+=cp.length;return {type:'text',value:cp};
 }
 function expect(c){if(text[i]!==c)throw new SyntaxError('expected '+c);i++;}
 const tree=sequence('',0);
 // Each box has width and extents relative to its baseline, plus positioned SVG.
 function layout(n,s){
  if(n.type==='text'){
   const w=s*Array.from(n.value).reduce((sum,c)=>sum+(/\s/.test(c)?.33:/[MW∩∈]/.test(c)?.98:/[A-Z]/.test(c)?.78:/[|il()]/.test(c)?.37:.61),0);
   return {w,up:s*.8,down:s*.2,svg:`<text x="0" y="0" font-size="${s}">${escapeXml(n.value)}</text>`};
  }
  const place=(b,x,y)=>`<g transform="translate(${x} ${y})">${b.svg}</g>`;
  if(n.type==='row'){
   let w=0,up=0,down=0,svg=''; for(const child of n.nodes){const b=layout(child,s);svg+=place(b,w,0);w+=b.w;up=Math.max(up,b.up);down=Math.max(down,b.down);}return {w,up,down,svg};
  }
  if(n.type==='frac'){
   const a=layout(n.top,s*.8),b=layout(n.bottom,s*.8),w=Math.max(a.w,b.w)+s*.24, gap=s*.12, top=-gap-a.down, bottom=gap+b.up;
   return {w,up:-top+a.up,down:bottom+b.down,svg:place(a,(w-a.w)/2,top)+`<path d="M 0 0 H ${w}" fill="none" stroke="currentColor" stroke-width="${s*.055}"/>`+place(b,(w-b.w)/2,bottom)};
  }
  if(n.type==='script'){
   const base=layout(n.base,s),sub=n.sub&&layout(n.sub,s*.65),sup=n.sup&&layout(n.sup,s*.65), sy=s*.35, uy=-s*.55;
   return {w:base.w+Math.max(sub?.w||0,sup?.w||0),up:Math.max(base.up,sup?-uy+sup.up:0),down:Math.max(base.down,sub?sy+sub.down:0),svg:base.svg+(sub?place(sub,base.w,sy):'')+(sup?place(sup,base.w,uy):'')};
  }
  const cells=n.cells.map(c=>layout(c,s*.85)), col=[Math.max(cells[0].w,cells[2].w),Math.max(cells[1].w,cells[3].w)], pad=s*.25, gap=s*.35;
  const rowUp=[Math.max(cells[0].up,cells[1].up),Math.max(cells[2].up,cells[3].up)],rowDown=[Math.max(cells[0].down,cells[1].down),Math.max(cells[2].down,cells[3].down)];
  const height=rowUp[0]+rowDown[0]+gap+rowUp[1]+rowDown[1], top=-height/2, baselines=[top+rowUp[0],top+rowUp[0]+rowDown[0]+gap+rowUp[1]], w=pad*2+col[0]+gap+col[1];
  let svg=cells.map((c,j)=>place(c,pad+(j%2?col[0]+gap:0)+(col[j%2]-c.w)/2,baselines[Math.floor(j/2)])).join('');
  svg+=`<path d="M ${pad*.7} ${top} Q 0 ${top} 0 0 Q 0 ${-top} ${pad*.7} ${-top} M ${w-pad*.7} ${top} Q ${w} ${top} ${w} 0 Q ${w} ${-top} ${w-pad*.7} ${-top}" fill="none" stroke="currentColor" stroke-width="${s*.055}"/>`;
  return {w,up:height/2,down:height/2,svg};
 }
 const box=layout(tree,size), baseline=(box.up-box.down)/2;
 return `<g transform="translate(${x-box.w/2} ${y+baseline})" color="${escapeXml(color)}" fill="currentColor" font-family="serif">${box.svg}</g>`;
}
module.exports={mathNote};
