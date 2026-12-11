import { DirectedGraph } from '../Math-Diagrams.mjs'

export default DirectedGraph({
  title: 'Minimal DFA for words ending in ab',
  formula: String.raw`L = \{a,b\}^{*}ab`
}, ({ state, edge, loop }) => {
  const start = state('q_0', [100, 157], { initial: true })
  const suffixA = state('q_1', [264, 157])
  const suffixAB = state('q_2', [428, 157], { final: true })

  loop(start, 'b')
  edge(start, suffixA, 'a')
  loop(suffixA, 'a')
  edge(suffixA, suffixAB, 'b', { bend: 30 })
  edge(suffixAB, suffixA, 'a', { bend: 30 })
  edge(suffixAB, start, 'b', { bend: 100 })
})
