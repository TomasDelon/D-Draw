// Exercise the complete CLI, including responsive SVG layout and librsvg.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const cli=path.resolve(process.argv[2]||'sdk','generate-cli.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ddraw-size-'));
try{
 const file=path.join(dir,'slide.gif');
 const source='A=(0,0);B=(4,0);P=slide(A,B,.4,.2,.8);segment(A,B);move(P,3,0);fit()';
 execFileSync(process.execPath,[cli,'gif',source,file,'520','2']);
 const data=fs.readFileSync(file);
 assert.deepEqual([data.readUInt16LE(6),data.readUInt16LE(8)],[520,292]);
 console.log('Responsive 640 × 360 construction exported at 520 × 292');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
