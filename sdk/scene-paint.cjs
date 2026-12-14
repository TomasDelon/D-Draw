// Normalize the last bits of trigonometric coordinates across JS engines.
// Apply only to geometry, leaving glyphs, IDs, expressions and labels intact.
function stable(svg){
 return svg.replace(/ (?:x[12]?|y[12]?|cx|cy|r|points|d|transform)="[^"]*"/g,
  tag=>tag.replace(/-?\d+\.\d{9,}(?:e[+-]?\d+)?/gi,n=>String(+Number(n).toFixed(8))));
}
function paint(svg,theme){
 const dark=theme==='dark',ink=dark?'#ededed':'#202020',paper=dark?'#101010':'#fcfcfc';
 return svg.replace(/var\(--(ink|muted|figure-bg),[^)]+\)/g,(_,k)=>k==='ink'?ink:k==='muted'?(dark?'#a0a0a0':'#737373'):paper)
  .replace(/^<svg /,'<svg color="'+ink+'" ')
  .replace(/^<svg [^>]+>/,s=>{
   const [x,y,w,h]=s.match(/viewBox="([^"]+)"/)[1].split(' ');
   return s+'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+paper+'" stroke="none"/>';
  });
}
module.exports={stable,paint};
