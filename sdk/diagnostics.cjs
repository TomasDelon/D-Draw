// Advisory classification only: never executes, repairs, or echoes caller content.
const rules = [
  ['MD_NEEDS_DIRECT_AUTHORING', 'authoring', /^needs-direct-authoring$/, 'A complete SVG must be authored for this request.', 'Run context with the same settings, author the SVG, then submit it with accept. Review trusted code before use.', 'DUAL-MODE.md'],
  ['MD_PROFILE_MISMATCH', 'configuration', /^Direct SVG does not attest the requested profile, theme and format;/, 'The direct submission does not match the requested configuration.', 'Run context with the intended settings and author or explicitly submit against that profileHash, theme and format.', 'DUAL-MODE.md'],
  ['MD_UNSUPPORTED_CAPABILITY', 'capability', /^(?:Unsupported mathematical family:|Unsupported profile settings for |Direct mode accepts complete SVG documents;)/, 'The compiled path or requested format cannot represent this request.', 'Inspect capabilities and profileCoverage; choose supported settings or author a complete SVG using context.', 'DUAL-MODE.md'],
  ['MD_UNKNOWN_RECIPE', 'selection', /^(?:Unknown registered diagram: |Unknown diagram |No configured alternative for )/, 'The requested recipe or configured alternative is not registered.', 'Run capabilities and select a registered ID or submit a supported data-only specification.', 'AUTHORING.md'],
  ['MD_UNKNOWN_PRESET', 'selection', /^Unknown preset(?: |$)/, 'The requested preset is not registered for this recipe.', 'Inspect the recipe presets and use an exact preset name, or omit the preset option.', 'AUTHORING.md'],
  ['MD_REVISION_INTEGRITY', 'revision', /^(?:Revision integrity mismatch|Artifact integrity mismatch)$/, 'The revision manifest or artifact differs from its recorded hashes.', 'Retrieve the matching original manifest and artifact, then run revision-verify. Do not edit recorded hashes to bypass the mismatch.', 'REVISIONS.md'],
  ['MD_REVISION_REBUILD', 'revision', /^(?:Rebuild does not reproduce the recorded revision|SDK version mismatch; explicit migration required)$/, 'This SDK cannot reproduce the recorded revision as requested.', 'Use the recorded SDK version and original source; verify the revision before an explicit migration.', 'REVISIONS.md'],
  ['MD_REVISION_PATCH', 'revision', /^(?:Invalid JSON pointer|Invalid revision patch path|Invalid array index|Array index out of bounds|Patch path crosses a non-container|Invalid patch operation|Patch must retain input and options|Patch does not change the source|Expected 1[–-]128 patch operations|Expected 1 to 128 patch arrays)$|^Patch path does not exist: /, 'The revision patch is invalid or does not change the source.', 'Check add/remove/replace operations and JSON pointers under /input or /options against the verified source.', 'REVISIONS.md'],
  ['MD_REVISION_MANIFEST', 'revision', /^(?:Invalid revision manifest|Invalid revision source|Invalid artifact metadata|Expected artifact bytes|Unexpected revision artifact|Missing compiled artifact|Compiled revision requires a catalog ID or data-only specification)$|^Revision options must use /, 'The revision source, manifest or artifact metadata is not supported.', 'Use a manifest from revision-create with compiled or hybrid source and matching options; run revision-verify.', 'REVISIONS.md'],
  ['MD_PYTHON_UNAVAILABLE', 'runtime', /^(?:Direct structural validator|Browser audit) unavailable: .*\bENOENT\b/, 'The Python executable for direct SVG validation was not found.', 'Install Python 3 or set PYTHON to an available Python 3 executable, then retry validation.', 'PORTABILITY.md'],
  ['MD_BROWSER_UNAVAILABLE', 'runtime', /^(?:(?:browserType\.launch|BrowserType\.launch): )?Executable doesn't exist at /, 'The requested browser executable was not found.', 'Install the browser for the project Playwright version (for example, npx playwright install chromium) and retry the browser check.', 'VALIDATION.md'],
  ['MD_BROWSER_UNAVAILABLE', 'runtime', /^(?:ModuleNotFoundError: No module named ['"]playwright['"]|Traceback \(most recent call last\):[\s\S]*\nModuleNotFoundError: No module named ['"]playwright(?:\.sync_api)?['"]\r?\n?$|Cannot find (?:module|package) ['"]playwright['"])/, 'The Playwright runtime is unavailable.', 'Install the project Playwright dependencies and browser binaries, then retry the browser check.', 'VALIDATION.md'],
  ['MD_DIRECT_VALIDATOR', 'direct-validation', /^Direct structural validator (?:unavailable|failed):/, 'The direct SVG structural validator could not complete.', 'Check Python 3 availability and the validator locally; rerun validation before accepting the SVG.', 'DUAL-MODE.md'],
  ['MD_DIRECT_TRUST', 'direct-validation', /^Browser audit requires explicit review of the authored script; structural validation does not establish trust$/, 'A browser audit requires prior review of the authored script.', 'Review the complete authored code before explicitly opting into an audit. Structural validation establishes neither trust, code safety nor mathematical correctness.', 'DUAL-MODE.md'],
  ['MD_DIRECT_VALIDATION', 'direct-validation', /^(?:Direct SVG validation failed:|Expected a direct SVG document of at most 5 MiB$|Invalid direct SVG submission$)/, 'The direct SVG submission failed structural or submission checks.', 'Check XML, local references, format, size and submission fields. Review authored code separately: validation proves neither code safety nor mathematical correctness.', 'DUAL-MODE.md'],
  ['MD_PROFILE_CONFIGURATION', 'configuration', /^(?:(?:Unknown|Invalid) setting profile\.|profile(?:\.[A-Za-z]+)* must be a plain object$|Ink and paper must have a contrast ratio of at least 4\.5 in |contextOpacity must be at least unrelatedOpacity$|Invalid hostTheme$|Invalid profile layers$|Unknown generation option$|Unknown generation mode or format$|Invalid variant$|Invalid theme$|Invalid posterQuality$|Configured variant requires a registered ID$|Direct artifact cannot enter compiled mode$|Hybrid mode requires a composition$|Use auto or hybrid mode for a composition$)/, 'The profile or generation options do not satisfy the configuration contract.', 'Run check-profile for profile layers and inspect schema; check generation mode, format, variant and hostTheme against capabilities.', 'CONFIGURATION.md'],
  ['MD_POINT_DOMAIN', 'schema', /^(?:Point domain outside viewport|Point domain may leave the visible y range; widen viewport or narrow domain|Vector outside its domain|Initial point outside its constraint|Snap point outside domain|Preset outside point domain|Preset outside domain|Unknown point domain|Invalid point domain|Expected increasing point domain|Fixed point domain must equal initial x|Projection line may collapse; use separated point domains|Inversion domain may meet its center|Expected positive radial domain)$|^(?:Initial point outside viewport: |(?:Curve point|Point) outside domain: )/, 'A point, preset or derived construction violates its declared domain or viewport.', 'Check initial values, snap anchors and presets against domains; adjust domains or viewport and avoid singular configurations.', 'CONSTRUCTIONS.md'],
  ['MD_SCHEMA', 'schema', /^(?:Unsupported diagram schema version|Expected a data-only diagram specification|Invalid (?:curve study|projection spec|construction spec|viewport|coordinate|range|ID|identifier|title|point|points|vector|vector initial value|direction|direction interval|readouts|presets|curve|height|camera)|Expected increasing (?:range|x range|y range)|Expected finite number|Unknown sphere section field|Supported curve types: polynomial, sin, cos|Supported constructions: tangent, normal, secant|Unsupported point operator|Unsupported readout quantity|Unsupported readout|Unknown semantic role|Unknown semantic color|Unknown shape|Duplicate preset name|Invalid preset point|Viewport must contain the full projection disk|Height must stay within the sphere|Sphere radius must be \.05–100)$/, 'The diagram specification does not satisfy a supported data schema.', 'Compare the specification with the matching family example; check schemaVersion, allowed fields, types and finite numeric ranges.', 'AUTHORING.md'],
  ['MD_DRAWING_REFERENCE', 'authoring', /^(?:Drawing line \d+: )?Unknown point [A-Za-z][A-Za-z0-9_]* \(define it first\)$/, 'A point reference is missing or is used before its declaration.', 'Check the point name and define it earlier in the drawing.', 'AUTHORING.md'],
  ['MD_DRAWING_MODIFIER', 'authoring', /^(?:Drawing line \d+: )?Unknown modifier \.[a-z]+$/, 'The modifier is not supported on this object.', 'Check the modifiers allowed for points and shapes in the drawing guide.', 'AUTHORING.md'],
  ['MD_SCHEMA', 'schema', /^Point dependency must be defined earlier: /, 'A construction references a point before it is defined.', 'Define each dependency before the point or shape that uses it; check point IDs.', 'CONSTRUCTIONS.md'],
  ['MD_SCHEMA', 'schema', /^(?:Unexpected token .* in JSON(?: at position \d+)?|Unexpected token .* is not valid JSON|Unexpected end of JSON input|Expected (?:property name or|double-quoted property name|.* after property value|.* after JSON)|Unexpected non-whitespace character after JSON)/, 'An input could not be parsed as JSON.', 'Validate the input JSON locally, including quoting, commas and complete objects, then retry.', 'AUTHORING.md']
];

// Read data properties only. Do not call toString, custom getters, or inspect causes.
function dataProperty(value, key) {
  if (!value || typeof value !== 'object') return undefined;
  try { return Object.getOwnPropertyDescriptor(value, key)?.value; } catch { return undefined; }
}
function diagnoseError(error, context = {}) {
  const raw = typeof error === 'string' ? error : dataProperty(error, 'message');
  let message = typeof raw === 'string' ? raw.slice(0, 4096) : '';
  // The audit CLI wraps known runtime messages; strip only that fixed wrapper.
  if (message.startsWith('Browser audit failed: ')) message = message.slice('Browser audit failed: '.length);
  let rule;
  if (dataProperty(context, 'status') === 'needs-direct-authoring') rule = rules[0];
  else rule = rules.find(([, , pattern]) => pattern.test(message));
  if (!rule && dataProperty(context, 'stage') === 'direct-validation' && error instanceof SyntaxError) {
    rule = ['MD_DIRECT_SYNTAX', 'direct-validation', null, 'Authored SVG JavaScript failed syntax checking.', 'Correct the inline script syntax and retry. Review code and mathematics separately; syntax checks prove neither safety nor correctness.', 'DUAL-MODE.md'];
  }
  const [code, stage, , explanation, nextStep, reference] = rule ?? [
    'MD_UNKNOWN', 'unknown', null, 'This error is not recognized by the diagnostics catalog.',
    'Inspect the original error locally, reduce the failing request, and consult the relevant API documentation. Share only redacted details when reporting it.', 'DIAGNOSTICS.md'
  ];
  return {schemaVersion: 1, code, stage, known: Boolean(rule), explanation, nextStep, reference};
}
module.exports = {diagnoseError};

// Scene ordinals count delimiters outside quoted strings. Resolve nested
// errors only through authored children, never through an imported asset.
function sceneDiagnostic(source,message){
  const scene=require('./scene.cjs');
  const prefix=/^(?:Scene line \d+: )+/.exec(message)?.[0]||'';
  const lines=Array.from(prefix.matchAll(/Scene line (\d+)/g),m=>Number(m[1]));
  const open=/^Missing end\(\) for \w+ at line (\d+)/.exec(message);
  if(open)lines.push(Number(open[1]));
  if(!lines.length)return;
  let ordinal=lines[0];
  if(lines.length>1){
    let rows=scene.authored(source);
    for(const n of lines){
      const row=rows?.find(r=>r.line===n);
      if(!row)break;
      ordinal=n;
      rows=row.children;
    }
  }
  const statement=scene.statementSpan(source,ordinal);
  if(!statement)return;
  const detail=message.slice(prefix.length);
  const result={code:'DRAWING_ERROR',message:detail,statement,span:statement,line:source.slice(0,statement.start).split('\n').length};
  const missing=/^Unknown scene reference (\w+)$/.exec(detail);
  if(missing){
    result.code='MISSING_REFERENCE';
    result.hint='Declare the name earlier in this scope or correct its spelling.';
    const matches=Array.from(source.slice(statement.start,statement.end).matchAll(/\b[A-Za-z_]\w*\b/g)).filter(m=>m[0]===missing[1]);
    if(matches.length===1){
      const start=statement.start+matches[0].index;
      result.span={start,end:start+missing[1].length};
    }
  }else if(/^Invalid TeX label/.test(detail)){
    result.code='INVALID_TEX';
    result.hint='Check the TeX command and balance its braces inside the quoted label.';
  }else if(/^Use (drag|input|choice)\(initial,min,max\)/.test(detail)){
    result.code='INVALID_DOMAIN';
    result.hint='Order the bounds and choose an initial value inside them.';
  }else if(/^(Use (each|samples)\(.*entries|Too many |.*exceeds .*budget)/.test(detail)){
    result.code='EXPANSION_LIMIT';
    result.hint='Reduce the sample count or move constant geometry outside the repeated block.';
  }else if(open){
    result.code='UNCLOSED_BLOCK';
    result.hint='Add end() after the final statement of this block.';
  }
  return result;
}

// Source diagnostics for scenes, planar drawings and named model statements. Offsets are UTF-16,
// zero-based and end-exclusive, matching String.prototype.slice.
function diagnoseDrawing(source) {
  if (typeof source !== 'string') throw new TypeError('Expected drawing source');
  const {expandDrawing, parseStatement} = require('./drawing.cjs');
  try { expandDrawing(source); return null; } catch (error) {
    const message = error.message;
    const lineMatch = /^Drawing line (\d+): (.*)$/.exec(message);
    const detail = lineMatch ? lineMatch[2] : message;
    if (source.length>8192 && /8192 characters/.test(detail)) {
      return {code:'EXPANSION_LIMIT',message:detail,line:source.slice(0,8192).split(/\n/).length,span:{start:8192,end:source.length}};
    }
    if(source.startsWith('scene(')&&source.length<=8192){
      const diagnostic=sceneDiagnostic(source,detail);
      if(diagnostic)return diagnostic;
    }
    const lines = source.split(/\r?\n/);
    const line = lineMatch ? Number(lineMatch[1]) : null;
    let location=error.statement;
    if(!location&&(Number.isInteger(error.ordinal)||error.binding||error.selection||error.formula)){
      const rows=require('./authored-statements.cjs')(source).filter(r=>r.start>=(error.prefix||0));
      if(Number.isInteger(error.ordinal))location=rows[error.ordinal];
      else{
        const matches=rows.filter(({text})=>{
          if(error.formula)return /^(\w+)\s*\(/.exec(text)?.[1]===error.formula||text.startsWith('param('+error.formula+',');
          return error.binding&&/^(\w+)\s*=/.exec(text)?.[1]===error.binding;
        });
        if(matches.length===1)location=matches[0];
        else if(error.selection||/^Inline\d+$/.test(error.binding)){
          const views=rows.filter(p=>p.text.startsWith('show('));
          if(views.length===1)location=views[0];
        }
      }
    }
    const shift=span=>({start:span.start+(error.prefix||0),end:span.end+(error.prefix||0)});
    if(error.statement)location=shift(error.statement);
    const part=span=>span&&{...span,text:source.slice(span.start,span.end)};
    const statement=part(location);
    const result = {code:'DRAWING_ERROR', message:detail, line, span:null};
    if(location){
      result.statement={start:location.start,end:location.end};
      result.line=source.slice(0,location.start).split('\n').length;
    }
    if(error.definition)result.definition=shift(error.definition);
    const tokenSpan = (token,statement) => {
      if (!statement) return null;
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = [...statement.text.matchAll(new RegExp(escaped, 'g'))];
      if (matches.length !== 1) return null;
      const start = statement.start + matches[0].index;
      return {start, end:start + token.length};
    };
    const reference = /^Unknown point ([A-Za-z][A-Za-z0-9_]*) \(define it first\)$/.exec(detail);
    if (reference) {
      const name = reference[1];
      result.code = 'MISSING_REFERENCE';
      result.expected = 'point';
      // References are identifiers, never occurrences in a longer identifier.
      if (statement) {
        const matches = [...statement.text.matchAll(/[A-Za-z][A-Za-z0-9_]*/g)].filter(m => m[0] === name);
        if (matches.length === 1) result.span = {start:statement.start + matches[0].index, end:statement.start + matches[0].index + name.length};
      }
      const declarations = new Map();
      let offset = 0;
      for (const rawLine of lines) {
        let local = 0;
        for (const raw of rawLine.split('#')[0].split(';')) {
          const trimmed = raw.trim();
          try {
            const node = parseStatement(trimmed);
            if (node.id) declarations.set(node.id, {node, start:offset + local + raw.length - raw.trimStart().length});
          } catch { /* Invalid declarations are not evidence of a reference. */ }
          local += raw.length + 1;
        }
        offset += rawLine.length + (source.slice(offset + rawLine.length, offset + rawLine.length + 2) === '\r\n' ? 2 : 1);
      }
      const declaration = declarations.get(name);
      const shapeOps = new Set(['segment','line','vector','circle','polygon','triangle','path','vectors','bisector','bezier','regular','square','right']);
      if (declaration && shapeOps.has(declaration.node.op)) {
        result.code = 'WRONG_REFERENCE_TYPE'; result.actual = 'shape';
      } else if (declaration && statement) {
        const refs = node => node.args.flatMap(arg => typeof arg === 'string' ? [arg] : refs(arg));
        const owner = [...declarations.entries()].find(([, value]) => value.start === statement.start)?.[0];
        const reaches = (id, target, seen = new Set()) => {
          if (id === target) return true;
          if (seen.has(id) || !declarations.has(id)) return false;
          seen.add(id);
          return refs(declarations.get(id).node).some(next => reaches(next, target, seen));
        };
        if (owner && reaches(name, owner)) result.code = 'CIRCULAR_REFERENCE';
        else if (declaration.start > statement.start) result.code = 'FORWARD_REFERENCE';
      }
    } else {
      const modifier = /^Unknown modifier (\.[a-z]+)$/.exec(detail);
      if (modifier) {
        result.code = 'INVALID_MODIFIER'; result.span = tokenSpan(modifier[1],part(result.definition)||statement);
        if (result.span) {
          const distance = (a,b) => {
            const row = Array.from({length:b.length+1}, (_,i)=>i);
            for (let i=1;i<=a.length;i++) { let prev=row[0]; row[0]=i; for(let j=1;j<=b.length;j++){const old=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]!==b[j-1]));prev=old;} }
            return row[b.length];
          };
          const candidates = ['primary','secondary','tertiary','quaternary','ink','muted','grid','warning','above','below','left','right','hide','dash','fill']
            .filter(m => distance(modifier[1].slice(1),m) === 1);
          const valid = candidates.filter(m => {
            try {
              const corrected=source.slice(0,result.span.start)+'.'+m+source.slice(result.span.end);
              require('./generation.cjs').generateDiagram(corrected,{format:'static-svg'});
              return true;
            } catch { return false; }
          });
          if (valid.length === 1) result.suggestion = {span:result.span, replacement:'.'+valid[0]};
        }
      } else if (/^(?:Too many statements|Too many points after expansion|Use at most eight nested point expressions|Expansion limit of 128 statements exceeded|Expanded source exceeds 8192 characters|Definition source exceeds 8192 characters|Drawing source must be at most 8192 characters)$/.test(detail)) {
        result.code = 'EXPANSION_LIMIT';
        const item=statement;
        if (item) result.span={start:item.start,end:item.start+item.text.length};
      }
    }
    if(statement&&/^Model statement /.test(detail)){
      const call=/^\w+\s*=\s*((?:calc|list|root)\(.*\))$/.exec(statement.text)
      if(call){
        result.span=tokenSpan(call[1],statement)
        result.code=/Ambiguous bracket/.test(detail)?'ROOT_AMBIGUOUS':/bracket|residual/.test(detail)?'ROOT_BRACKET':/index/.test(detail)?'LIST_INDEX':'MODEL_VALUE'
      }
    }
    if(statement&&/^Model statement .*domain must be an increasing pair/.test(detail)){
      result.code='INVALID_DOMAIN';
      result.span=result.statement;
      result.hint='Place the finite lower bound first and use a strictly larger upper bound.';
    }
    require('./model-calls.cjs').diagnose(source,result,corrected=>require('./generation.cjs').generateDiagram(corrected,{format:'static-svg'}))
    return result;
  }
}
module.exports.diagnoseDrawing = diagnoseDrawing;
