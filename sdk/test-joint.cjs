const sdk=require('./index.cjs'),assert=require('node:assert/strict');
const s='A=drag(-2,0,-4,-1,-1,1);B=drag(2,0,1,4,-1,1);C=drag(0,3,-4,4,2,5);triangle(A,B,C);G=centroid(A,B,C);names().joint';
const spec=sdk.expandDrawing(s).spec;
assert.ok(spec.points.filter(p=>p.visible!==false).every(p=>p.labelSide));
assert.equal(sdk.expandDrawing(s.replace(',-1,1);B',',-1,1).left;B')).spec.points[0].labelSide,'left');
assert.equal(sdk.sampleDrawing(s,0).svg,sdk.sampleDrawing(s,0).svg);
// A wide symbol must clear the circle even when its center is >12 px from the rim.
const wide=sdk.expandDrawing('Wide=(0,0);circle(Wide,.14);names(Wide).joint;view(-3,3,-2,2)').spec;
assert.match(wide.points[0].labelSide,/^(upper|lower)/);
