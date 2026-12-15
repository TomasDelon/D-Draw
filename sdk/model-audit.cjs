'use strict'

// A deliberately small, bounded inspection of serialized SVG, not an XML renderer.
function auditModel(svg) {
  if (typeof svg !== 'string') throw new TypeError('auditModel expects an SVG string')
  const warnings = []
  const warn = (code, ids, suggestion) => {
    if (warnings.length < 1000) warnings.push({ code, ids: ids.filter(Boolean), suggestion })
  }
  if (svg.length > 1000000) warn('audit-truncated', [], 'Inspect a smaller SVG; the audit examined only the first 1,000,000 characters.')
  const source = svg.slice(0, 1000000).replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const attributes = str => Object.fromEntries([...str.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1], m[2] ?? m[3]]))
  const root = /<svg\b([^>]*)>/i.exec(source)
  const rootAttrs = attributes(root ? root[1] : '')
  const vb = (rootAttrs.viewBox || '').trim().split(/[\s,]+/).map(Number)
  const viewport = vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0 ? vb : null
  const color = value => {
    if (!value) return null
    const named = { black: '#000000', white: '#ffffff', red: '#ff0000', blue: '#0000ff', gray: '#808080', grey: '#808080' }
    let c = named[value.toLowerCase()] || value
    if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + [...c.slice(1)].map(x => x + x).join('')
    if (!/^#[0-9a-f]{6}$/i.test(c)) return null
    const rgb = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]
  }
  const rect=attributes(source.match(/<rect\b([^>]*)>/i)?.[1]||'')
  const paper=viewport&&Number(rect.width)===viewport[2]&&Number(rect.height)===viewport[3]?rect.fill:null
  const texts = []
  let count = 0
  const re = /<([a-z][\w:-]*)\b([^>]*?)(?:\/?)>(?:([^<]*)<\/text\s*>)?/gi
  for (const match of source.matchAll(re)) {
    if (++count > 10000) { warn('audit-truncated', [], 'Reduce the element count or inspect the SVG in parts.'); break }
    const tag = match[1].toLowerCase(), attrs = attributes(match[2]), id = attrs.id || attrs['data-object']
    for (const [name, value] of Object.entries(attrs)) {
      if (/^(?:x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|d|points|viewBox|transform|stroke-width|font-size)$/i.test(name) && (/(?:^|[^a-z])(?:nan|[+-]?infinity)(?:$|[^a-z])/i.test(value) || [...value.matchAll(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi)].some(m => !Number.isFinite(Number(m[0]))))) {
        warn('nonfinite-value', [id], `Replace the nonfinite value in ${name} with a finite number.`)
        break
      }
    }
    if ((tag === 'path' && (attrs.d || '').length > 50000) || ((tag === 'polyline' || tag === 'polygon') && (attrs.points || '').length > 50000)) {
      warn('costly-geometry', [id], 'Reduce path commands or sample fewer geometry points.')
    }
    if (tag !== 'text' || match[3] === undefined || texts.length >= 500) continue
    if(attrs['data-deferred']==='collision'){
      warn('deferred-label',[id],'Shorten the label, separate nearby objects or move a secondary label to another view.')
      continue
    }
    const x = Number(attrs.x || 0), y = Number(attrs.y || 0), size = Number(attrs['font-size'] || 16)
    const width = match[3].length * size * 0.6
    if (![x, y, size, width].every(Number.isFinite) || size <= 0) continue
    let left = x
    if (attrs['text-anchor'] === 'middle') left -= width / 2
    if (attrs['text-anchor'] === 'end') left -= width
    const box = { id, left, right: left + width, top: y - size, bottom: y + size * .2 }
    for (const other of texts) if (box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top) {
      warn('text-collision', [other.id, id], 'Move or shorten the overlapping labels.')
    }
    if (viewport && (box.left < viewport[0] || box.top < viewport[1] || box.right > viewport[0] + viewport[2] || box.bottom > viewport[1] + viewport[3])) {
      warn('clipping', [id], 'Move the label inward or expand the viewBox.')
    }
    const fg = color(attrs.fill || rootAttrs.fill || 'black'), bg = color(paper || rootAttrs['background-color'] || 'white')
    if (fg !== null && bg !== null && (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05) < 4.5) {
      warn('low-contrast', [id], 'Choose a text color with greater contrast against the background.')
    }
    texts.push(box)
  }
  if (texts.length >= 500) warn('audit-truncated', [], 'Inspect fewer than 500 labels at a time for complete collision checks.')
  return warnings
}
module.exports = { auditModel, ...require("./glyphs.cjs") }
