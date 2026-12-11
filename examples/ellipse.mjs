import { Plot2D, RightAngle, polyline, palette2D as ink } from '../Math-Diagrams.mjs'

const P = [1, 1]
const gradient = [2, 4]
const tip = P.map((value, i) => value + gradient[i] / 5)
const tangent = x => (3 - x) / 2

export default Plot2D({
  title: 'The gradient is normal to the level ellipse at P',
  formula: String.raw`f(x,y)=x^2+2y^2=3\qquad \nabla f(P)=(2,4)`,
  origin: [211, 191], units: [68, 68], x: [-2.6, 3.9], y: [-1.4, 1.98]
}, g => {
  const ellipse = Array.from({ length: 240 }, (_, i) => {
    const t = 2 * Math.PI * i / 240
    return g.p([Math.sqrt(3) * Math.cos(t), Math.sqrt(1.5) * Math.sin(t)])
  })
  return [
    polyline(ellipse, true, { ...ink.blue, fill: ink.blue.stroke, 'fill-opacity': 0.09 }),
    g.curve(tangent, [-0.8, 3.75], ink.orange),
    g.vector(P, tip, { ...ink.green, 'stroke-width': 3 }),
    RightAngle(g.p(P), g.p(tip), g.p([2, tangent(2)]), { size: 12 }),
    g.mark(P, 'P(1,1)', { dx: -33, dy: 35 }),
    g.label(String.raw`\tfrac15\nabla f(P)`, tip, { dx: 74, dy: 22 }),
    g.label('x+2y=3', [2.75, tangent(2.75)], { dx: 51, dy: -22, fontSize: 13.5 })
  ]
})
