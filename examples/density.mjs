import { Plot2D, palette2D as ink } from '../Math-Diagrams.mjs'

const f = x => 2 * (1 - x)
const a = 1/4, b = 3/4
const blue = { color: ink.blue.stroke }

export default Plot2D({
  title: 'Probability under a triangular density',
  formula: String.raw`P\!\left(\tfrac14\le X\le\tfrac34\right)=\tfrac12`,
  x: [-0.18, 1.18], y: [-0.28, 2.30], step: 3
}, g => [
  g.area(f, [a, b]),
  [a, b].map(x => g.guide([x, 0], [x, f(x)], { ...ink.dash, stroke: ink.blue.stroke, 'stroke-opacity': 1 })),
  g.curve(() => 0, [-0.18, -0.013]),
  g.curve(f, [0, 1]),
  g.curve(() => 0, [1, 1.14]),
  g.point([0, 0], 4, { ...ink.blue, fill: 'none' }),
  g.point([0, 2], 4, { fill: ink.blue.stroke, stroke: 'none' }),
  g.label('2', [0, 2], { dx: -15, dy: 5 }),
  g.label('0', [0, 0], { dx: -14, dy: 20 }),
  g.label('1', [1, 0], { dx: 0, dy: 21 }),
  g.label(String.raw`\tfrac14`, [a, 0], { dx: 0, dy: 26, attrs: blue }),
  g.label(String.raw`\tfrac34`, [b, 0], { dx: 0, dy: 26, attrs: blue }),
  g.label(String.raw`f(x)=\begin{cases}2(1-x)&0\le x\le1,\\0&\text{otherwise.}\end{cases}`,
          [0.78, 1.80], { dx: 0, dy: 4, fontSize: 17, attrs: blue })
])
