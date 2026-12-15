// The compiler limits regular molecular rings to 3 through 12 vertices.
module.exports=n=>Array.from({length:n},(_,i)=>[Math.cos(2*Math.PI*i/n),Math.sin(2*Math.PI*i/n)])
