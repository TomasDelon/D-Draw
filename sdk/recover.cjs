const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),ts=require('typescript');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const ast=s=>ts.createSourceFile('source.js',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
function recover(file,dest){
 const bytes=fs.readFileSync(file),html=bytes.toString();fs.mkdirSync(dest,{recursive:true});
 const write=(n,s)=>{const p=path.join(dest,n);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)};
 const start=html.indexOf('const embedded=');if(start<0)throw Error('Missing gallery data');
 const end=html.indexOf(';\n\n// Presentation',start);if(end<0)throw Error('Missing source boundary');
 const catalog=JSON.parse(html.slice(start+'const embedded='.length,end));
 const parts=html.slice(end+3,html.lastIndexOf('</script>')).trim().split('\n;\n');
 const names=['presentation','runtime','originals','studies','geometry','spatial','numerics','waves','quantities','gallery'];
 if(parts.length!==names.length)throw Error('Unexpected source structure');
 names.forEach((n,i)=>write(n+'.js',parts[i].trimEnd()+'\n'));
 const css=html.slice(html.indexOf('<style>')+7,html.indexOf('</style></head>'));write('style.css',css);
 const shell=html.slice(0,html.indexOf('<script>')).replace(css,'/*CSS*/').replace('alpha.13','alpha.14')+'<script>/*JS*/</script></body></html>\n';write('shell.html',shell);
 const native={},pool={};
 for(const [id,item]of Object.entries(catalog)){
  const svg=zlib.gunzipSync(Buffer.from(item.gzip,'base64'));if(hash(svg)!==item.sha256)throw Error('SVG checksum mismatch '+id);
  const xml=svg.toString(),match=xml.match(/atob\('([A-Za-z0-9+/=]+)'\)/);if(!match)throw Error('Missing native script');
  const js=zlib.gunzipSync(Buffer.from(match[1],'base64')).toString(),tree=ast(js);
  const declaration=tree.statements[0].declarationList.declarations[0];if(declaration.name.getText(tree)!=='__modules'||!ts.isObjectLiteralExpression(declaration.initializer))throw Error('Invalid runtime table');
  const modules=[];for(const prop of declaration.initializer.properties){
   const id=JSON.parse(prop.name.getText(tree)),[factory,deps]=prop.initializer.elements;
   const code=factory.getText(tree),key=hash(code);if(!pool[key]){pool[key]=code;write('native/modules/'+key+'.js',code+'\n')}
   modules.push({id,key,deps:JSON.parse(deps.getText(tree))});
  }
  const tail=js.slice(tree.statements[0].end).trim();
  const script=xml.indexOf('<script type="application/ecmascript">');if(script<0)throw Error('Missing script');
  const prefix=xml.slice(0,script);const matchPoster=prefix.match(/<g id="md-poster"[\s\S]*?<\/g>(?=<script)/); // actual poster removed below by exact root boundary in compiler
  write('native/'+id+'-poster.svg',prefix+'</svg>');
  native[id]={modules,tail,originalSvgBytes:svg.length,originalSvgSha256:item.sha256,originalRuntimeSha256:hash(js)};
 }
 write('native/index.json',JSON.stringify(native,null,2)+'\n');
 write('provenance.json',JSON.stringify({input: 'Math-Diagrams-alpha13.html',sha256:hash(bytes),nativeCount:Object.keys(native).length,uniqueFactories:Object.keys(pool).length,factories:Object.values(native).reduce((s,n)=>s+n.modules.length,0)},null,2)+'\n');
 console.log('Recovered',Object.keys(native).length,'native diagrams and',Object.keys(pool).length,'unique source factories');
}
module.exports={recover,ast,hash};if(require.main===module)recover(process.argv[2],process.argv[3]);
