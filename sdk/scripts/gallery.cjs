// Build a self-contained offline gallery of reviewed examples. No frame or
// script evaluation is needed. The download is the unchanged standalone SVG.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'), read=n=>fs.readFileSync(path.join(root,n),'utf8');
const sdk=require('../index.cjs'),{authorInversion}=require('../examples/direct-inversion.cjs');
const out=path.join(root,'output','gallery'),directory=path.join(out,'examples');
fs.mkdirSync(directory,{recursive:true});
const data=n=>JSON.parse(read(n+'.json'));
const encode=x=>JSON.stringify(x).replace(/</g,'\\u003c');
const technical=data('examples/profile-technical'),mono=data('examples/profile-monochrome');
const samples=[],docs=[],index=[];
function store(file,svg,mode,theme,title){
 fs.writeFileSync(path.join(directory,file),svg);
 index.push({file,title,mode,theme,bytes:Buffer.byteLength(svg),sha256:crypto.createHash('sha256').update(svg).digest('hex')});
}
function compiled(input,hint,profiles=true,label){
 const presets=profiles?[['Default',{}],['Technical',technical],['Mono',mono]]:[['Default',{}]];
 const renders=[];
 for(const [style,profile] of presets)for(const theme of ['light','dark']){
  const opt={theme,profile,mode:'compiled'};
  // One initializer drives both themes. Keep both original standalone downloads
  // and posters, so startup does not require evaluating downloaded SVG code.
  const item=theme==='light'?sdk.generateDiagram(input,{...opt,format:'inline-svg'}):null;
  const {id,title,svg}=sdk.generateDiagram(input,opt);
  const boundary=svg.lastIndexOf('<style><![CDATA[');
  if(boundary<0 || (item && svg.slice(0,boundary)+'</svg>'!==item.svg))throw Error('Unexpected poster prefix for '+id);
  const file=id+'-'+style.toLowerCase()+'-'+theme+'.svg';
  store(file,svg,'compiled',theme,title);
  renders.push({style,theme,file,svg,css:item?.css,init:item?.initializer,length:boundary+6});
  if(!samples.length&&renders.length===1)renders[0].poster=item.svg;
 }
 const first=renders[0];
 samples.push({title:label||input.title,mode:'Compiled',hint,renders,poster:first.poster});
}
function direct(file,title,hint,source){
 const svg=source||read(file);
 const filename=path.basename(file);
 sdk.validateDirectSVG(svg);
 store(filename,svg,'direct','light',title);
 // Protect the initial poster from global SVG rules until each example has its own shadow.
 const embedded=svg.replace(/<style>/g,'<style media="not all" data-gallery-inactive="">');
 docs.push('<div class="authored" hidden id="auth-'+docs.length+'">'+embedded+'</div>');
 samples.push({mode:'Direct',title,hint,auth:docs.length-1,renders:[{theme:'light',style:'Default',file:filename,svg}]});
}
compiled(data('benchmarks/trials/a/projection'),'Drag the vector tip or rotate the line. The dashed segment stays perpendicular.',true,'Orthogonal projection');
compiled(data('benchmarks/trials/b/tangent'),'Move P along the sine curve. Where does the tangent become horizontal?');
direct('benchmarks/trials/a/probability.svg','Cumulative probability','Drag the vertical line. The shaded area equals the square of the threshold.');
direct('benchmarks/trials/b/conjugate.svg','Complex conjugation','Drag the blue point across the real axis. Both points stay equally far from zero.');
compiled(data('examples/construction-inversion'),'Move P or its inverse across the circle. Their distances from the center have a constant product.');
direct('circle-inversion-direct.svg','Circle inversion','Move either point. The product of the two distances stays equal to four.',authorInversion().svg);
compiled(data('benchmarks/varignon/spec'),'Drag D. The midpoint parallelogram covers half the quadrilateral.');
direct('benchmarks/varignon/artifact.svg','Varignon parallelogram','Move D to compare the quadrilateral with its midpoint parallelogram.');
for(const [name,hint] of Object.entries({
 'construction-altitudes':'Click any side to reveal its altitude, then move C.',
 'construction-affine':'Move U to see how the linear transformation changes its length and direction.',
 'secant-configured':'Move Q toward P and compare the secant and tangent slopes.',
 'sphere-section':'Drag the plane to change the radius of the section. Drag empty space to rotate.',
 'cubic-tangent':'Move the point along the curve. The tangent and the normal remain perpendicular.',
 'sine-secant':'Drag the two points and compare the slopes.'}))compiled(data('examples/'+name),hint);
for(const entry of sdk.listDiagrams()){
 const family=read('source/'+entry.family+'.js'),part=family.slice(family.indexOf("id:'"+entry.id+"'"));
 const hint=part.match(/hint:\s*'((?:[^'\\]|\\.)*)'/)?.[1].replace(/\\'/g,"'")||'Hover over the figure to find the movable points.';
 compiled(entry.id,hint,false,entry.title);
}
const host=read('inline-host.mjs').replace('export function mountInline','function mountInline');
const runtime=require('./gallery-runtime.cjs')();
const source=samples.map(({renders,poster,...meta})=>`{...${encode(meta)},renders:[${renders.map(({init,css,poster,...r})=>`{...${encode(r)},css:${runtime.style(css)},init:${runtime.link(init)}}`).join(',')}]}`).join(',\n');
const template=read('scripts/gallery.html');
const replace=(s,key,value)=>s.replace(key,()=>value);
let html=template;
for(const [key,val] of Object.entries({'__POSTER__':samples[0].poster,'__DIRECT__':docs.join('\n'),'__HOST__':host+'\n'+runtime.emit().replace(/<\/script/gi,'<\\/script'),'__ITEMS__':source.replace(/<\/script/gi,'<\\/script'),'__VERSION__':require('../package.json').version}))html=replace(html,key,val);
fs.writeFileSync(path.join(directory,'index.json'),JSON.stringify(index,null,2)+'\n');
fs.writeFileSync(path.join(out,'Math-Diagrams.html'),html);
console.log({topics:samples.length,files:index.length,bytes:Buffer.byteLength(html)});
