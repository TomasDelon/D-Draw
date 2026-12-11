// An explicit numeric slot describes formatting, not the mathematical value.
// The scene still contains ordinary TeX and uses the existing MathJax renderer.
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export function normalizeNumberTemplate(parts,formats){
  if(!Array.isArray(parts)||!parts.every(p=>typeof p==='string')||
     !Array.isArray(formats)||formats.length<1||formats.length>3||parts.length!==formats.length+1)
    throw TypeError('Expected literal TeX parts around one to three decimal slots');
  if(parts.slice(1,-1).some(p=>!p))throw TypeError('Separate decimal slots with literal TeX');
  const slots=formats.map(f=>{
    if(!object(f)||Object.keys(f).some(k=>!['integerDigits','decimals','signed'].includes(k)))
      throw TypeError('Invalid decimal slot options');
    const {integerDigits=1,decimals=0,signed=false}=f;
    const places=Array.isArray(decimals)?decimals:[decimals];
    if(!whole(integerDigits,1,6)||!places.length||!places.every(n=>whole(n,0,6))||
       new Set(places).size!==places.length||typeof signed!=='boolean')
      throw RangeError('Expected 1–6 integer digits, 0–6 decimal places, and a boolean signed flag');
    return {integerDigits,decimals:[...places].sort((a,b)=>a-b),signed};
  });
  return {parts:[...parts],formats:slots};
}
const literal=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
export function numberPattern(spec){
  const slots=spec.formats.map(({integerDigits,decimals,signed})=>{
    const tail=decimals.map(n=>n?'\\.[0-9]{'+n+'}':'').join('|');
    return '('+(signed?'-?':'')+'[0-9]{1,'+integerDigits+'}(?:'+tail+'))';
  });
  return new RegExp('^'+spec.parts.map((p,i)=>literal(p)+(slots[i]??'')).join('')+'(?![\\s\\S])');
}
export function joinNumberTemplate(spec,values,format=x=>x){
  return spec.parts.map((p,i)=>p+(i<values.length?format(values[i],i):'')).join('');
}
export function numberTemplate(parts,formats){
  const spec=normalizeNumberTemplate(parts,formats),pattern=numberPattern(spec);
  const fn=(...values)=>{
    if(values.length!==spec.formats.length||values.some(v=>typeof v!=='string'))throw TypeError('Pass formatted decimal strings to the template');
    const tex=joinNumberTemplate(spec,values);
    const matched=pattern.exec(tex);
    if(!matched||values.some((v,i)=>v!==matched[i+1]))throw RangeError('Decimal string outside declared format: '+tex);
    return tex;
  };
  fn.spec=spec;
  return fn;
}
