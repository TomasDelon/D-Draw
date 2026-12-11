import { SurfacePlot, Point } from '../Math-Diagrams.mjs'

const side = [-1, 1]
const cut = 1 / 2
const orange = '#e48628'
const saddle = (x, y) => [x, y, x ** 2 - y ** 2]

export default SurfacePlot({
  title: 'Parabolic section of a saddle',
  formula: String.raw`z=x^2-y^2\qquad y=\tfrac12\ \Rightarrow\ z=x^2-\tfrac14`,
  u: side, v: side, axes: 'xyz',
  azimuth: 1.14, elevation: 0.6,
  mesh: { nu: 64, nv: 64, meshU: 8, meshV: 8 },
  overlay({ project }) {
    return [-cut, cut].map(x => Point(project(saddle(x, cut)), 4.2, {
      fill: orange, stroke: '#fff', 'stroke-width': 1.3
    }))
  }
}, saddle, ({ trace }) => {
  trace(x => [x, cut], side, { attrs: { stroke: orange, 'stroke-width': 3 } })
})
