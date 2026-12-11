import { Plot2D, palette2D as ink } from '../Math-Diagrams.mjs'

const line = x => 2 * x
const parabola = x => x ** 2
const domain = [-1.2, 2.9]

export default Plot2D({
  title: 'Area between a line and a parabola',
  formula: String.raw`A = \int_0^2 (2x-x^2)\,dx = \frac{4}{3}`,
  x: domain,
  y: [-1.05, 5.4]
}, g => [
  g.between(line, parabola, [0, 2]),
  g.curve(line, domain, ink.blue),
  g.curve(parabola, domain, ink.orange),
  g.mark([0, 0], '(0,0)', { dx: 30, dy: 23 }),
  g.mark([2, 4], '(2,4)', { dx: -33, dy: -12 }),
  g.label('y=2x', [0.59, 2.18], { dx: 0, attrs: { color: ink.blue.stroke } }),
  g.label('y=x^2', [1.69, 1.18], { dx: 0, attrs: { color: ink.orange.stroke } })
])
