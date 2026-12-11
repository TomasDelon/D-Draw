// No npm install. FFmpeg's librsvg decoder is also the one used by the local studio.
import {spawn} from 'node:child_process';
export async function png(source,width=1040) {
  if(!Number.isInteger(width)||width<64||width>4096)throw new RangeError('Raster width must be an integer from 64 to 4096');
  const box=source.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number);
  if(!box||!box.every(Number.isFinite)||box[2]<=0||box[3]<=0)throw new Error('A finite SVG viewBox is required');
  const height=Math.round(width*box[3]/box[2]);
  if(height<1||height>8192)throw new Error('Raster is too tall');
  const svg=source.replace(/^<svg\b([^>]*)>/,(_,attrs)=>'<svg'+attrs.replace(/\s(?:width|height)="[^"]*"/g,'')+' width="'+width+'" height="'+height+'">');
  return new Promise((resolve,reject)=>{
    const p=spawn('ffmpeg',['-nostdin','-loglevel','error','-f','image2pipe','-frame_size',String(Buffer.byteLength(svg)),
      '-c:v','librsvg','-i','pipe:0','-frames:v','1','-threads','1','-c:v','png','-f','image2pipe','pipe:1'],{timeout:20000});
    let data=[],err='';
    p.on('error',reject);
    p.stdin.on('error',()=>{});
    p.stdout.on('data',b=>data.push(b));
    p.stderr.on('data',b=>err+=String(b).slice(0,512));
    p.on('close',code=>{
      const bytes=Buffer.concat(data);
      if(code||bytes.length<24||bytes.readUInt32BE(16)!==width||bytes.readUInt32BE(20)!==height)
        return reject(new Error(err||'PNG export requires FFmpeg with the librsvg decoder'));
      resolve(bytes);
    });
    p.stdin.end(svg);
  });
}
