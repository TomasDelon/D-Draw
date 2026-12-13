// Build examples with the SDK a recipient actually receives. Write only to a
// new directory. No browser, network service or global npm install is needed.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const sdk=path.resolve(__dirname,'../sdk');
const dest=process.argv[2]&&path.resolve(process.argv[2]);
if(!dest)throw Error('Usage: node scripts/studio-examples.cjs NEW_DIRECTORY [--gif | --all-gifs]');
fs.mkdirSync(dest);
const exec=(file,args,cwd=dest)=>execFileSync(file,args,{cwd,encoding:'utf8'}).trim();
const [tar]=JSON.parse(exec('npm',['pack','--offline','--ignore-scripts','--json','--pack-destination',dest],sdk));
exec('tar',['-xzf',tar.filename]);
fs.renameSync(path.join(dest,'package'),path.join(dest,'sdk'));
fs.unlinkSync(path.join(dest,tar.filename));
const pack=path.join(dest,'sdk');
const {createRevision,recoverRevision,shareRevision}=require(pack);
const {readStudy,keys,studies}=require(path.join(pack,'studies.cjs'));
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');

exec(process.execPath,['scripts/studio-build.cjs'],sdk);
fs.copyFileSync(path.join(sdk,'output/studio/index.html'),path.join(dest,'index.html'));
fs.copyFileSync(path.join(sdk,'../STUDIO.md'),path.join(dest,'START-HERE.md'));
const index=[];
for(const theme of ['light','dark']){
 const folder=path.join(dest,'drawings',theme);
 fs.mkdirSync(folder,{recursive:true});
 for(const {key,mode:only} of studies){
  const source=readStudy(key);
  for(const mode of only?[only.split('-')[0]]:['static','interactive','animated']){
   const options={format:mode+'-svg',theme};
   if(mode==='interactive'&&!source.startsWith('cut('))options.compress=false;
   const result=createRevision(source,options);
   const svg=shareRevision(result.manifest,result.artifact);
   const file=path.join(folder,key+'-'+mode+'.svg');
   fs.writeFileSync(file,svg,{flag:'wx'});
   assert.deepEqual(recoverRevision(fs.readFileSync(file,'utf8')),result);
   if(mode!=='interactive')assert.doesNotMatch(svg,/<script/);
   if(mode==='animated')assert.match(svg,/<animate/);
   index.push({file:path.relative(dest,file),bytes:Buffer.byteLength(svg),revision:result.manifest.revisionId,sha256:hash(file)});
  }
 }
 console.log(theme,keys.length*2+studies.length,'verified editable SVGs');
}
async function finish(){
 const allGifs=process.argv.includes('--all-gifs');
 if(allGifs||process.argv.includes('--gif')){
  fs.mkdirSync(path.join(dest,'gif'));
  const moving=allGifs?studies.filter(({key})=>require(path.join(pack,'motion.cjs')).drawingSampler(readStudy(key)).moving).map(item=>item.key):[];
  for(const key of allGifs?moving:['altitude','rotation','projection','limit','pendulum','sphere','case-26','case-40','case-47','cycle-plane-common-chord','cycle-space-perpendicular','cycle-science-circular-motion','cycle-data-shelter']){
   const name='gif/'+key+'.gif';
   // GIF has binary transparency. Composite translucent scientific surfaces
   // on the gallery's light canvas before palette quantization.
   const planned=require(path.join(pack,'motion.cjs')).drawingSampler(readStudy(key));
   const {encodeFrames}=await import(path.join(pack,'encode.mjs'));
   const bytes=await encodeFrames(t=>planned.sample(t).svg.replace(/^<svg[^>]*>/,
    '$&<rect x="-10000" y="-10000" width="20000" height="20000" fill="white"/>'),
    {format:'gif',seconds:planned.seconds,width:480,fps:15});
   fs.writeFileSync(path.join(dest,name),bytes,{flag:'wx'});
   const args=['-v','error','-select_streams','v','-count_frames','-show_entries','stream=nb_read_frames,width,codec_name','-of','json'];
   const meta=JSON.parse(exec('ffprobe',[...args,name])).streams[0];
   const frames=exec('ffmpeg',['-v','error','-i',name,'-f','framemd5','-']).split('\n').filter(l=>l.startsWith('0,'));
   const unique=new Set(frames.map(l=>l.split(',').pop())).size;
   assert.equal(meta.codec_name,'gif');
   assert.equal(meta.width,480);
   assert.equal(frames.length,+meta.nb_read_frames);
   assert.equal(frames.length,Math.round(planned.seconds*15));
   assert.ok(unique>10);
   console.log(name,frames.length,'frames',unique,'distinct');
   index.push({file:name,frames:frames.length,unique,sha256:hash(path.join(dest,name))});
  }
 }
 fs.writeFileSync(path.join(dest,'exports.json'),JSON.stringify(index,null,2)+'\n');
}
finish().catch(error=>{console.error(error);process.exitCode=1});
