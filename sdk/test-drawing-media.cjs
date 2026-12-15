const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dd-media-'));
const cli=(...args)=>execFileSync(process.execPath,[path.join(__dirname,'generate-cli.cjs'),...args],{cwd:dir,encoding:'utf8',stdio:'pipe'}).trim();
try{
 const pathSource='P=drag(0,0,-3,3,-2,2);wave(P,3,2,2,3);trace(P).secondary;time(2)';
 assert.throws(()=>cli('gif','A=drag(0,0)','empty.gif'),/motion/);
 for(const [name,source,n,format='gif'] of [['projection',require('./examples/verification/composition.json').Projection,60,'mp4'],['wave',pathSource,20],['cut','cut(sphere(2),1).radius',60]]){
  const output=name+'.'+format;
  cli(format,source,output,'320','10');
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v','-count_frames','-show_entries','stream=nb_read_frames,width,codec_name','-of','json',output],{cwd:dir})).streams[0];
  assert.equal(+meta.nb_read_frames,n);
  assert.equal(meta.width,320);
  assert.equal(meta.codec_name,format==='gif'?'gif':'h264');
  const frames=execFileSync('ffmpeg',['-v','error','-i',output,'-f','framemd5','-'],{cwd:dir,encoding:'utf8'});
  const hashes=new Set(frames.split('\n').filter(line=>line.startsWith('0,')).map(row=>row.split(',').pop()));
  assert.ok(hashes.size>=n/3);
  assert.throws(()=>cli(format,source,output,'320','10'),/exist/i);
 }
 console.log('PASS real GIFs and MP4, frame counts, dimensions, changes and exclusive writes');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
