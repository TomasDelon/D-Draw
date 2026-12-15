'use strict';

const limit = 512;
const magnitude = 1e12;
const chartNames = ['histogram', 'paired', 'scatter', 'box', 'dots', 'cdf'];
const fieldNames = ['title', 'x', 'y', 'bins', 'values', 'row', 'fit', 'sweep', 'density', 'normal', 'equation', 'details', 'ticks'];
const escapeXml = value => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const number = value => Number.isFinite(value) && Math.abs(value) <= magnitude;
const formatNumber = value => String(+value.toPrecision(10));
const tickLabels = values => {
  const concise = values.map(formatNumber);
  return new Set(concise).size === values.length ? concise : values.map(String);
};

function requireData(condition, message) {
  if (!condition) throw new Error(`data: ${message}`);
}

function label(value) {
  return typeof value === 'string' && value.trim() && value.length <= 96 &&
    !/[\x00-\x1f\ud800-\udfff\ufffe\uffff]/u.test(value);
}

function axis(args, name) {
  requireData(args?.length === 4 && label(args[0]) && (args[1] === '' || label(args[1])) &&
    number(args[2]) && number(args[3]) && args[3] - args[2] >= 1e-12,
  `${name} requires a label, unit, and increasing numeric bounds`);
  const [nameText, unit, min, max] = args;
  return { label: nameText, unit, min, max };
}

function checkValues(values, scale) {
  requireData(values.every(value => value === null || number(value)),
    'observations must be numeric or null');
  requireData(values.every(value => value === null || (value >= scale.min && value <= scale.max)),
    'observation outside axis bounds');
}

function parseData(source) {
  requireData(typeof source === 'string' && source.length <= 8192, 'source exceeds 8192 characters or is invalid');
  // Preserve quoted punctuation and ignore comment lines before splitting.
  const statements = source.replace(/^[ \t]*#.*$/gm, '')
    .replace(/"(?:[^"\\\r\n]|\\.)*"|;/g, token => token === ';' ? '\n' : token);
  const lines = statements.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
  requireData(lines.shift() === 'data()', 'expected data()');
  const chart = /^(\w+)\(\)$/.exec(lines.shift() || '')?.[1];
  requireData(chartNames.includes(chart), 'expected a chart declaration');
  const fields = Object.create(null);
  const rows = [];
  for (const line of lines) {
    const call = /^(\w+)\((.*)\)$/.exec(line);
    requireData(call && fieldNames.includes(call[1]), `unknown command: ${line.slice(0, 100)}`);
    const [, name, body] = call;
    let args;
    try {
      args = JSON.parse(`[${body}]`);
    } catch {
      throw new Error(`data: invalid arguments to ${name}`);
    }
    if (name === 'row') {
      rows.push(args);
    } else {
      requireData(!fields[name], `duplicate ${name}`);
      fields[name] = args;
    }
  }
  const spec = { kind: 'data', chart, title: chart };
  for (const name of ['details', 'ticks']) {
    if (fields[name]) {
      requireData(fields[name].length === 0, name + ' takes no arguments');
      spec[name] = true;
    }
  }
  if (fields.title) {
    spec.authoredTitle = true;
    requireData(fields.title.length === 1 && label(fields.title[0]), 'title requires one short string');
    spec.title = fields.title[0];
  }
  const allowed = {
    histogram: ['x', 'bins', 'values', 'density', 'normal'],
    paired: ['y', 'row'],
    scatter: ['x', 'y', 'row', 'fit', 'equation'],
    box: ['x', 'row'],
    dots: ['x', 'values'],
    cdf: ['x', 'values', 'sweep']
  }[chart];
  for (const name of [...Object.keys(fields).filter(name => !['title', 'details', 'ticks'].includes(name)), ...(rows.length ? ['row'] : [])]) {
    requireData(allowed.includes(name), `${name} is unavailable for ${chart}`);
  }
  if (allowed.includes('x')) spec.x = axis(fields.x, 'x');
  if (allowed.includes('y')) spec.y = axis(fields.y, 'y');
  if (allowed.includes('values')) {
    requireData(fields.values?.length > 0 && fields.values.length <= limit, 'expected 1 to 512 observations');
    checkValues(fields.values, spec.x);
    spec.values = fields.values;
  }
  if (chart === 'histogram') {
    const edges = fields.bins;
    requireData(edges?.length >= 2 && edges.length <= 41 &&
      edges[0] === spec.x.min && edges.at(-1) === spec.x.max &&
      edges.every((value, index) => number(value) && (!index || value > edges[index - 1])),
    'bins requires 2 to 41 increasing edges spanning x');
    spec.edges = edges;
    if (fields.density) {
      requireData(fields.density.length === 0, 'density takes no arguments');
      requireData(spec.values.some(value => value !== null), 'density requires a numeric observation');
      requireData(edges.slice(1).every((edge, i) => Number.isFinite(1 / (edge - edges[i]))),
        'bin width exceeds numeric precision');
      spec.density = true;
    }
    if (fields.normal) {
      const [mean, deviation] = fields.normal;
      requireData(spec.density && fields.normal.length === 2 && number(mean) && number(deviation) &&
        deviation > 0 && Number.isFinite(1 / deviation),
      'normal requires density mode, a numeric mean and positive standard deviation');
      spec.normal = { mean, deviation };
    }
  }
  validateChart(spec, rows, fields);
  return spec;
}

function validateChart(spec, rows, fields) {
  if (['paired', 'scatter', 'box'].includes(spec.chart)) {
    const cap = spec.chart === 'scatter' ? limit : 12;
    requireData(rows.length > 0 && rows.length <= cap, `expected 1 to ${cap} rows`);
    spec.rows = rows;
  }
  if (spec.chart === 'paired') {
    checkRowLabels(rows, 3);
    for (const row of rows) checkValues(row.slice(1), spec.y);
  }
  if (spec.chart === 'scatter') {
    requireData(rows.every(row => row.length === 2), 'scatter rows require two coordinates');
    for (const [x, y] of rows) {
      checkValues([x], spec.x);
      checkValues([y], spec.y);
    }
    if (fields.equation) {
      requireData(fields.equation.length === 0 && fields.fit, 'equation requires a least-squares fit and no arguments');
      spec.equation = true;
    }
    if (fields.fit) {
      requireData(fields.fit.length === 1 && fields.fit[0] === 'least-squares',
        'fit requires "least-squares"');
      const complete = rows.filter(row => row.every(value => value !== null));
      requireData(new Set(complete.map(row => row[0])).size >= 2,
        'least-squares requires two distinct complete x values');
      const fit = leastSquares(complete);
      requireData([fit.intercept, fit.slope, fit.predict(spec.x.min), fit.predict(spec.x.max)].every(Number.isFinite),
        'fit exceeds numeric precision');
      spec.fit = fields.fit[0];
    }
  }
  if (spec.chart === 'box') {
    checkRowLabels(rows, 6);
    for (const row of rows) {
      const values = row.slice(1);
      checkValues(values, spec.x);
      requireData(values.every((value, i) => value !== null && (!i || value >= values[i - 1])),
        'box summaries require five ordered numbers');
    }
  }
  if (spec.chart === 'cdf') {
    requireData(spec.values.some(value => value !== null), 'cdf requires at least one numeric observation');
    if (fields.sweep) {
      const [travel, hold] = fields.sweep;
      requireData(fields.sweep.length === 2 && number(travel) && number(hold) &&
        travel >= 0.1 && hold >= 0 && travel + hold <= 60,
      'sweep requires travel and hold seconds, with travel at least 0.1 and total at most 60');
      spec.sweep = { travel, hold };
    }
  }
}

function checkRowLabels(rows, length) {
  requireData(rows.every(row => row.length === length && label(row[0]) && row[0].length <= 16) &&
    new Set(rows.map(row => row[0])).size === rows.length, 'expected unique short row labels and readings');
}

function svgPlot(spec, colors, observations, draw) {
  const { ink = '#18243b', primary = '#2864b5', secondary = '#a34226', paper = 'none' } = colors;
  const scale=colors.design?.typography.scale??1,strokeScale=colors.design?.geometry.strokeScale??1;
  const font=colors.design?.fonts.text??'system-ui,sans-serif';
  const elements = [];
  const emit = (tag, attrs, value) => {
    if(attrs['font-size'])attrs['font-size']*=scale;
    if(attrs.stroke&&attrs.stroke!=='none'&&strokeScale!==1)attrs['stroke-width']=(attrs['stroke-width']??1)*strokeScale;
    const attributes = Object.entries(attrs).map(([name, v]) => ` ${name}="${escapeXml(typeof v === 'number' ? formatNumber(v) : v)}"`).join('');
    if (typeof value === 'function') {
      elements.push(`<${tag}${attributes}>`);
      value();
      elements.push(`</${tag}>`);
    } else {
      elements.push(value === undefined ? `<${tag}${attributes}/>` : `<${tag}${attributes}>${escapeXml(value)}</${tag}>`);
    }
  };
  const left = 96, right = 604, top = 60, bottom = 360;
  const line = (x1, y1, x2, y2, stroke = ink, attrs = {}) =>
    emit('line', { x1, y1, x2, y2, stroke, ...attrs });
  const text = (x, y, value, attrs = {}) =>
    emit('text', { x, y, 'text-anchor': 'middle', ...attrs }, value);
  const map = (axis, start, end) => value => start + (value - axis.min) / (axis.max - axis.min) * (end - start);
  const caption = axis => axis.unit ? `${axis.label} (${axis.unit})` : axis.label;
  const ticks = axis => Array.from({ length: 5 }, (_, i) => axis.min + (axis.max - axis.min) * i / 4);
  const horizontal = (axis, values = ticks(axis)) => {
    const x = map(axis, left, right);
    line(left, bottom, right, bottom);
    const labels = tickLabels(values);
    if (spec.details || spec.ticks) values.forEach((value, i) => {
      line(x(value), bottom, x(value), bottom + 5);
      text(x(value), bottom + 21, labels[i]);
    });
    text((left + right) / 2, 414, caption(axis), { 'font-size': 14 });
    return x;
  };
  const vertical = (axis, values = ticks(axis)) => {
    const y = map(axis, bottom, top);
    line(left, bottom, left, top);
    const labels = tickLabels(values);
    if (spec.details || spec.ticks) values.forEach((value, i) => {
      line(left - 5, y(value), left, y(value));
      text(left - 10, y(value) + 4, labels[i], { 'text-anchor': 'end' });
    });
    if (spec.details || axis === spec.y) text(24, (top + bottom) / 2, caption(axis), { transform: 'rotate(-90 24 210)', 'font-size': 14 });
    return y;
  };
  emit('title', {}, spec.title);
  emit('rect', { width: 660, height: 440, fill: paper });
  if (spec.authoredTitle || spec.details) text(330, 32, spec.title, { 'font-size': 20, 'font-weight': 600 });
  draw({ emit, line, text, horizontal, vertical, left, right, top, bottom, ink, primary, secondary });
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="440" viewBox="0 0 660 440" role="img" aria-label="${escapeXml(spec.title)}" font-family="${escapeXml(font)}" font-size="${12*scale}" fill="${escapeXml(ink)}">${elements.join('')}</svg>`,
    observations, id: `data-${spec.chart}`, title: spec.title
  };
}

function countAxis(max) {
  const step = Math.max(1, Math.ceil(max / 5));
  const end = Math.max(1, Math.ceil(max / step) * step);
  return [{ label: 'Frequency', unit: 'count', min: 0, max: end },
    Array.from({ length: end / step + 1 }, (_, index) => index * step)];
}

function histogram(spec, colors) {
  const { edges, values } = spec;
  const counts = Array(edges.length - 1).fill(0);
  for (const value of values) {
    if (value === null) continue;
    const edge = edges.findIndex(bound => value < bound);
    counts[edge < 0 ? counts.length - 1 : edge - 1]++;
  }
  const missing = values.filter(value => value === null).length;
  const total = values.length - missing;
  const heights = spec.density ? counts.map((count, i) => count / total / (edges[i + 1] - edges[i])) : null;
  const normal = spec.normal && ((x) => Math.exp(-0.5 * ((x - spec.normal.mean) / spec.normal.deviation) ** 2) /
    Math.sqrt(2 * Math.PI) / spec.normal.deviation);
  const peak = normal ? normal(Math.max(spec.x.min, Math.min(spec.x.max, spec.normal.mean))) : 0;
  requireData(!spec.density || ([...heights, peak].every(Number.isFinite) &&
    Number.isFinite(Math.max(...heights, peak) * 1.05)), 'density exceeds numeric precision');
  const observations = { counts, missing, total };
  if (spec.density) observations.densities = heights;
  if (normal) observations.normal = { ...spec.normal };
  return svgPlot(spec, colors, observations, plot => {
    const { emit, text, horizontal, vertical, right, top, bottom, primary, ink } = plot;
    const x = horizontal(spec.x, edges.length <= 9 ? edges : undefined);
    const maxDensity = spec.density ? Math.max(...heights, peak) : 0;
    const y = spec.density ? vertical({ label: 'Density', unit: '', min: 0, max: maxDensity * 1.05 }) :
      vertical(...countAxis(Math.max(...counts)));
    counts.forEach((count, i) => {
      const height = spec.density ? heights[i] : count;
      emit('rect', {
        x: x(edges[i]), y: y(height), width: x(edges[i + 1]) - x(edges[i]),
        height: bottom - y(height), fill: primary, 'fill-opacity': 0.64, stroke: ink
      });
    });
    if (normal) {
      const points = Array.from({ length: 201 }, (_, i) => spec.x.min + (spec.x.max - spec.x.min) * i / 200);
      for (let k = -4; k <= 4; k++) {
        const value = spec.normal.mean + k * spec.normal.deviation;
        if (value > spec.x.min && value < spec.x.max) points.push(value);
      }
      points.sort((a, b) => a - b);
      emit('polyline', { points: points.map(value => `${formatNumber(x(value))},${formatNumber(y(normal(value)))}`).join(' '),
        fill: 'none', stroke: plot.secondary, 'stroke-width': 2, 'aria-label': 'Normal density' });
    }
    if (spec.details && missing) text(right, top - 8, `${missing} missing`, { 'text-anchor': 'end' });
  });
}

function point(plot, cx, cy, fill = plot.primary) {
  plot.emit('circle', { cx, cy, r: 4, fill, stroke: plot.ink });
}

function paired(spec, colors) {
  const differences = spec.rows.map(([, before, after]) =>
    before === null || after === null ? null : after - before);
  return svgPlot(spec, colors, { differences, rows: spec.rows.map(row => [...row]) }, plot => {
    const { vertical, line, text, left, right, bottom, primary } = plot;
    const y = vertical(spec.y);
    const columns = [left + 122, right - 122];
    if (spec.details) text(columns[0], bottom + 32, 'Before');
    if (spec.details) text(columns[1], bottom + 32, 'After');
    const readings = [[], []];
    spec.rows.forEach(([name, before, after], i) => {
      if (before !== null && after !== null) line(columns[0], y(before), columns[1], y(after), primary, {
        'stroke-width': 1.8, 'stroke-dasharray': ['none', '5 3', '2 3', '7 2 2 2'][i % 4]
      });
      [before, after].forEach((value, column) => {
        if (value !== null) readings[column].push({ value, name, missing: (column ? before : after) === null });
      });
    });
    readings.forEach((column, index) => {
      const x = columns[index];
      const direction = index ? 1 : -1;
      column.sort((a, b) => b.value - a.value);
      let labelY = 44;
      column.forEach((reading, i) => {
        const cy = y(reading.value);
        labelY = Math.max(labelY + 14, Math.min(cy, bottom - 14 * (column.length - 1 - i)));
        point(plot, x, cy);
        line(x + direction * 5, cy, x + direction * 14, labelY, plot.ink, { opacity: 0.5 });
        text(x + direction * 18, labelY + 4, reading.name + (spec.details && reading.missing ? ' *' : ''),
          { 'text-anchor': index ? 'start' : 'end' });
      });
    });
    const missing = spec.rows.flatMap(([name, before, after]) =>
      before === null && after === null ? [name + ': both missing'] :
        before === null ? [name + ': missing before'] : after === null ? [name + ': missing after'] : []);
    if (missing.length) {
      if (spec.details) text(330, 417, `* ${missing.length === 1 ? missing[0] : missing.length + ' incomplete rows'}`);
      plot.emit('desc', {}, missing.join(', '));
    }
  });
}

function leastSquares(rows) {
  const [originX, originY] = rows[0];
  const xSpread = Math.max(...rows.map(([x]) => Math.abs(x - originX)));
  const centered = rows.map(([x, y]) => [(x - originX) / xSpread, y - originY]);
  const meanX = centered.reduce((sum, [x]) => sum + x, 0) / rows.length;
  const meanY = centered.reduce((sum, [, y]) => sum + y, 0) / rows.length;
  let xx = 0, xy = 0;
  for (const [x, y] of centered) {
    xx += (x - meanX) ** 2;
    xy += (x - meanX) * (y - meanY);
  }
  const normalizedSlope = xy / xx;
  const slope = normalizedSlope / xSpread;
  const predict = x => originY + (meanY + slope * (x - originX) - normalizedSlope * meanX);
  return { slope, intercept: predict(0), predict };
}

function scatter(spec, colors) {
  const complete = spec.rows.filter(row => row.every(value => value !== null));
  const missing = spec.rows.length - complete.length;
  const fit = spec.fit && leastSquares(complete);
  const residuals = fit ? spec.rows.map(([x, y]) =>
    x === null || y === null ? null : y - fit.predict(x)) : null;
  const observations = { rows: spec.rows.map(row => [...row]), missing, residuals,
    fit: fit ? { slope: fit.slope, intercept: fit.intercept } : null };
  return svgPlot(spec, colors, observations, plot => {
    const { horizontal, vertical, line, text, right, top, secondary, ink } = plot;
    const x = horizontal(spec.x), y = vertical(spec.y);
    if (fit) {
      // Clip the line and residuals to the explicit plotting rectangle.
      const fitY = value => Math.max(spec.y.min, Math.min(spec.y.max, value));
      const xMin = spec.x.min, xMax = spec.x.max;
      const yMin = fit.predict(xMin), yMax = fit.predict(xMax);
      if (Math.max(yMin, yMax) >= spec.y.min && Math.min(yMin, yMax) <= spec.y.max) {
        const at = (atX, atY) => atY === fitY(atY) ? atX :
          Math.max(xMin, Math.min(xMax, atX + (fitY(atY) - atY) / fit.slope));
        line(x(at(xMin, yMin)), y(fitY(yMin)), x(at(xMax, yMax)), y(fitY(yMax)), secondary,
          { 'stroke-width': 2 });
      }
      for (const [a, b] of complete) {
        line(x(a), y(b), x(a), y(fitY(fit.predict(a))), ink, { 'stroke-dasharray': '3 3' });
      }
      if (spec.details) text(plot.left, top - 8, spec.legacy ? 'Solid: least-squares fit · dashed: residuals' : 'Solid fit, dashed residuals', { 'text-anchor': 'start' });
      if (spec.equation) {
        const fixed = value => (Math.abs(value) < 0.005 ? 0 : value).toFixed(2);
        text(right, top + 18, `ŷ = ${fixed(fit.intercept)} ${fit.slope < -0.005 ? '−' : '+'} ${fixed(Math.abs(fit.slope))}x`, { 'text-anchor': 'end' });
      }
    }
    for (const [a, b] of complete) point(plot, x(a), y(b));
    if (spec.details && missing) text(right, top - 8, `${missing} incomplete`, { 'text-anchor': 'end' });
  });
}

function box(spec, colors) {
  const iqrs = spec.rows.map(([, , lower, , upper]) => upper - lower);
  return svgPlot(spec, colors, { iqrs, rows: spec.rows.map(row => [...row]) }, plot => {
    const { horizontal, top, bottom, emit, line, text, left, primary, secondary } = plot;
    const x = horizontal(spec.x);
    spec.rows.forEach(([name, min, lower, median, upper, max], i) => {
      const y = top + (bottom - top) * (i + 0.5) / spec.rows.length;
      const half = Math.min(20, (bottom - top) / spec.rows.length / 3);
      const color = i % 2 ? secondary : primary;
      text(left - 8, y + 4, name, { 'text-anchor': 'end' });
      line(x(min), y, x(lower), y, color);
      line(x(upper), y, x(max), y, color);
      for (const end of [min, max]) line(x(end), y - half / 2, x(end), y + half / 2, color);
      emit('rect', { x: x(lower), y: y - half, width: x(upper) - x(lower),
        height: 2 * half, fill: color, 'fill-opacity': 0.15, stroke: color });
      line(x(median), y - half, x(median), y + half, color, { 'stroke-width': 2 });
    });
  });
}

function distribution(values) {
  const sorted = values.filter(value => value !== null).sort((a, b) => a - b);
  const counts = new Map();
  for (const value of sorted) counts.set(value, (counts.get(value) || 0) + 1);
  return { counts, sorted, total: sorted.length, missing: values.length - sorted.length };
}

function dots(spec, colors) {
  const { counts, sorted, total, missing } = distribution(spec.values);
  const mean = total ? sorted.reduce((sum, value) => sum + value, 0) / total : null;
  const median = total ? (sorted[Math.floor((total - 1) / 2)] + sorted[Math.floor(total / 2)]) / 2 : null;
  return svgPlot(spec, colors, { mean, median, frequencies: [...counts], total, missing }, plot => {
    const { horizontal, emit, text, left, right, bottom, top, primary, secondary } = plot;
    const x = horizontal(spec.x);
    const max = Math.max(1, ...counts.values());
    const gap = Math.min(13, (bottom - top - 108) / max);
    for (const [value, count] of counts) {
      for (let i = 0; i < count; i++) {
        emit('circle', { cx: x(value), cy: bottom - 8 - i * gap,
          r: Math.min(4, gap / 2.4), fill: primary });
      }
    }
    if (spec.details) [['Mean', mean, primary], ['Median', median, secondary]].forEach(([name, value, color], index) => {
      if (value === null) return;
      const y = top + 18 + index * 36;
      plot.line(left, y, right, y, color, { opacity: 0.38 });
      plot.line(x(value), y - 5, x(value), y + 5, color, { 'stroke-width': 3 });
      const rounded = +value.toPrecision(4);
      text(left, y - 8, `${name} ${rounded===value?'=':'≈'} ${rounded}`, { 'text-anchor': 'start' });
    });
    if (spec.details && missing) text(right, top - 8, `${missing} missing`, { 'text-anchor': 'end' });
  });
}

function cdf(spec, colors, phase, animate) {
  const { counts, total, missing } = distribution(spec.values);
  let cumulative = 0;
  const steps = [...counts].map(([value, count]) => [value, (cumulative += count) / total]);
  const { min, max } = spec.x;
  const sweep = spec.sweep;
  const seconds = sweep ? sweep.travel + sweep.hold : 0;
  const progress = sweep ? Math.min(1, Math.max(0, phase) * seconds / sweep.travel) : 0;
  const location = progress === 1 ? max : min + (max - min) * progress;
  // Compare in phase space so sampling and the discrete animation use the same jump times.
  const timeAt = value => ((value - min) / (max - min)) * (sweep.travel / seconds);
  const probability = sweep ? steps.reduce((f, [value, p]) => phase >= timeAt(value) ? p : f, 0) : 0;
  return svgPlot(spec, colors, { steps, total, missing,
    probe: sweep ? { x: location, probability } : null }, plot => {
    const { horizontal, vertical, line, emit, text, right, top, ink, primary, secondary } = plot;
    const x = horizontal(spec.x);
    const y = vertical({ label: 'Probability', unit: '0–1', min: 0, max: 1 });
    let previous = [min, 0];
    for (const [value, p] of steps) {
      line(x(previous[0]), y(previous[1]), x(value), y(previous[1]), primary, { 'stroke-width': 2 });
      line(x(value), y(previous[1]), x(value), y(p), primary, { opacity: 0.45, 'stroke-dasharray': '2 3' });
      previous = [value, p];
    }
    line(x(previous[0]), y(previous[1]), x(max), y(previous[1]), primary, { 'stroke-width': 2 });
    let lower = 0;
    steps.forEach(([value, p]) => {
      point(plot, x(value), y(lower), colors.paper || '#fff');
      point(plot, x(value), y(p));
      lower = p;
    });
    if (sweep) {
      emit('circle', { cx: x(location), cy: y(probability), r: 6, fill: secondary, stroke: ink }, () => {
        if (!animate) return;
        const attrs = { dur: `${seconds}s`, repeatCount: 'indefinite' };
        const travelFraction = sweep.travel / seconds;
        emit('animate', { ...attrs, attributeName: 'cx',
          values: [x(min), x(max), ...(sweep.hold ? [x(max)] : [])].join(';'),
          keyTimes: [0, travelFraction, ...(sweep.hold ? [1] : [])].join(';') });
        const times = [0], levels = [y(probability)];
        for (const [value, p] of steps) {
          const time = timeAt(value);
          if (time === times.at(-1)) levels[levels.length - 1] = y(p);
          else {
            times.push(time);
            levels.push(y(p));
          }
        }
        emit('animate', { ...attrs, attributeName: 'cy', calcMode: 'discrete',
          values: levels.join(';'), keyTimes: times.join(';') });
      });
    }
    if (spec.details && missing) text(right, top - 8, `${missing} missing`, { 'text-anchor': 'end' });
  });
}

const charts = { histogram, paired, scatter, box, dots, cdf };

function dataRenderer(spec, colors = {}, design) {
  colors={...colors,design};
  const moving = Boolean(spec.sweep);
  const seconds = moving ? spec.sweep.travel + spec.sweep.hold : 0;
  function sample(phase = 0) {
    requireData(Number.isFinite(phase) && phase >= 0 && phase <= 1, 'phase must be between 0 and 1');
    return charts[spec.chart](spec, colors, phase, false);
  }
  return {
    seconds, moving, sample,
    render(format, phase = 0) {
      if (format === 'animated-svg' && moving) return cdf(spec, colors, 0, true);
      requireData(format === 'static-svg', moving ? 'supported formats are static-svg and animated-svg' :
        'supported format is static-svg');
      return sample(phase);
    }
  };
}

module.exports = { parseData, dataRenderer };
