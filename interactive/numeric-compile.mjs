// Build complete exact MathJax layouts for decimal shape classes, then store
// only the normal digit glyphs and deduplicated vector skeletons. No browser
// TeX parser or font approximation is used.
import {renderMath} from '../engine/src/mathjax.js';
import {TeXFont} from '../vendor/mathjax.mjs';
import {normalizeNumberTemplate,numberPattern,joinNumberTemplate} from './number-template.mjs';
import {numberSignature,createNumericRenderer} from './numeric-runtime.mjs';

const font=new TeXFont(),digits='0123456789';
function normalDigits(){
  const metrics={},glyphs={};
  for(const c of digits){
    const [h,d,w,options]=font.getChar('normal',c.codePointAt(0));
    // This optimization relies on equal digit widths and no per-digit italic
    // correction, skew or special behavior. Recheck if the font changes.
    if(w!==.5||Object.keys(options).some(k=>k!=='p'))throw Error('Unexpected normal TeX digit metrics');
    metrics[c]=[Math.round(h*1000),Math.round(d*1000)];
    const {svg}=renderMath(c);
    const match=svg.match(/<path (d="[^"]+" data-c="[0-9A-F]+")><\/path>/);
    if(!match)throw Error('Expected an ordinary vector digit');
    glyphs[c]=match[1];
  }
  return {metrics,glyphs};
}
function representatives(slot,metrics){
  // Dynamic programming over the digit count, not over the numeric values.
  const states=[new Map([['0/0','']])],max=slot.integerDigits+Math.max(...slot.decimals);
  for(let n=1;n<=max;n++){
    const next=new Map();
    for(const s of states[n-1].values())for(const c of digits){
      const run=s+c,key=numberSignature(run,metrics).split('/').slice(-2).join('/');
      if(!next.has(key))next.set(key,run);
    }
    states.push(next);
  }
  const reps=new Map();
  for(let n=1;n<=slot.integerDigits;n++)for(const p of slot.decimals){
    for(const run of states[n+p].values()){
      const magnitude=run.slice(0,n)+(p?'.'+run.slice(n):'');
      for(const sign of slot.signed?['','-']:['']){
        const v=sign+magnitude;reps.set(numberSignature(v,metrics),v);
      }
    }
  }
  return reps;
}
function product(lists,max=2048){
  let rows=[[]];
  for(const list of lists){
    if(rows.length*list.length>max)throw RangeError('Too many numeric layout classes; use dynamic labels');
    rows=rows.flatMap(r=>list.map(x=>[...r,x]));
  }
  return rows;
}
const tag=(value,i)=>(value.startsWith('-')?'-':'')+'\\class{mdnumber'+i+'}{'+value.replace(/^-/,'')+'}';
function skeleton(spec,values,display,glyphs,intern){
  const tex=joinNumberTemplate(spec,values),ref=renderMath(tex,display);
  const tagged=renderMath(joinNumberTemplate(spec,values,tag),display);
  if(/\sid="/.test(ref.svg))throw Error('Numeric templates do not support scoped math IDs');
  const stripped=tagged.svg.replace(/ class=" mdnumber[0-9]+"/g,'');
  if(stripped!==ref.svg||tagged.width!==ref.width||tagged.height!==ref.height||tagged.depth!==ref.depth)
    throw Error('Numeric slot changes MathJax structure: '+tex);
  const seen=new Set();
  const xml=tagged.svg.replace(/<g class=" mdnumber(\d+)"( data-mml-node="mn"[^>]*>)([^<]*(?:<path [^>]+><\/path>[^<]*)*)<\/g>/g,
    (_,index,attrs,paths)=>{
      const i=+index;
      if(seen.has(i)||!values[i])throw Error('Ambiguous numeric slot: '+tex);
      seen.add(i);
      const expected=values[i].replace(/^-/,'');let pos=0,n=0;
      const content=paths.replace(/<path (d="[^"]+" data-c="[0-9A-F]+")( transform="[^"]+")?><\/path>/g,
        (path,ink,transform='')=>{
          const c=expected[pos++];
          if(c==='.'&&/ data-c="2E"$/.test(ink))return path;
          if(!c||glyphs[c]!==ink)throw Error('Nonstandard digit glyph in '+tex);
          return '<path \u0001'+(i*16+n++)+'\u0002'+transform+'></path>';
        });
      if(pos!==expected.length)throw Error('Numeric slot is not a plain decimal run: '+tex);
      return '<g'+attrs+content+'</g>';
    });
  if(seen.size!==values.length)throw Error('Expected one normal MathJax number node per slot: '+tex);
  const tokens=xml.split(/\u0001(\d+)\u0002/g).map((part,i)=>i%2?-1-Number(part):intern(part));
  const row=[ref.width,ref.height,ref.depth,...tokens];
  return {row,ref,tex};
}

export function compileNumericData(def,samples){
  if(!Array.isArray(def.numericLabels)||!def.numericLabels.length)
    throw TypeError('Numeric mode requires explicit numericLabels template specs');
  const {metrics,glyphs}=normalDigits(),strings=[],lookup=new Map();
  const intern=s=>{
    if(!lookup.has(s)){lookup.set(s,strings.length);strings.push(s)}
    return lookup.get(s);
  };
  const declared=def.numericLabels.map(s=>normalizeNumberTemplate(s.parts,s.formats));
  if(new Set(declared.map(s=>JSON.stringify(s.parts))).size!==declared.length)
    throw Error('Ambiguous duplicate numeric template');
  const rules=declared.map(spec=>({spec,pattern:numberPattern(spec)}));
  const modes=rules.map(()=>new Set([false])); // inline is the normal scene-label mode
  const fixed=[];
  for(const [key,[tex,display]] of samples){
    const hits=rules.map((t,i)=>t.pattern.test(tex)?i:-1).filter(i=>i>=0);
    if(hits.length>1)throw Error('Overlapping numeric templates: '+tex);
    if(hits.length)modes[hits[0]].add(!!display);
    else{
      const math=renderMath(tex,display);
      if(/\sid="/.test(math.svg))throw Error('Use dynamic labels for scoped math IDs');
      fixed.push([key,math]);
    }
  }
  const data={metrics,glyphs,strings,templates:[],fixed};
  let layouts=0;
  for(const [i,{spec}] of rules.entries()){
    const candidates=product(spec.formats.map(f=>[...representatives(f,metrics).entries()]));
    for(const display of modes[i]){
      layouts+=candidates.length;
      if(layouts>4096)throw RangeError('Numeric template budget exceeded; use dynamic labels');
      const rows=Object.create(null),checks=[];
      for(const combination of candidates){
        const signature=combination.map(([k])=>k).join(';'),values=combination.map(([,v])=>v);
        const {row,ref,tex}=skeleton(spec,values,display,glyphs,intern);
        rows[signature]=row;checks.push({tex,ref});
      }
      data.templates.push({spec,display,rows});
      const optimized=createNumericRenderer(data);
      for(const {tex,ref} of checks)if(JSON.stringify(optimized(tex,display))!==JSON.stringify(ref))
        throw Error('Numeric skeleton mismatch: '+tex);
    }
  }
  // Also compare real values observed in the author's scene, not just class reps.
  const optimized=createNumericRenderer(data);
  for(const [, [tex,display]] of samples)
    if(JSON.stringify(optimized(tex,display))!==JSON.stringify(renderMath(tex,display)))
      throw Error('Numeric scene label mismatch: '+tex);
  return data;
}
export function numericSources(def,samples){
  const data=compileNumericData(def,samples);
  const source='import {createNumericRenderer} from "../../interactive/numeric-runtime.mjs";\n'+
    'export const renderMath=createNumericRenderer('+JSON.stringify(data)+');\n'+
    'export function createMathRenderer(){throw Error("Use dynamic labels for custom math renderers")}\n';
  return new Map([['engine/src/mathjax.js',source]]);
}
