"""Test a host that forbids nested documents, network and code evaluation.
The host is a local Chromium fixture, not a test of ChatGPT's preview itself.
"""
from pathlib import Path
import json,sys,math,os,shutil
from playwright.sync_api import sync_playwright
from lxml import etree
root=Path(__file__).parent
out=root/'output'/'inline';out.mkdir(parents=True,exist_ok=True)
html=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else (out/'integration.html').read_text()
policy="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'none'; object-src 'none'; connect-src 'none'; img-src 'none'; base-uri 'none'; form-action 'none'\">"
report={'checks':[], 'errors':[], 'network':[]}
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox']);report['browser']=b.version
 def page_for(content,js=True,width=1050,height=900):
  p=b.new_page(viewport={'width':width,'height':height},offline=True,java_script_enabled=js,reduced_motion='reduce')
  p.on('pageerror',lambda e:report['errors'].append(str(e)))
  p.on('request',lambda r:report['network'].append(r.url) if r.url.startswith(('http:','https:','blob:','data:')) else None)
  p.set_content(content.replace('<head>','<head>'+policy,1));return p
 p=page_for(html)
 p.wait_for_function("window.diagrams?.length===2")
 assert p.evaluate("diagrams.every(d=>d.mode==='interactive')"),p.evaluate('diagrams.map(d=>d.error)')
 assert p.locator('iframe,object,embed').count()==0
 assert p.evaluate("diagrams.every(d=>d.element.getRootNode() instanceof ShadowRoot)")
 baseline=p.evaluate('diagrams.map(d=>d.api.snapshot())')
 report['checks'].append('Both SVGs initialize under frame-src/object-src/connect-src/img-src none, without unsafe-eval')
 # Real pointer drag in the shadow tree.
 p.evaluate("diagrams[0].element._curve=diagrams[0].element.querySelector('[data-md-static] polyline')")
 x,y=p.evaluate("""()=>{const n=diagrams[0].element.querySelector('#canvas .halo');const q=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());return [q.x,q.y]}""")
 p.mouse.move(x,y);p.mouse.down();samples=[]
 for i in range(1,21):
  p.mouse.move(x-i*3,y);p.wait_for_timeout(18);samples.append(p.evaluate('diagrams[0].api.snapshot().parameters.P'))
 p.mouse.up();assert len(set(samples))>=18,samples
 assert p.evaluate("diagrams[0].element._curve===diagrams[0].element.querySelector('[data-md-static] polyline')")
 assert p.evaluate('diagrams[1].api.snapshot()')==baseline[1]
 s=p.evaluate("""()=>{const r=diagrams[0].element,v=n=>[+n.getAttribute('x2')-+n.getAttribute('x1'),+n.getAttribute('y2')-+n.getAttribute('y1')];const a=v(r.querySelector('line[data-link=construction-0]')),b=v(r.querySelector('line[data-link=construction-1]'));return Math.abs(a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b))}""");assert s<1e-8
 p.evaluate('diagrams[0].api.undo()');assert p.evaluate('diagrams[0].api.snapshot()')==baseline[0]
 report['dragDistinctPositions']=len(set(samples));report['checks'].append('Tangent real drag, 20 pointer samples, retained curve, normal perpendicular, undo, isolated state')
 # The native MathJax player also receives real pointer input inside Shadow DOM.
 p.locator('#diagram-1').scroll_into_view_if_needed();n=p.locator('#diagram-1 #md-handle-vectorX');box=n.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-45,y+25,steps=12);p.mouse.up();p.wait_for_timeout(80)
 changed=p.evaluate('diagrams[1].api.snapshot()');assert changed['parameters']['vectorX']<baseline[1]['parameters']['vectorX'];assert changed['parameters']['vectorY']<baseline[1]['parameters']['vectorY'];assert p.evaluate('diagrams[0].api.snapshot()')==baseline[0]
 # Keyboard scoped to the vector, no global handler.
 n.focus();p.keyboard.press('ArrowRight');assert p.evaluate('diagrams[1].api.snapshot().parameters.vectorX')>changed['parameters']['vectorX']
 p.evaluate('diagrams[1].api.reset()');assert p.evaluate('diagrams[1].api.snapshot()')==baseline[1]
 report['checks'].append('Native projection drag and keyboard, independent state, reset')
 for xml in p.evaluate('diagrams.map(d=>d.api.exportSVG())'):
  node=etree.fromstring(xml.encode());assert not node.xpath('//*[local-name()="script"]');assert 'NaN' not in xml and 'Infinity' not in xml
 p.set_viewport_size({'width':390,'height':760});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.screenshot(path=str(out/'mobile.png'),full_page=True)
 report['checks'].append('Script-free current-state exports and mobile width')
 p.evaluate('diagrams[0].destroy()');assert p.locator('#diagram-0').get_attribute('data-md-inline-mode')=='static';assert p.evaluate('diagrams[1].api.snapshot()')==baseline[1];assert p.locator('#diagram-0 svg').count()>0
 report['checks'].append('Destroy restores poster without affecting another instance');p.close()
 # No script execution: the HTML contains both actual static drawings.
 p=page_for(html,js=False);assert p.locator('.diagram>svg').count()==2;assert p.locator('.diagram>svg').first.is_visible();assert p.locator('.diagram>svg').last.is_visible();p.screenshot(path=str(out/'static-fallback.png'),full_page=True);p.close()
 report['checks'].append('Both literal SVG posters remain visible with JavaScript disabled')
 # Intentional runtime error leaves a real static poster, not a blank frame.
 bad=html.replace('return mountPortable(root,demo,config);','throw Error("test initialization failure");',1)
 p=page_for(bad);assert p.locator('#diagram-0').get_attribute('data-md-inline-mode')=='static';assert p.locator('#diagram-0 svg').first.is_visible();assert p.locator('#diagram-1').get_attribute('data-md-inline-mode')=='interactive';p.close()
 report['checks'].append('Initialization failure restores static artwork; other diagram still initializes')
 b.close()
assert not report['errors'] and not report['network'],report
(out/'browser-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
