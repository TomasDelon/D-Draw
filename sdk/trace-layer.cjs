function installTraces(demo,makeFrame=coordinateFrame){
 const {P}=makeFrame(demo.spec.viewport);
 const paths=demo.spec.traces.map(t=>({...t,points:t.samples.map(P)}));
 const draw=demo.staticDraw;
 demo.staticDraw=(g,p)=>{
  for(const path of paths)if(path.closed)g.poly(path.points,path.color,{closed:true,fill:path.filled?path.color:'none',w:path.filled?.25:1.55,dash:path.dashed?'5 4':undefined});
  else g.poly(path.points,path.color,{w:1.55,dash:path.dashed?'5 4':undefined});
  draw(g,p);
 };
}
module.exports=installTraces;
