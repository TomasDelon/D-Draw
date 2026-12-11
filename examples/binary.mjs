import { DirectedGraph, palette2D as ink } from '../Math-Diagrams.mjs'

export default DirectedGraph({
  title: 'Binary multiples of three',
  formula: String.raw`\delta(r,b)=(2r+b)\bmod 3,\quad b\in\{0,1\}`
}, ({ state, edge, loop, note }) => {
  const zero = state('0', [98, 174], { initial: true, final: true, r: 30 })
  const one = state('1', [260, 174], { r: 30 })
  const two = state('2', [422, 174], { r: 30 })

  const bit0 = { attrs: ink.green, bend: 24, offset: 21 }
  const bit1 = { attrs: ink.orange, bend: 24, offset: 21 }
  loop(zero, '0', bit0)
  edge(zero, one, '1', bit1)
  edge(one, zero, '1', bit1)
  edge(one, two, '0', bit0)
  edge(two, one, '0', bit0)
  loop(two, '1', bit1)

  note(String.raw`\text{Read the most significant bit first.}\quad r(\varepsilon)=0`, [260, 269], 17)
})
