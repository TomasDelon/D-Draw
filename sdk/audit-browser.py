"""Run reviewed SVG in a disposable, offline browser context. Not a security sandbox."""
import json, os, sys, shutil, math, traceback, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_fixture import application_page
from xml.etree import ElementTree as ET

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
            def sample(action):
                s=page.evaluate("document.querySelector('object').contentDocument.documentElement.mathDiagram.snapshot()")
                def finite(v):
                    if isinstance(v,float): assert math.isfinite(v)
                    elif isinstance(v,dict):
                        for x in v.values():finite(x)
                    elif isinstance(v,list):
                        for x in v:finite(x)
                finite(s);report['samples'].append({'action':action,'state':s});return s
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
