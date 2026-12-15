// Named paint declarations are resolved at compile time. Only validated CSS
// properties enter the SVG. Scoped selectors survive interactive redraws.
function paint(source,colors){
 if(typeof source!=='string'||!/^\s*(?:style|paint)\(/.test(source))return;
 if(source.length>8192)throw TypeError('Drawing source must be at most 8192 characters');
 colors??=Object.fromEntries('primary secondary tertiary quaternary ink muted warning blue green gold purple red light grid paper'.split(' ').map(k=>[k,'#000000']));
 const styles=new Map(),roles=new Map();
 const color=value=>{
  if(/^#[a-fA-F0-9]{6}$/.test(value))return value;
  if(Object.hasOwn(colors,value)&&/^#[a-fA-F0-9]{6}$/.test(colors[value]))return colors[value];
  if(value==='none')return value;
  throw TypeError('Unknown color '+value);
 };
 function property(key,value){
  if(key==='stroke')return color(value);
  if(key==='fill'){
   const mapping=/^scale\(([^,]+),([^,]+),([^,]+),([^,]+),([^,]+)\)$/.exec(value);
   if(mapping){
    const [v,lo,hi]=mapping.slice(1,4).map(Number);
    const stops=mapping.slice(4).map(color);
    if(![v,lo,hi,hi-lo].every(Number.isFinite)||lo>=hi||v<lo||v>hi||stops.includes('none'))
     throw RangeError('Use scale(value,min,max,lowColor,highColor) within its increasing domain');
    const t=(v-lo)/(hi-lo);
    return '#'+[1,3,5].map(i=>{
     const [a,b]=stops.map(s=>parseInt(s.slice(i,i+2),16));
     return Math.round(a+(b-a)*t).toString(16).padStart(2,'0');
    }).join('');
   }
   const m=/^(linear|radial)\(([^,()]+),([^,()]+)\)$/.exec(value);
   if(!m)return color(value);
   const from=color(m[2]),to=color(m[3]);
   if([from,to].includes('none'))throw TypeError('Gradient requires two colors');
   return {type:m[1],from,to};
  }
  if(key==='width'||key==='opacity'){
   if(!/^(?:\d+\.?\d*|\.\d+)$/.test(value)||+value>(key==='width'?16:1))throw TypeError('Invalid '+key);
   return +value;
  }
  if(key==='dash'&&/^(?:none|[1-9]\d?:[1-9]\d?)$/.test(value))return value.replace(':',' ');
  if(key==='join'&&['round','bevel','miter'].includes(value))return value;
  if(key==='cap'&&['round','square','butt'].includes(value))return value;
  throw TypeError('Invalid paint property '+key);
 }
 let rest=source.trim();
 while(/^(style|paint)\(/.test(rest)){
  const line=/^(style|paint)\(([^;\n]+)\)[ \t]*[;\n]/.exec(rest);
  if(!line)throw TypeError('Place a drawing after the paint declarations');
  const [name,...args]=line[2].replace(/\s/g,'').split(/,(?![^()]*\))/);
  const target=line[1]==='style'?styles:roles;
  if(!/^[A-Za-z]\w{0,31}$/.test(name)||target.has(name))throw TypeError('Invalid or duplicate paint name '+name);
  if(target===roles&&!['primary','secondary','tertiary','quaternary','ink','muted','warning'].includes(name))throw TypeError('Unknown drawing role '+name);
  const base=args.length&&!args[0].includes('=')?args.shift():null;
  if(base&&!styles.has(base))throw TypeError('Unknown base style '+base);
  const values={...styles.get(base)};
  for(const arg of args){
   const pair=arg.split('=');
   if(pair.length!==2)throw TypeError('Use property=value');
   values[pair[0]]=property(...pair);
  }
  target.set(name,values);
  rest=rest.slice(line[0].length).trimStart();
 }
 if(!roles.size)throw TypeError('Apply a style with paint(primary,name)');
 const properties={width:'stroke-width',opacity:'fill-opacity',join:'stroke-linejoin',cap:'stroke-linecap',dash:'stroke-dasharray'};
 let defs='',rules='',hash=0;
 for(const c of JSON.stringify([...roles])+JSON.stringify(colors))hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
 const scope='dd'+hash.toString(36);
 for(const [role,props] of roles){
  const entries=[];
  for(let [key,value] of Object.entries(props)){
   if(typeof value==='object'){
    const id=scope+'-'+role,tag=value.type+'Gradient';
    defs+='<'+tag+' id="'+id+'"><stop stop-color="'+value.from+'"/><stop offset="1" stop-color="'+value.to+'"/></'+tag+'>';
    value='url(#'+id+')';
   }
   entries.push((properties[key]||key)+':'+value);
  }
  const selector='[data-paint="'+scope+'"] :is(polygon,polyline,line,circle,path,ellipse)[stroke="'+color(role)+'"]:not([data-target]):not(.halo)';
  const closed=entries.filter(s=>s.startsWith('fill'));
  rules+=selector+'{'+entries.filter(s=>!s.startsWith('fill')).join(';')+'}';
  if(closed.length)rules+=selector+':is(polygon,circle,ellipse){'+closed.join(';')+'}';
 }
 return {source:rest,apply:svg=>svg.replace(/^<svg\b([^>]*)>/,(_,attrs)=>'<svg data-paint="'+scope+'"'+attrs+'><defs>'+defs+'</defs><style>'+rules+'</style>')};
}
module.exports=paint;
