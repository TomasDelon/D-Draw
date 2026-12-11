import { SurfacePlot, MathLabel, line } from '../Math-Diagrams.mjs'

const { PI, sin, cos } = Math
const X = (u, v) => [u * cos(v), u * sin(v), v / 3]
const turns = [-PI, PI]
const azimuth = -1.08
const orange = '#ed8e39'

export default SurfacePlot({
  title: 'Helicoid with the boundary u = 1 highlighted',
  formula: String.raw`X(u,v)=\left(u\cos v,\;u\sin v,\;\tfrac{v}{3}\right)`,
  u: [-1, 1], v: turns, axes: 'triad', azimuth, elevation: 0.51,
  mesh: { nu: 24, nv: 96, meshU: 3, meshV: 4 },
  overlay({ project }) {
    const [x, y] = project(X(1, azimuth + PI / 2))
    return [
      MathLabel(String.raw`-1\le u\le 1`, 83, 139, 16),
      MathLabel(String.raw`-\pi\le v\le\pi`, 83, 166, 16),
      line(x + 4, y, 393, y, { stroke: orange }),
      MathLabel('u=1', 427, y + 5, 18, { color: orange })
    ]
  }
}, X, ({ trace }) => {
  trace(v => [1, v], turns, { attrs: { stroke: orange } })
})
