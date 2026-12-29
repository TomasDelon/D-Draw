const fs=require('node:fs')
module.exports=Object.fromEntries(['transmission','saturation','prefix','window','fragment','queue','route'].map(name=>[name,fs.readFileSync(__dirname+'/'+name+'.dd','utf8')]))
