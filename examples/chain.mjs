import { DirectedGraph } from '../Math-Diagrams.mjs'

const tex = String.raw
export default DirectedGraph({
  title: 'Two-state Markov chain and stationary distribution',
  formula: tex`\pi P=\pi,\qquad (\pi_A,\pi_B)=\left(\frac{2}{3},\frac{1}{3}\right)`
}, ({ state, edge, loop }) => {
  const a = state('A', [142, 166], { r: 30 })
  const b = state('B', [378, 166], { r: 30 })
  const arc = { bend: 53, offset: 26 }
  edge(a, b, tex`\frac{1}{4}`, arc)
  edge(b, a, tex`\frac{1}{2}`, arc)
  loop(a, tex`\frac{3}{4}`, { side: 'left' })
  loop(b, tex`\frac{1}{2}`, { side: 'right' })
})
