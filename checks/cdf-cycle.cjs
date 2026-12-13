const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const engines=require('../sdk/node_modules/playwright');
const root=path.resolve(process.argv[2]||'output/cycle/extracted');
const values=[3,5,5,9,13,13,13,18,22,27];
const times=[0,...[...new Set(values)].flatMap(v=>[v/10-.005,v/10+.005]),3.2,3.98,4.01];
async function main(){
 for(const name of ['chromium','firefox','webkit']){
  const browser=await engines[name].launch({executablePath:name==='chromium'?process.env.CHROMIUM_PATH:undefined});
  try{
   const page=await browser.newPage();
   await page.route(/^https?:/,r=>r.abort());
   const file=path.join(root,'drawings/light/cycle-data-shelter-animated.svg');
   await page.goto(pathToFileURL(file).href);
   const coords=await page.evaluate(times=>{
    const svg=document.documentElement;
    svg.pauseAnimations();
    const circle=document.querySelector('circle[r="6"]');
    return times.map(t=>{
     svg.setCurrentTime(t);
     const box=circle.getBBox();
     return [box.x+6,box.y+6];
    });
   },times);
   times.forEach((time,i)=>{
    const x=Math.min((time%4)*10,30);
    const y=values.filter(v=>v<=x).length/values.length;
    const err=Math.hypot(coords[i][0]-(96+x*508/30),coords[i][1]-(360-300*y));
    assert(err<.25,JSON.stringify({name,time,x,y,err,observed:coords[i]}));
   });
   console.log(name,times.length,'CDF positions including ties, hold and loop');
  }finally{await browser.close()}
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
