"""Run reviewed SVG in a disposable, offline browser context. Not a security sandbox."""
import json, os, sys, shutil, math, traceback, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_fixture import application_page
from xml.etree import ElementTree as ET

# Fixed evaluator; all caller input is data, never JavaScript source.
VISUAL_SAMPLE = r"""o => {
 const root=document.querySelector('object').contentDocument.documentElement;
 const started=performance.now(), labels=[], offCanvas=[], overlaps=[];
 const result={status:'not-applicable',labels,offCanvas,overlaps};
 const stop=reason=>({...result,status:'not-run',reason});
 if(root.querySelectorAll('*').length>20000)return stop('DOM element budget exceeded');
 const candidates=[...root.querySelectorAll(o.selectors.join(','))];
 if(candidates.length>o.maxElements)return stop('Candidate element budget exceeded');
 const excluded=n=>o.excludeSelectors.some(s=>n.closest(s));
 const visible=n=>{
  if(n.closest('defs,symbol,clipPath,mask,marker,pattern'))return false;
  for(let p=n;p&&p.nodeType===1;p=p.parentElement){
   const s=getComputedStyle(p);
   if(s.display==='none'||Number(s.opacity)===0||s.contentVisibility==='hidden')return false;
  }
  const s=getComputedStyle(n);
  return s.visibility==='visible' &&
   ((s.fill!=='none'&&Number(s.fillOpacity)>0)||(s.stroke!=='none'&&Number(s.strokeOpacity)>0&&Number.parseFloat(s.strokeWidth)>0));
 };
 const box=b=>({x:b.left,y:b.top,width:b.width,height:b.height});
 const viewport=box(root.getBoundingClientRect());result.viewport=viewport;
 if(!(viewport.width>0&&viewport.height>0))return stop('SVG viewport unavailable');
 const nodes=[];
 for(const n of candidates){
  if(performance.now()-started>1500)return stop('Visual sample time budget exceeded');
  if(excluded(n))continue;
  // Treat a text tree as one label, and a MathJax/path group as one label.
  // Union only rendered leaves so hidden children do not enlarge group bounds.
  const leaves=n.matches('text,path,use')?[n]:[...n.querySelectorAll('text,path,use')];
  const boxes=leaves.filter(p=>!excluded(p)&&visible(p)).map(p=>p.getBoundingClientRect())
   .filter(b=>b.width>0&&b.height>0&&[b.left,b.top,b.right,b.bottom].every(Number.isFinite));
  if(!boxes.length)continue;
  const x=Math.min(...boxes.map(b=>b.left)),y=Math.min(...boxes.map(b=>b.top));
  const b={x,y,width:Math.max(...boxes.map(b=>b.right))-x,height:Math.max(...boxes.map(b=>b.bottom))-y};
  const selector=n.id?'[id="'+CSS.escape(n.id)+'"]':n.hasAttribute('data-label-id')?
   '[data-label-id="'+CSS.escape(n.getAttribute('data-label-id'))+'"]':null;
  const label={index:labels.length,id:n.getAttribute('data-label-id')||n.id||null,selector,
   matchedSelectors:o.selectors.filter(s=>n.matches(s)),box:b};
  nodes.push(n);labels.push(label);
  const t=o.viewportTolerance, v=viewport;
  const overflow={left:Math.max(0,v.x-b.x),top:Math.max(0,v.y-b.y),
   right:Math.max(0,b.x+b.width-v.x-v.width),bottom:Math.max(0,b.y+b.height-v.y-v.height)};
  if(Object.values(overflow).some(d=>d>t))offCanvas.push({label:label.index,overflow});
 }
 for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++){
  if(performance.now()-started>1500)return stop('Visual sample time budget exceeded');
  if(nodes[i].contains(nodes[j])||nodes[j].contains(nodes[i]))continue;
  const a=labels[i].box,b=labels[j].box;
  const area=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*
   Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
  const ratio=area/Math.min(a.width*a.height,b.width*b.height);
  if(area>0&&area>=o.minOverlapArea&&ratio>=o.minOverlapRatio){
   if(overlaps.length>=512)return stop('Overlap evidence budget exceeded');
   const allowed=o.allowOverlaps.some(([s,t])=>(nodes[i].matches(s)&&nodes[j].matches(t))||(nodes[i].matches(t)&&nodes[j].matches(s)));
   overlaps.push({labels:[i,j],area,ratio,allowed});
  }
 }
 result.status=labels.length?(offCanvas.length||overlaps.some(p=>!p.allowed)?'warnings':'passed'):'not-applicable';
 return result;
}"""

def run(fixture):
    report={'samples':[], 'errors':[], 'externalRequests':[], 'gesturesChanged':[], 'exportedStatic':False,'fallbackVisible':False}
    svg=fixture['svg']
    with sync_playwright() as pw:
        name=fixture['browser']; btype=getattr(pw,name)
        opts={'headless':True}
        if name=='chromium':
            exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium');opts.update({'args':['--no-sandbox']})
            if exe:opts['executable_path']=exe
        browser=btype.launch(**opts);report['browser']=name;report['browserVersion']=browser.version
        try:
            context=browser.new_context(offline=True, viewport={'width':960,'height':660}, reduced_motion='reduce', accept_downloads=False, permissions=[])
            page=application_page(context.new_page());page.set_default_timeout(6000)
            page.on('pageerror',lambda e: report['errors'].append(str(e)))
            # Use a normal SVG document in an object. The context is offline
            # and network requests are blocked and recorded. This is a test of
            # reviewed code, not containment of untrusted JavaScript.
            page.on('request',lambda r:report['externalRequests'].append(r.url) if r.url.startswith(('http:','https:','file:','ftp:')) else None)
            page.route('**/*',lambda route:route.abort() if route.request.url.startswith(('http:','https:','file:','ftp:')) else route.continue_())
            page.set_content('<!doctype html><body style="margin:0"><object type="image/svg+xml" style="width:100vw;height:100vh;display:block"></object>')
            page.evaluate("s=>{document.querySelector('object').data=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))}",svg)
            deadline=time.monotonic()+6
            while not page.evaluate("Boolean(document.querySelector('object').contentDocument?.documentElement?.mathDiagram?.snapshot)"):
                if time.monotonic()>deadline: raise RuntimeError("SVG initialization timed out: "+str(report['errors']))
                page.wait_for_timeout(50)
            assert page.evaluate("document.querySelector('object').contentDocument.contentType")=="image/svg+xml"
            visual=fixture.get('visual')
            if visual:
                # Syntax validation in the browser as well as the public API's
                # bounded CSS subset, before selectors touch authored content.
                page.evaluate("o=>{for(const s of [...o.selectors,...o.excludeSelectors,...o.allowOverlaps.flat()])document.createDocumentFragment().querySelector(s)}",visual)
                report['visual']={'status':'not-run','samples':[],'warnings':[],'skippedStates':0,
                                  'coordinateSpace':'SVG document screen CSS pixels','options':visual}
            def sample(action):
                s=page.evaluate("document.querySelector('object').contentDocument.documentElement.mathDiagram.snapshot()")
                def finite(v):
                    if isinstance(v,float): assert math.isfinite(v)
                    elif isinstance(v,dict):
                        for x in v.values():finite(x)
                    elif isinstance(v,list):
                        for x in v:finite(x)
                finite(s);report['samples'].append({'action':action,'state':s})
                if visual:
                    v=report['visual']
                    if len(v['samples'])>=visual['maxStates']:
                        v['skippedStates']+=1
                    else:
                        evidence=page.evaluate(VISUAL_SAMPLE,visual)
                        index=len(report['samples'])-1
                        v['samples'].append({'sampleIndex':index,'action':action,'state':s,**evidence})
                        for finding in evidence['offCanvas']:
                            v['warnings'].append({'kind':'off-canvas','sampleIndex':index,**finding})
                        for finding in evidence['overlaps']:
                            if not finding['allowed']:
                                v['warnings'].append({'kind':'likely-label-overlap','sampleIndex':index,**finding})
                return s
            initial=sample('initial')
            for preset in fixture['presets']:
                page.evaluate("name=>document.querySelector('object').contentDocument.documentElement.mathDiagram.applyPreset(name)",preset);sample('preset:'+preset)
            if fixture['presets']:
                page.evaluate("document.querySelector('object').contentDocument.documentElement.mathDiagram.reset()");sample('reset')
            for i,g in enumerate(fixture['gestures']):
                before=sample('before-drag:'+str(i));
                point=page.evaluate("sel=>{const frame=document.querySelector('object'),n=frame.contentDocument.querySelector(sel);if(!n)throw Error('Missing audit target '+sel);const b=n.getBoundingClientRect(),a=frame.getBoundingClientRect();return [a.left+b.x+b.width/2,a.top+b.y+b.height/2]}",g['selector'])
                page.mouse.move(*point);page.mouse.down();steps=g.get('steps',12)
                for j in range(1,steps+1):
                    page.mouse.move(point[0]+g['dx']*j/steps,point[1]+g['dy']*j/steps);page.wait_for_timeout(18);sample('drag:%d:%d'%(i,j))
                page.mouse.up();page.wait_for_timeout(80);after=sample('release:'+str(i));report['gesturesChanged'].append(after!=before)
            if visual:
                v=report['visual'];statuses=[s['status'] for s in v['samples']]
                v['status']=('not-run' if v['skippedStates'] or 'not-run' in statuses else
                             'warnings' if v['warnings'] else
                             'passed' if 'passed' in statuses else 'not-applicable')
            xml=page.evaluate("document.querySelector('object').contentDocument.documentElement.mathDiagram.exportSVG()")
            doc=ET.fromstring(xml);report['exportedStatic']=doc.tag=='{http://www.w3.org/2000/svg}svg' and not any(n.tag.endswith('}script') for n in doc.iter()) and 'NaN' not in xml and 'Infinity' not in xml
            context.close()
            # Validate literal initial artwork without executing the script. It
            # must be more than an empty SVG shell. Pixel review is separate.
            ctx=browser.new_context(offline=True,java_script_enabled=False,viewport={'width':960,'height':660});p=ctx.new_page()
            p.set_content('<!doctype html><body style="margin:0">'+svg+'</body>')
            root=p.locator('svg').first;report['fallbackVisible']=root.is_visible() and root.locator('path,line,polyline,polygon,rect,circle,ellipse,text').count()>1
            ctx.close()
        finally:browser.close()
    return report

if __name__=='__main__':
    out=Path(sys.argv[2])
    try:out.write_text(json.dumps(run(json.loads(Path(sys.argv[1]).read_text())),ensure_ascii=False))
    except Exception as e:
        out.write_text(json.dumps({'error':str(e)}));sys.exit(1)
