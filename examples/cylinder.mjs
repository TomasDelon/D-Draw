import { SurfacePlot } from '../Math-Diagrams.mjs'

const turn = [0, 2 * Math.PI]
const cylinder = (t, z) => [Math.cos(t), Math.sin(t), z]

export default SurfacePlot({
  title: 'Oblique section of a unit cylinder',
  formula: String.raw`x^2+y^2=1,\quad -1\le z\le 1,\qquad z=\frac{x}{2}`,
  u: turn, v: [-1, 1], axes: 'xyz',
  azimuth: -2.25, elevation: 0.32
}, cylinder, ({ trace }) => {
  trace(t => [t, Math.cos(t) / 2], turn)
})
