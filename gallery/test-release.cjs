const test=require('node:test')
const assert=require('node:assert/strict')
const {pose}=require('./release.prototype.cjs')

test('pendulum labels follow continuous anchors through vertical in either direction',()=>{
  for(const direction of [1,-1]){
    let previous
    for(let i=-900;i<=900;i++){
      const degrees=direction*i/10,a=degrees*Math.PI/180
      const {T,W,theta}=pose(degrees)
      assert.equal(W.x,24)
      // The tension label stays 22 units along the same normal from the arrow tip.
      assert.ok(Math.abs(T.x*Math.cos(a)-T.y*Math.sin(a)-22)<1e-8)
      if(previous){
        for(const [key,label] of Object.entries({T,theta})){
          const last=previous[key]
          assert.ok(Math.hypot(label.x-last.x,label.y-last.y)<.2,key+' jumped at '+degrees)
          assert.ok(Math.abs(label.opacity-last.opacity)<.011)
        }
      }
      previous={T,theta}
    }
  }
})
