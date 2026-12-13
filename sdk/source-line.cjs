// Source locations belong to the authoring session, never to serialized geometry.
const lines=new WeakMap();
function mark(value,line){
 lines.set(value,line);
 return value;
}
function located(fn){
 return function(value,...rest){
  try{return fn(value,...rest)}
  catch(e){
   const line=lines.get(value);
   if(line&&!e.message.startsWith('Drawing line '))e.message='Drawing line '+line+': '+e.message;
   throw e;
  }
 };
}
module.exports={mark,located};
