'use strict';

// Syntax: {group}, a/b, base_{sub}^{sup}, and [[a,b],[c,d]].
// A slash or script consumes one character or one braced group.
const MAX_LENGTH=512, MAX_DEPTH=12;
const escapeXml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));

function mathNote(text,x,y,color,size=16,legacy=false,metrics){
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
   // Keep element names and operators together when a script follows.
   if(!legacy&&node.type==='text'&&/^\p{L}$/u.test(node.value)&&/[_^]/.test(text[i]||'')){
    const prev=nodes.at(-1),letters=prev?.type==='text'&&prev.value.match(/\p{L}+$/u);
    if(letters){
     node.value=letters[0]+node.value;
     prev.value=prev.value.slice(0,-letters[0].length);
     if(!prev.value)nodes.pop();
    }
   }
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
  const role=!legacy&&/^\\(chem|unit|roman)(?=\{)/.exec(text.slice(i));
  if(role){
   i+=role[0].length;expect('{');
   const row=sequence('}',depth+1);expect('}');
   if(!row.nodes.length)throw SyntaxError('missing notation');
   return {type:'upright',row};
  }
  const command=/^\\(sum|int|lim|vec|cases|det)(?=\{)/.exec(text.slice(i));
  if(command){
   i+=command[0].length; const kind=command[1];
   if(kind==='cases'||kind==='det'){
    expect('{'); const grid=atom(depth+1); expect('}');
    if(grid.type!=='matrix')throw new SyntaxError('expected matrix');
    if(kind==='det'&&grid.rows!==grid.cols)throw new SyntaxError('determinant must be square');
    return {...grid,type:kind};
   }
   const args=[]; const count=kind==='vec'?1:kind==='lim'?2:3;
   for(let j=0;j<count;j++){expect('{');args.push(sequence('}',depth+1));expect('}');}
   return {type:kind,args};
  }
  if(text.startsWith('[[',i)){
   i++; const cells=[]; let rows=0,cols=0;
   do {
    expect('['); let count=0;
    do { cells.push(sequence(',]',depth+1)); count++; if(count>5)throw new RangeError('matrix is too large'); if(text[i]!==',')break; i++; } while(true);
    expect(']'); if(!cols)cols=count; else if(cols!==count)throw new SyntaxError('matrix rows must have equal length');
    rows++; if(rows>5)throw new RangeError('matrix is too large');
    if(text[i]!==',')break; i++;
   } while(true);
   expect(']'); return {type:'matrix',cells,rows,cols};
  }
  if(text[i]==='{'){i++;const n=sequence('}',depth+1);expect('}');return n;}
  if('}_^'.includes(text[i]))throw new SyntaxError('unexpected syntax');
  const cp=String.fromCodePoint(text.codePointAt(i));i+=cp.length;return {type:'text',value:cp};
 }
 function expect(c){if(text[i]!==c)throw new SyntaxError('expected '+c);i++;}
 const tree=sequence('',0);
 // Each box has width and extents relative to its baseline, plus positioned SVG.
 // Single letters are variables unless the author supplies a notation role.
 function runs(value){
  const parts=[];
  for(const token of value.match(/\p{L}+|[^\p{L}]+/gu)){
   const italic=/^\p{L}$/u.test(token);
   if(parts.at(-1)?.italic===italic)parts.at(-1).value+=token;
   else parts.push({italic,value:token});
  }
  return parts;
 }
 let upright=false;
 function layout(n,s){
  if(n.type==='upright'){
   const saved=upright;upright=true;
   const box=layout(n.row,s);
   upright=saved;
   return box;
  }
  if(n.type==='text'){
   const w=s*Array.from(n.value).reduce((sum,c)=>sum+(/\s/.test(c)?.33:/[MW∩∈]/.test(c)?.98:/[A-Z]/.test(c)?.78:/[|il()]/.test(c)?.37:.61),0);
   if(!legacy){
    const parts=upright?[{value:n.value,italic:false}]:runs(n.value);
    const open='<text x="0" y="0" font-size="'+s+'"';
    const styled=(tag,p)=>tag+' font-style="'+(p.italic?'italic':'normal')+'">'+escapeXml(p.value);
    const svg=parts.length===1?styled(open,parts[0]):open+'>'+parts.map(p=>styled('<tspan',p)+'</tspan>').join('');
    return {w,up:s*.8,down:s*.2,svg:svg+'</text>'};
   }
   return {w,up:s*.8,down:s*.2,svg:`<text x="0" y="0" font-size="${s}">${escapeXml(n.value)}</text>`};
  }
  const place=(b,x,y)=>`<g transform="translate(${x} ${y})">${b.svg}</g>`;
  if(n.type==='row'){
   let w=0,up=0,down=0,svg=''; for(const child of n.nodes){const b=layout(child,s);svg+=place(b,w,0);w+=b.w;up=Math.max(up,b.up);down=Math.max(down,b.down);}return {w,up,down,svg};
  }
  if(n.type==='frac'){
   const a=layout(n.top,s*.8),b=layout(n.bottom,s*.8),w=Math.max(a.w,b.w)+s*.24, gap=s*.12, top=-gap-a.down, bottom=gap+b.up;
   if(!legacy){
    const axis=-s*.25;
    const bar='<g transform="translate(0 '+axis+')"><path d="M 0 0 H '+w+'" fill="none" stroke="currentColor" stroke-width="'+s*.055+'"/></g>';
    return {w,up:-top+a.up-axis,down:bottom+b.down+axis,svg:place(a,(w-a.w)/2,top+axis)+bar+place(b,(w-b.w)/2,bottom+axis)};
   }
   return {w,up:-top+a.up,down:bottom+b.down,svg:place(a,(w-a.w)/2,top)+`<path d="M 0 0 H ${w}" fill="none" stroke="currentColor" stroke-width="${s*.055}"/>`+place(b,(w-b.w)/2,bottom)};
  }
  if(n.type==='script'){
   const base=layout(n.base,s),sub=n.sub&&layout(n.sub,s*.65),sup=n.sup&&layout(n.sup,s*.65), sy=s*.35, uy=-s*.55;
   return {w:base.w+Math.max(sub?.w||0,sup?.w||0),up:Math.max(base.up,sup?-uy+sup.up:0),down:Math.max(base.down,sub?sy+sub.down:0),svg:base.svg+(sub?place(sub,base.w,sy):'')+(sup?place(sup,base.w,uy):'')};
  }
  if(n.type==='vec'){
   const b=layout(n.args[0],s), y=-b.up-s*.18, w=Math.max(b.w,s*.6);
   return {w,up:-y+s*.2,down:b.down,svg:place(b,(w-b.w)/2,0)+`<path d="M 0 ${y} H ${w} M ${w-s*.22} ${y-s*.14} L ${w} ${y} L ${w-s*.22} ${y+s*.14}" fill="none" stroke="currentColor" stroke-width="${s*.055}"/>`};
  }
  if(n.type==='sum'||n.type==='int'||n.type==='lim'){
   const symbol=layout({type:'text',value:n.type==='sum'?'∑':n.type==='int'?'∫':'lim'},s*(n.type==='lim'?.85:1.55));
   const lower=layout(n.args[0],s*.65), upper=n.type==='lim'?null:layout(n.args[1],s*.65), body=layout(n.args[n.args.length-1],s);
   const w=Math.max(symbol.w,lower.w,upper?.w||0), ly=symbol.down+s*.15+lower.up, uy=upper?-(symbol.up+s*.15+upper.down):0, gap=s*.25;
   return {w:w+gap+body.w,up:Math.max(body.up,upper?-uy+upper.up:symbol.up),down:Math.max(body.down,ly+lower.down),svg:place(symbol,(w-symbol.w)/2,0)+place(lower,(w-lower.w)/2,ly)+(upper?place(upper,(w-upper.w)/2,uy):'')+place(body,w+gap,0)};
  }
  if(n.type!=='matrix'||n.rows!==2||n.cols!==2){
   const cells=n.cells.map(c=>layout(c,s*.85)), cols=Array(n.cols).fill(0), ups=Array(n.rows).fill(0), downs=Array(n.rows).fill(0), gap=s*.35, pad=s*.3;
   cells.forEach((c,j)=>{const r=Math.floor(j/n.cols),col=j%n.cols;cols[col]=Math.max(cols[col],c.w);ups[r]=Math.max(ups[r],c.up);downs[r]=Math.max(downs[r],c.down);});
   const height=ups.reduce((a,b)=>a+b,0)+downs.reduce((a,b)=>a+b,0)+gap*(n.rows-1), top=-height/2, w=2*pad+cols.reduce((a,b)=>a+b,0)+gap*(n.cols-1);
   let y=top,svg=''; for(let r=0;r<n.rows;r++){y+=ups[r];let x=pad;for(let c=0;c<n.cols;c++){const b=cells[r*n.cols+c];svg+=place(b,x+(cols[c]-b.w)/2,y);x+=cols[c]+gap;}y+=downs[r]+gap;}
   const h=height/2; let d;
   if(n.type==='det')d=`M ${pad*.5} ${-h} V ${h} M ${w-pad*.5} ${-h} V ${h}`;
   else if(n.type==='cases')d=`M ${pad} ${-h} Q 0 ${-h} ${pad*.5} ${-h/2} Q ${pad*.5} 0 0 0 Q ${pad*.5} 0 ${pad*.5} ${h/2} Q 0 ${h} ${pad} ${h}`;
   else d=`M ${pad*.7} ${-h} Q 0 ${-h} 0 0 Q 0 ${h} ${pad*.7} ${h} M ${w-pad*.7} ${-h} Q ${w} ${-h} ${w} 0 Q ${w} ${h} ${w-pad*.7} ${h}`;
   svg+=`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${s*.055}"/>`;
   return {w,up:h,down:h,svg};
  }
  const cells=n.cells.map(c=>layout(c,s*.85)), col=[Math.max(cells[0].w,cells[2].w),Math.max(cells[1].w,cells[3].w)], pad=s*.25, gap=s*.35;
  const rowUp=[Math.max(cells[0].up,cells[1].up),Math.max(cells[2].up,cells[3].up)],rowDown=[Math.max(cells[0].down,cells[1].down),Math.max(cells[2].down,cells[3].down)];
  const height=rowUp[0]+rowDown[0]+gap+rowUp[1]+rowDown[1], top=-height/2, baselines=[top+rowUp[0],top+rowUp[0]+rowDown[0]+gap+rowUp[1]], w=pad*2+col[0]+gap+col[1];
  let svg=cells.map((c,j)=>place(c,pad+(j%2?col[0]+gap:0)+(col[j%2]-c.w)/2,baselines[Math.floor(j/2)])).join('');
  svg+=`<path d="M ${pad*.7} ${top} Q 0 ${top} 0 0 Q 0 ${-top} ${pad*.7} ${-top} M ${w-pad*.7} ${top} Q ${w} ${top} ${w} 0 Q ${w} ${-top} ${w-pad*.7} ${-top}" fill="none" stroke="currentColor" stroke-width="${s*.055}"/>`;
  return {w,up:height/2,down:height/2,svg};
 }
 const box=layout(tree,size), baseline=(box.up-box.down)/2;
 if(metrics)Object.assign(metrics,{width:box.w,height:box.up+box.down});
 return `<g transform="translate(${x-box.w/2} ${y+baseline})" color="${escapeXml(color)}" fill="currentColor" font-family="serif"${legacy?'':' xml:space="preserve"'}>${box.svg}</g>`;
}
module.exports={mathNote};
