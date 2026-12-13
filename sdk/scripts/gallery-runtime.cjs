// Link only the SDK's trusted, generated initializers. Never evaluate SVG
// strings. Each mount gets fresh config, palette, DOM bindings and history.
module.exports = function galleryRuntime() {
  const branches = new Map();
  const styles = new Map();
  let prefix, suffix;
  function style(css) {
    if (!css) return 'null';
    if (!styles.has(css)) styles.set(css, styles.size);
    return 'sheet' + styles.get(css);
  }
  function link(init) {
    if (!init) return 'null';
    const begin = '\n/* study:start */\n', end = '\n/* study:end */\n';
    if (!init.includes(begin)) return init; // Four specialized original renderers.
    const [before, body, after, ...extra] = init.split(/\n\/\* study:(?:start|end) \*\/\n/);
    if (!body || !after || extra.length || !init.includes(end)) throw Error('Invalid study boundaries');
    const params = before.match(/\nconst config=([^\n]+);\nconst designProfile=([^\n]+);\n/);
    if (!params) throw Error('Missing inline configuration');
    const head = before.replace(params[0], '\n')
      .replace('function initialize(root)', 'function initialize(root,config,designProfile,branch)');
    if (!head.includes('function initialize(root,config,designProfile,branch)')) throw Error('Unexpected initializer');
    prefix ??= head;
    suffix ??= after;
    if (prefix !== head || suffix !== after) throw Error('Inline runtimes differ outside the registered study');
    if (!branches.has(body)) branches.set(body, branches.size);
    return 'root=>mountStudyVariant(root,' + params[1] + ',' + params[2] + ',' + branches.get(body) + ')';
  }
  function emit() {
    const css = Array.from(styles, ([v,k]) => 'const sheet'+k+'='+JSON.stringify(v)+';\n').join('');
    if (!branches.size) return css;
    const cases = Array.from(branches, ([src,i]) =>
      'case '+i+':{\n'+src+'\n;return quantityRanges;\n}').join('\n');
    return css + 'const mountStudyVariant=' + prefix +
      '\nconst quantityRanges=(()=>{switch(branch){\n' + cases +
      '\ndefault:throw Error("Missing gallery study")}})();\n'+suffix+';\n';
  }
  return {link,style,emit};
};
