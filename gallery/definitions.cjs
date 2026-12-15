'use strict';

function createDefinition(kind) {
  const definitions = {
    sequence: {
      title: 'Convergence of a sequence',
      lines: ['aₙ → L  ⇔  ∀ ε > 0, ∃ N ∈ ℕ, ∀ n ∈ ℕ,', 'n ≥ N  ⇒  |aₙ − L| < ε'],
      example: 'aₙ = 1 + (−1)ⁿ/n,  L = 1,  n ≥ 1',
      initial: { eps: .37, n: 9 }, bounds: { eps: [.105, .78], n: [1, 24] },
      xmin: 1, xmax: 24, ymin: -.27, ymax: 2.03, target: 1,
      f: n => 1 + (-1) ** n / n,
      witness: ({ eps }) => Math.floor(1 / eps) + 1,
    },
    limit: {
      title: 'Limit of a function',
      lines: ['lim<tspan baseline-shift="sub" font-size="10">x→c</tspan> f(x) = L  ⇔',
        '∀ ε > 0, ∃ δ > 0, ∀ x ∈ D,',
        '0 < |x − c| < δ  ⇒  |f(x) − L| < ε',
        '<tspan font-size="12">c is an accumulation point of D.</tspan>'],
      example: 'f(x) = x²,  D = [0, 2] ∖ {1},  c = L = 1',
      initial: { eps: .7, x: 1.15 }, bounds: { eps: [.15, 1.25], x: [0, 2] },
      xmin: 0, xmax: 2, ymin: -.48, ymax: 4.12, target: 1, center: 1,
      f: x => x ** 2,
      witness: ({ eps }) => eps / 3,
    },
    continuity: {
      title: 'Continuity at a point',
      lines: ['f is continuous at c ∈ D  ⇔', '∀ ε > 0, ∃ δ > 0, ∀ x ∈ D,', '|x − c| < δ  ⇒  |f(x) − f(c)| < ε'],
      example: 'f(x) = 1 + 0.6|x − 1|,  D = [0, 2],  c = 1',
      initial: { eps: .31, x: 1.36 }, bounds: { eps: [.11, .52], x: [0, 2] },
      xmin: 0, xmax: 2, ymin: .31, ymax: 1.83, target: 1, center: 1,
      f: x => 1 + .6 * Math.abs(x - 1),
      witness: ({ eps }) => eps / .6,
    },
    uniform: {
      title: 'Uniform continuity',
      lines: ['f is uniformly continuous on D  ⇔', '∀ ε > 0, ∃ δ > 0, ∀ x, y ∈ D,', '|x − y| < δ  ⇒  |f(x) − f(y)| < ε'],
      example: 'f(t) = √t,  D = [0, 4]',
      initial: { eps: .75, x: .08, y: .5 }, bounds: { eps: [.23, 1.15], x: [0, 4], y: [0, 4] },
      xmin: 0, xmax: 4, ymin: -1.27, ymax: 3.27,
      f: x => Math.sqrt(x),
      witness: ({ eps }) => eps ** 2,
    },
    lipschitz: {
      title: 'Lipschitz continuity',
      lines: ['f is Lipschitz on D  ⇔', '∃ K ≥ 0, ∀ x, y ∈ D,', '|f(x) − f(y)| ≤ K |x − y|'],
      example: 'f(t) = 0.6|t − 1| + 0.4t,  D = [0, 2]',
      initial: { x: .95, y: 1.55 }, bounds: { x: [0, 2], y: [0, 2] },
      xmin: 0, xmax: 2, ymin: -1.55, ymax: 2.58,
      f: x => .6 * Math.abs(x - 1) + .4 * x,
      witness: () => 1,
    },
  };
  return definitions[kind];
}

function drawDefinition(kind, d, state) {
  const { eps, n, x, y } = state;
  const sequence = kind === 'sequence';
  const limit = kind === 'limit';
  const uniform = kind === 'uniform';
  const lipschitz = kind === 'lipschitz';
  const witness = d.witness(state);
  const c = uniform || lipschitz ? x : d.center;
  const probe = sequence ? n : uniform || lipschitz ? y : x;
  const baseline = uniform || lipschitz ? d.f(x) : d.target;
  const value = d.f(probe);
  const dist = sequence ? n : Math.abs(probe - c);
  const error = Math.abs(value - baseline);
  const threshold = lipschitz ? witness * dist : eps;
  const inDomain = !limit || probe !== c;
  const strictlyBelow = (value, threshold) => value < threshold - Number.EPSILON * 8;
  const antecedent = sequence ? n >= witness : inDomain && strictlyBelow(dist, witness);
  const blue = '#82b7e5';
  const teal = '#73c6af';
  const gold = '#e4ae72';
  const paper = '#101010';
  const white = '#e3e9e7';
  const gray = '#a2b3b4';
  const grid = '#344247';
  const xmin = d.xmin;
  const xmax = d.xmax;
  const left = 43;
  const right = 338;
  const top = 118;
  const bottom = 274;
  const px = v => left + (v - xmin) / (xmax - xmin) * (right - left);
  const py = v => bottom - (v - d.ymin) / (d.ymax - d.ymin) * (bottom - top);
  const pin = (v, min, max) => Math.min(max, Math.max(min, v));
  const f2 = z => String(Number(z.toFixed(3)));
  const text = (x, y, label, fill = white, extra = '') =>
    `<text x="${x}" y="${y}" fill="${fill}" ${extra}>${label}</text>`;
  const line = (x1, y1, x2, y2, stroke, extra = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" ${extra}/>`;
  const dot = (x, y, r, color, fill = color) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="1.25"/>`;
  const area = (x, y, w, h, color, opacity) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" opacity="${opacity}"/>`;
  const dash = 'stroke-dasharray="3 4"';
  const end = 'text-anchor="end"';
  const middle = 'text-anchor="middle"';
  const small = 'font-size="10"';
  const vertical = (v, color, from = top, to = bottom, extra = '') =>
    line(px(v), from, px(v), to, color, extra);
  const horizontal = (v, color, from = left, to = right, extra = '') =>
    line(from, py(v), to, py(v), color, extra);
  const lock = (x, y, color) =>
    `<path d="M${x + 2} ${y + 4}v-1a2.5 2.5 0 0 1 5 0v1 M${x} ${y + 4}h9v6h-9z" fill="none" stroke="${color}" stroke-linejoin="round"/>`;
  const grip = (key, name, x, y, color, position, labelX, labelY, anchor = '') => {
    const [min, max] = d.bounds[key];
    return `<g class="grip" role="slider" tabindex="0" data-bind="${key}" aria-label="${name}" aria-orientation="${key === 'eps' ? 'vertical' : 'horizontal'}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${f2(position)}" style="cursor:${key === 'eps' ? 'ns' : 'ew'}-resize">
      <circle cx="${x}" cy="${y}" r="12" fill="transparent"/>
      ${dot(x, y, 5, color, paper)}${dot(x, y, 1.6, color)}
      ${text(labelX, labelY, name, color, `font-size="11.5" ${anchor}`)}
    </g>`;
  };
  const formula = d.lines.map((s, i) => text(18, limit ? [17, 40, 59, 76][i] : 30 + 19 * i, s.replaceAll(' < ', ' &lt; '), white, 'font-size="17" font-family="Definition Symbols, Georgia, Liberation Serif, serif"')).join('');
  const yminBand = Math.max(d.ymin, baseline - threshold);
  const ymaxBand = Math.min(d.ymax, baseline + threshold);
  const intervalLow = sequence ? witness : Math.max(xmin, c - witness);
  const intervalHigh = sequence ? xmax : Math.min(xmax, c + witness);
  let axes = '';
  for (let i = 0; i <= 4; i++) {
    const position = left + (right - left) * i / 4;
    axes += line(position, top, position, bottom, grid, 'opacity=".55"');
  }
  for (let i = 0; i <= 3; i++) {
    const position = top + (bottom - top) * i / 3;
    axes += line(left, position, right, position, grid, 'opacity=".55"');
  }
  axes += line(left, top, left, bottom, gray) + line(left, bottom, right + 9, bottom, gray);
  axes += `<path d="M${right + 5},${bottom - 3}l4,3 -4,3" fill="none" stroke="${gray}"/>`;
  axes += text(left - 9, top + 2, sequence ? 'aₙ' : 'f', gray, end);
  axes += text(right + 14, bottom + 3, sequence ? 'n' : 't', gray);
  axes += text(left, bottom + 18, f2(xmin), gray, `${middle} ${small}`);
  axes += text(right, bottom + 18, f2(xmax), gray, `${middle} ${small}`);

  let bounds = '';
  let witnessInfo = '';
  let focus = '';
  if (lipschitz) {
    const edge = (z, sign) => baseline + sign * witness * Math.abs(z - c);
    bounds += `<polygon points="${px(xmin)},${py(edge(xmin, 1))} ${px(c)},${py(baseline)} ${px(xmax)},${py(edge(xmax, 1))} ${px(xmax)},${py(edge(xmax, -1))} ${px(c)},${py(baseline)} ${px(xmin)},${py(edge(xmin, -1))}" fill="${teal}" opacity=".14"/>`;
    for (const sign of [-1, 1]) {
      bounds += line(px(xmin), py(edge(xmin, sign)), px(c), py(baseline), teal, dash);
      bounds += line(px(c), py(baseline), px(xmax), py(edge(xmax, sign)), teal, dash);
    }
    focus += line(px(probe), py(baseline), px(probe), py(value), gold);
    for (const edge of [baseline + threshold, baseline - threshold]) {
      if (edge >= d.ymin && edge <= d.ymax) focus += dot(px(probe), py(edge), 2.5, teal);
    }
    witnessInfo = '∃ K = 1';
  } else {
    bounds += area(left, py(ymaxBand), right - left, py(yminBand) - py(ymaxBand), blue, '.12');
    bounds += horizontal(baseline + eps, blue, left, right, dash) + horizontal(baseline - eps, blue, left, right, dash);
    bounds += area(px(intervalLow), top, px(intervalHigh) - px(intervalLow), bottom - top, teal, '.13');
    bounds += vertical(intervalLow, teal, top, bottom, sequence ? '' : dash);
    if (!sequence) bounds += vertical(intervalHigh, teal, top, bottom, dash);
    const bracketX = right + 7;
    focus += line(bracketX, py(baseline), bracketX, py(baseline + eps), blue);
    focus += line(bracketX - 3, py(baseline), bracketX + 3, py(baseline), blue);
    focus += grip('eps', '∀ ε', bracketX, py(baseline + eps), blue, eps, bracketX - 9, py(baseline + eps) - 7, end);
    if (sequence) {
      focus += dot(px(witness), bottom, 3.2, teal);
      witnessInfo = `∃ N = ⌊1/ε⌋ + 1 = ${witness}`;
    } else {
      const rail = bottom - 8;
      focus += line(px(intervalLow), rail, px(intervalHigh), rail, teal, 'stroke-width="1.4"');
      for (const pos of [intervalLow, intervalHigh]) {
        const open = pos === c - witness || pos === c + witness;
        focus += dot(px(pos), rail, 3.1, teal, open ? paper : teal);
      }
      if (limit) focus += dot(px(c), rail, 3.1, teal, paper);
      const rule = limit ? 'ε/3' : uniform ? 'ε²' : 'ε/0.6';
      witnessInfo = `∃ δ = ${rule} ≈ ${f2(witness)}`;
    }
  }

  let trace = '';
  if (sequence) {
    for (let k = xmin; k <= xmax; k++) trace += dot(px(k), py(d.f(k)), 2.6, k >= witness ? teal : white);
  } else {
    const span = (start, stop) => Array.from({ length: 41 }, (_, i) => {
      const at = start + (stop - start) * i / 40;
      return `${i === 0 ? 'M' : 'L'}${px(at)},${py(d.f(at))}`;
    }).join('');
    const path = limit ? span(xmin, c) + span(c, xmax) : span(xmin, xmax);
    trace += `<path d="${path}" fill="none" stroke="${white}" stroke-width="1.65"/>`;
    if (limit) trace += dot(px(c), py(baseline), 4.1, white, paper);
  }

  const ref = sequence || limit ? 'L' : uniform || lipschitz ? 'f(x)' : 'f(c)';
  let readings = horizontal(baseline, gray, left, right, dash);
  readings += text(left - 6, py(baseline) + 4, ref, gray, `${end} ${small}`);
  if (!sequence && !uniform && !lipschitz) {
    readings += vertical(c, gray, py(baseline), bottom, dash);
    readings += text(px(c), bottom + 18, 'c', gray, `${middle} ${small}`);
    if (!limit) readings += dot(px(c), py(baseline), 3.4, white);
  }
  readings += vertical(probe, gold, py(value), bottom, dash);
  const probeLabel = sequence ? '∀ n' : uniform || lipschitz ? '∀ y' : '∀ x';
  const probeKey = sequence ? 'n' : uniform || lipschitz ? 'y' : 'x';
  const pair = uniform || lipschitz;
  const probeY = pair ? bottom + 2 : py(value);
  const labelBefore = pair ? px(probe) > right - 30 : px(probe) > left + 38;
  const probeLabelX = px(probe) + (labelBefore ? -8 : 9);
  const probeLabelY = pair ? bottom - 19 : sequence ? Math.min(bottom - 6, Math.max(py(value), py(baseline - eps)) + 15) : py(value) - 8;
  focus += grip(probeKey, probeLabel, px(probe), probeY, gold, probe, probeLabelX, probeLabelY, labelBefore ? end : '');
  if (!inDomain) focus += `<g pointer-events="none">${dot(px(c), py(baseline), 3.8, white, paper)}</g>`;
  if (inDomain && pair) focus += dot(px(probe), py(value), 3.2, gold);
  if (pair) {
    const anchorX = px(x);
    readings += vertical(x, blue, py(baseline), bottom, dash);
    focus += grip('x', '∀ x', anchorX, py(baseline), blue, x, pin(anchorX - 8, left + 23, right - 3), py(baseline) - 8, end);
  }

  const inputs = [
    eps === undefined ? '' : `ε = ${f2(eps)}`,
    sequence ? `n = ${n}` : `x = ${f2(x)}`,
    pair ? `y = ${f2(y)}` : '',
  ].filter(Boolean).join(',  ');
  let status;
  if (lipschitz) {
    status = `|f(x) − f(y)| ≈ ${f2(error)},  K|x − y| ≈ ${f2(threshold)}`;
  } else if (!inDomain) {
    status = 'x = c is outside D. The open circle marks L.';
  } else {
    const comparison = strictlyBelow(error, eps) ? '&lt;' : '≥';
    const errorLabel = sequence ? '|aₙ − L|' : uniform ? '|f(x) − f(y)|' : `|f(x) − ${ref}|`;
    const premise = sequence ? (antecedent ? 'n ≥ N' : 'n < N') : (antecedent ? 'Inside input band' : 'Outside input band');
    status = `${premise.replace('<', '&lt;')},  ${errorLabel} ≈ ${f2(error)} ${comparison} ε`;
  }
  return `${area(0, 0, 380, 362, paper, 1)}
    <g font-family="Definition Symbols, Liberation Sans, Arial, sans-serif" font-size="12">
      ${formula}
      ${text(18, 95, d.example, gray, 'font-size="12.5"')}
      ${line(18, 105, 362, 105, grid)}
      <g>${axes}<svg x="${left}" y="${top}" width="${right - left}" height="${bottom - top}" viewBox="${left} ${top} ${right - left} ${bottom - top}" overflow="hidden">${bounds}</svg>${readings}${trace}${focus}</g>
      ${line(18, 302, 362, 302, grid)}
      ${text(18, 322, inputs, white, 'font-size="11.5"')}
      ${lock(215, 312, teal)}
      ${text(232, 322, witnessInfo, teal, 'font-size="11.5"')}
      ${text(18, 342, status, gray, 'font-size="11.5"')}
    </g>`;
}

function bindDefinition(svg, kind, create, draw) {
  const definition = create(kind);
  const state = { ...definition.initial };
  const content = svg.querySelector('[data-definition-content]');
  let active;
  function set(key, value, restoreFocus = false) {
    const [min, max] = definition.bounds[key];
    const bounded = Math.min(max, Math.max(min, value));
    state[key] = key === 'n' ? Math.round(bounded) : Math.round(bounded * 1000) / 1000;
    content.innerHTML = draw(kind, definition, state);
    if (restoreFocus) content.querySelector(`[data-bind="${key}"]`).focus({ preventScroll: true });
  }
  function move(event) {
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const local = pt.matrixTransform(svg.getScreenCTM().inverse());
    if (active.key === 'eps') {
      const y = definition.ymin + (274 - local.y) / (274 - 118) * (definition.ymax - definition.ymin);
      const center = kind === 'uniform' ? definition.f(state.x) : definition.target;
      set(active.key, y - center);
    } else {
      set(active.key, definition.xmin + (local.x - 43) / (338 - 43) * (definition.xmax - definition.xmin));
    }
  }
  svg.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-bind]');
    if (!handle || active || event.button !== 0) return;
    active = { key: handle.dataset.bind, id: event.pointerId };
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener('pointermove', event => {
    if (event.pointerId === active?.id) move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    svg.addEventListener(type, event => {
      if (event.pointerId === active?.id) active = undefined;
    });
  }
  svg.addEventListener('keydown', event => {
    const key = event.target.closest('[data-bind]')?.dataset.bind;
    if (!key) return;
    const [min, max] = definition.bounds[key];
    const step = key === 'n' ? 1 : .01;
    const values = { ArrowRight: state[key] + step, ArrowUp: state[key] + step, ArrowLeft: state[key] - step, ArrowDown: state[key] - step, Home: min, End: max };
    if (!Object.hasOwn(values, event.key)) return;
    event.preventDefault();
    set(key, values[event.key], true);
  });
}

function renderDefinition(kind, create, draw, bind) {
  const d = create(kind);
  // The font face embeds nine original mathematical glyphs missing from Liberation fonts.
  const script = `(${bind})(document.currentScript.ownerSVGElement, ${JSON.stringify(kind)}, ${create}, ${draw})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 362" width="380" height="362" aria-label="${d.title}" style="display:block;width:100%;height:auto;touch-action:none">
  <title>${d.title}</title>
  <desc>Drag the handles marked ∀, or focus them and use arrow keys. The locked witness follows the displayed rule.</desc>
  <style>@font-face { font-family: Definition Symbols; src: url(data:font/woff;base64,d09GRgABAAAAAAUIAAoAAAAABlwAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAABPUy8yAAABZAAAADAAAABgZmFm9mNtYXAAAAG4AAAAUAAAAGyJ/IWNZ2x5ZgAAAiAAAAIOAAACsNj443hoZWFkAAAA9AAAADYAAAA2MVjs/GhoZWEAAAEsAAAAHgAAACQG1gMXaG10eAAAAZQAAAAkAAAAJBRUAY9sb2NhAAACCAAAABYAAAAWBCIDeG1heHAAAAFMAAAAGAAAACAAFgAubmFtZQAABDAAAACQAAAA/MaJuExwb3N0AAAEwAAAAEcAAAB+t9EK9QABAAAAAQAAdL+AgV8PPPUAAwPoAAAAAOdG1NIAAAAA50bU0gAg/6gDlALQAAAAAwACAAAAAAAAeJxjYGRgYFb4bwEktzEoMCgwT2EAiqAADgBLpgL1AAB4nGNgZGBg4GLQYeBmAAEmBjQAAAa4AEV4nGNgZvJnnMDAysDCQBx4CWPYAwEDg8JMZW5mhf8WDAzMCgwn0NQqMDAAAPVSBiAB9AAAAcIALwKoACQCdgBDAtoAMgMCAEgDtgA/AZAAIABeACB4nGNgYGBiYGBgBmIRIMkIplkYIoC0EIMAUIRJYaaiqOIlJQYlZiUOJTFl7v//GRjQxLj+/7+fce/DPZN7TPcY7v65+/HOP7BJaAAAeXoViQAAAAAALwBPAHEAxQD6ASABMAFEAVgAAHicZVFNaFNBEJ6Z1DyLgfAS4yM10bz8+GhiRlKRh5pSpKUVLHgQqlAoiK0/DQ29eCpWJB5KoTn1pFDoSb2JVbCgCNJ6DIJ4aIuiIBQPtnq2u3Fe2lh/WL7d2ZlvZ2fmAz8cq3/FCt4AHxiwD4IQBgvAMlOm6zqGB8tyHQ+Gedy8xgdKidLAtH/64uT+yTOcZYMtvKUr34eTw+0hDoU7s53F0dBon/6BQcmZrv+kCr3dyQ5hdFvJQZ99wk5jMqc/oompnP7wGO/rEXqliiYtqRwtmaqICwwt0A1BytKj39VBWJ7aUolpR2wUuxvXdRQXWbZ13Y9PdT9NsLpK99Qs40kGedUBl2iOSn91eBAOQwocyAGgZMoYXoOWazSxfXWavVvyU0ZAc3oZT+vNeWP+7lRk6s5garDsHHUuCCJix8R3XmLjwlnW7+mcekbXuRDNRxO97b3GWHysMBOYuVwNVCfK8fJN8V1py7f18Gup0w9n65/oMz3/Xwkfuohy2n/Yt7mV8mn1jtKsR3Zti96oU7SgemL0QhUal38dMtUuiPtm6cHuVF3pzVsZTx8Lu+iLijUQQCepV3CPXkmi842r/EQvHsI+vdY4ZHiQqNdwnGqSy1MXE5jJ6TV6qUyTNgEIhuoPd+KGMEQ5T/whZgzpDaptrfqObK2y8BLC62jysKlwC+sNDG3z1F7+BYRIrqcAAHicbYs9C8JAEETfJSGihaCdXRArf0dqi6S1SSAJB5c7yEeRxt/uXjwwgguzvJmdBQ68UPhRnNftJ2In7sMxJy6Bk00nXfMYlewluXEPHHHkETjmyjNwsumkPs+bVls9aWezculrZ8ai6WZTDd9DyMlpaNFY0SRyQhklCz21OMNIIZ2OWbhi+Pvx038DDW8lNHicY2BiwA+4GBgYmRiZGVkYWRnZGNkZORg5GbnYS/MyjQwsLcG0kYEBlDaG0hZg2tDQFEK7GEHEDc3AtLGBI5R2AgDWRhN8AA==) format("woff"); unicode-range: U+2099,U+21D2,U+2200,U+2203,U+2208,U+2115,U+2216,U+230A-230B; } .grip:focus-visible { outline: none; } .grip:focus-visible circle:first-child { stroke: #e3e9e7; stroke-dasharray: 2 2; }</style>
  <g data-definition-content="">${draw(kind, d, d.initial)}</g>
  <script><![CDATA[${script}]]></script>
</svg>`;
}

const entries = ['sequence', 'limit', 'continuity', 'uniform', 'lipschitz'].map(kind => ({
  title: createDefinition(kind).title,
  source: `const createDefinition = ${createDefinition.toString()};\n\n`
    + `const drawDefinition = ${drawDefinition.toString()};\n\n`
    + `const bindDefinition = ${bindDefinition.toString()};\n\n`
    + `const renderDefinition = ${renderDefinition.toString()};\n\n`
    + `renderDefinition(${JSON.stringify(kind)}, createDefinition, drawDefinition, bindDefinition);`,
  svg: renderDefinition(kind, createDefinition, drawDefinition, bindDefinition),
}));
module.exports = entries;
Object.defineProperty(entries, 'createDefinition', { value: createDefinition });
