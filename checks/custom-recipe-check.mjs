// Author-facing preflight for trusted local recipes. No browser or generated SDK
// bundles required. This is a sampled preflight, not a proof over all parameters.
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {compileRecipe} from '../interactive/custom.mjs';
import {checkLabels} from '../index.mjs';

export function lintTexInterpolations(source){
  const tree=ts.createSourceFile('recipe.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  const warnings=[];
  function scanCooked(n){
    // String.raw affects only the literal pieces, not the interpolated values.
    // Avoid descending into a nested raw template, whose literal text IS raw.
    if(ts.isTaggedTemplateExpression(n)&&n.tag.getText(tree)==='String.raw'){
      visit(n);return;
    }
    const cooked=ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||
      n.kind===ts.SyntaxKind.TemplateHead||n.kind===ts.SyntaxKind.TemplateMiddle||n.kind===ts.SyntaxKind.TemplateTail;
    if(cooked){
      const token=n.getText(tree);
      // A single slash introducing an alphabetic TeX command is suspicious.
      // This also catches valid JS escapes such as \t in an intended \theta.
      for(let i=0;i<token.length;i++){
        if(token[i]!=='\\')continue;
        if(token[i+1]==='\\'){i++;continue}
        if(/[A-Za-z]/.test(token[i+1]??'')){
          const {line,character}=tree.getLineAndCharacterOfPosition(n.getStart(tree)+i);
          warnings.push({line:line+1,column:character+1,code:'RAW_INTERPOLATION_ESCAPE',
            message:'Cooked string inside String.raw interpolation: double the backslash or use a nested String.raw literal.'});
        }
      }
    }
    ts.forEachChild(n,scanCooked);
  }
  function visit(n){
    if(ts.isTaggedTemplateExpression(n)&&n.tag.getText(tree)==='String.raw'){
      if(ts.isTemplateExpression(n.template))for(const span of n.template.templateSpans)scanCooked(span.expression);
      return;
    }
    ts.forEachChild(n,visit);
  }
  visit(tree);return warnings;
}
function sampledValues(p){
  if(p.enum)return p.enum.slice(0,32);
  if(p.type==='integer'){
    const count=1+(p.maximum-p.minimum)/p.step;
    if(count<=32)return Array.from({length:count},(_,i)=>p.minimum+i*p.step);
    return [p.minimum,p.default,p.maximum];
  }
  return [p.minimum,p.default,p.maximum,p.minimum+.371*(p.maximum-p.minimum)];
}
export function sampleParameters(parameters){
  const defaults=Object.fromEntries(Object.entries(parameters).map(([k,p])=>[k,p.default]));
  const rows=[defaults];
  for(const [k,p] of Object.entries(parameters)){
    for(const v of sampledValues(p))rows.push({...defaults,[k]:v});
  }
  // Also exercise a few coupled boundary combinations, without an exponential grid.
  for(const side of ['minimum','maximum']){
    rows.push(Object.fromEntries(Object.entries(parameters).map(([k,p])=>[k,
      p.enum?(side==='minimum'?p.enum[0]:p.enum.at(-1)):p[side]])));
  }
  return [...new Map(rows.map(p=>[JSON.stringify(p),p])).values()];
}
export async function inspectRecipe(file,{maxBytes=120000}={}){
  const source=readFileSync(file,'utf8'),lint=lintTexInterpolations(source);
  const started=performance.now(),recipe=await compileRecipe(file),info=recipe.describe();
  const report={id:info.id,labelMode:info.labelMode,sourceBytes:Buffer.byteLength(source),
    sourceLines:source.trimEnd().split('\n').length,compileMs:performance.now()-started,
    sampleCount:0,themeRenders:0,maximumBytes:0,lint,labelIssues:[],sampleErrors:[]};
  if(info.labelFallback)report.labelFallback=info.labelFallback;
  const rows=sampleParameters(info.parameters);report.sampleCount=rows.length;
  for(const params of rows)for(const theme of ['light','dark']){
    try{
      const scene=recipe.scene(params,{theme});
      const issues=checkLabels(scene).issues;
      if(issues.length)report.labelIssues.push({params,theme,issues});
      const svg=recipe.svg(params,{theme});
      const poster=svg.slice(0,svg.indexOf('<script'));
      if(/NaN|Infinity|merror/.test(poster))throw Error('Nonfinite coordinate or invalid math in poster');
      report.maximumBytes=Math.max(report.maximumBytes,Buffer.byteLength(svg));report.themeRenders++;
    }catch(error){report.sampleErrors.push({params,theme,message:String(error.message||error)})}
  }
  report.sizeTargetMet=report.maximumBytes<=maxBytes;
  report.passed=report.sampleErrors.length===0&&report.labelIssues.length===0&&lint.length===0&&report.sizeTargetMet;
  return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [filename,limit]=process.argv.slice(2);
  if(!filename||limit&&!/^--max-bytes=\d+$/.test(limit)){
    console.error('Usage: node checks/custom-recipe-check.mjs examples/recipe.mjs [--max-bytes=120000]');
    process.exitCode=2;
  }else{
    try{
      const result=await inspectRecipe(pathToFileURL(resolve(filename)),limit?{maxBytes:Number(limit.split('=')[1])}:{});
      console.log(JSON.stringify(result,null,2));if(!result.passed)process.exitCode=1;
    }catch(error){console.error(error.stack||error.message);process.exitCode=1}
  }
}
