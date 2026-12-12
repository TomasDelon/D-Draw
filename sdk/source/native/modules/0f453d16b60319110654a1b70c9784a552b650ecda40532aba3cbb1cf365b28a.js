function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const planar_mjs_1 = require("../components/planar.mjs");
const definition_mjs_1 = require("../interactive/definition.mjs");
const a = .4, f = x => x * x;
const slope = (0, definition_mjs_1.numberTemplate)(['m_{PQ}\\approx', ''], [{ decimals: 2 }]);
exports.default = {
id: 'secant-limit-direct', title: 'From secant to tangent',
description: 'Drag Q or the orange secant to approach P. The green line is the tangent at P.',
labelMode: 'numeric', numericLabels: [slope.spec],
props: { h: (0, definition_mjs_1.parameter)('Horizontal separation', 1, .05, 1.5, .01) },
build({ h }) {
const P = [a, f(a)], Q = [a + h, f(a + h)], m = 2 * a + h;
const secant = x => P[1] + m * (x - a), tangent = x => P[1] + 2 * a * (x - a);
let handle, object;
const scene = (0, planar_mjs_1.Plot2D)({ id: 'secant-limit-direct', title: 'From secant to tangent',
formula: 'm_{PQ}=\\frac{f(a+h)-f(a)}{h}=2a+h',
x: [-1, 2.2], y: [-.35, 4.6], step: 1 }, g => {
handle = { parameter: 'h', at: g.p(Q), fromPoint: p => g.unproject(p)[0] - a };
const lo = Math.max(-1, a + (-.35 - P[1]) / m), hi = Math.min(2.2, a + (4.6 - P[1]) / m);
object = (0, definition_mjs_1.interactionObject)('secant', [g.p([lo, secant(lo)]), g.p([hi, secant(hi)])], {
drag: 'h', label: 'Drag the secant to move Q along the parabola'
});
return [g.curve(f), g.curve(tangent, [-1, 2.2], { ...planar_mjs_1.palette2D.green, 'stroke-dasharray': '5 3' }),
g.curve(secant, [lo, hi], planar_mjs_1.palette2D.orange), g.point(P), g.point(Q),
g.label('P', P, { dx: -14, dy: -14 }), g.label('Q', Q, { dx: 16, dy: -14 })];
});
scene.children.push((0, planar_mjs_1.MathLabel)(slope(m.toFixed(2)), 164, 294, 16, { color: planar_mjs_1.palette2D.orange.stroke }), (0, planar_mjs_1.MathLabel)("f'(a)=0.8", 373, 294, 16, { color: planar_mjs_1.palette2D.green.stroke }));
return { ...scene, handles: [handle], objects: [object] };
}
};

}
