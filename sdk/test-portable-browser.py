"""Offline browser integration tests using real SVG browsing contexts.

The host page is injected because local Chromium navigation is restricted in
this environment. Every embedded object still has MIME image/svg+xml and its
own document, scripting context and SVG root. No external server is required.
"""
from pathlib import Path
import json, os, shutil, sys, math
from lxml import etree
from playwright.sync_api import sync_playwright
from browser_fixture import application_page
root=Path(__file__).parent; out=root/'output'/'portable'; compiler=json.loads((out/'compiler-report.json').read_text())
phase=sys.argv[1] if len(sys.argv)>1 else 'matrix';theme=sys.argv[2] if len(sys.argv)>2 else 'light'
report={'phase':phase,'theme':theme,'diagrams':0,'presets':0,'checks':[],'errors':[],'network':[]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    report['browser']=browser.version
    def new_page(width=960,height=660):
        page=application_page(browser.new_page(viewport={'width':width,'height':height},offline=True,reduced_motion='reduce'))
        page.set_default_timeout(6500);page.on('pageerror',lambda e:report['errors'].append(str(e)))
        page.on('request',lambda r:report['network'].append(r.url) if r.url.startswith(('http:','https:')) else None)
        return page
    def load(page,file):
        page.set_content('<!doctype html><body style="margin:0"><object id="demo" type="image/svg+xml" style="display:block;width:100vw;height:100vh"></object></body>')
        page.evaluate("s=>{document.querySelector('object').data=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))}",(out/file).read_text())
        page.wait_for_function("document.querySelector('object').contentDocument?.documentElement?.hasAttribute('data-md-portable')||document.querySelector('object').contentDocument?.documentElement?.hasAttribute('data-md-error')")
        assert page.evaluate("document.querySelector('object').contentDocument.contentType")=="image/svg+xml"
        r=page.evaluate("document.querySelector('object').contentDocument.documentElement.getAttribute('data-md-error')")
        assert not r,(file,r)
    def run(page,script,args=None):
        return page.evaluate("([script,args])=>{const r=document.querySelector('object').contentDocument.documentElement;return (new Function('r','api','args',script))(r,r.mathDiagram,args)}",[script,args])
    def static_xml(page):
        xml=run(page,'return api.exportSVG()');node=etree.fromstring(xml.encode());assert not node.xpath('//*[local-name()="script"]');assert not node.xpath('//*[@data-md-exiting or @data-md-focus or @data-term]');assert 'NaN' not in xml and 'Infinity' not in xml;return xml
    if phase=='matrix':
        for item in compiler['diagrams']:
            page=new_page(390 if theme=='dark' else 960,740 if theme=='dark' else 660);load(page,item['files'][theme]['filename'])
            state=run(page,'return api.snapshot()');assert state['id']==item['id'] and state['theme']==theme;assert state['viewport']['zoom']==1
            assert run(page,"return r.querySelector('#md-poster').getAttribute('display')==='none'")
            assert run(page,"return !/NaN|Infinity|undefined/.test(r.querySelector('#md-readout').textContent)")
            static_xml(page)
            for preset in item['presets']:
                state=run(page,'return api.applyPreset(args)',preset);assert state['viewport']['zoom']==1
                assert run(page,"return !/NaN|Infinity|undefined/.test(r.querySelector('#md-readout').textContent)")
                assert not run(page,"return r.getAttribute('data-md-status')")
                report['presets']+=1
            run(page,'return api.reset()');assert run(page,'return api.snapshot()')['viewport']['zoom']==1
            run(page,'return api.zoomIn()');assert run(page,'return api.snapshot()')['viewport']['zoom']>1
            run(page,'return api.fit()');assert run(page,'return api.snapshot()')['viewport']['zoom']==1
            if item['id'] in ['triangle','vector','sphere','cubic-tangent','intersections']:
                page.screenshot(path=str(out/(item['id']+'-'+theme+'-host.png')))
            page.close();report['diagrams']+=1;print('PASS',theme,item['id'],flush=True)
        report['checks'].append('Actual SVG object documents, preset changes, zoom/fit/reset, static export in '+theme)
    elif phase=='integration':
        # Real pointer input within the embedded SVG document, without synthetic
        # runtime interactions or a gallery-level gesture handler.
        p=new_page();load(p,'cubic-tangent-light.svg')
        run(p,"r._curve=r.querySelector('[data-md-static] polyline');r._points=r._curve.getAttribute('points');return true")
        x,y=run(p,"const n=r.querySelector('#canvas .halo');const q=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());return [q.x,q.y]")
        p.mouse.move(x,y);p.mouse.down();positions=[]
        for i in range(1,21):
            p.mouse.move(x-i*3,y);p.wait_for_timeout(20);positions.append(run(p,'return api.snapshot().parameters.P'))
        p.mouse.up();assert len(set(positions))>=18,positions
        assert run(p,"return r._curve===r.querySelector('[data-md-static] polyline')&&r._curve.getAttribute('points')===r._points")
        s=run(p,"const v=n=>[+n.getAttribute('x2')-+n.getAttribute('x1'),+n.getAttribute('y2')-+n.getAttribute('y1')];const a=v(r.querySelector('line[data-link=construction-0]')),b=v(r.querySelector('line[data-link=construction-1]'));return Math.abs(a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b))")
        assert s<1e-8,s;run(p,'return api.undo()');assert run(p,'return api.snapshot().parameters.P')==1.9
        p.close();report['checks'].append('Real object-document drag, 20 pointer samples, static-node identity, tangent-normal orthogonality and undo')
        report['dragDistinctPositions']=len(set(positions));report['normalizedDotProduct']=s
        p=new_page();load(p,'sphere-pole.svg');assert run(p,"return !!r.querySelector('#md-slider')");assert run(p,'return api.snapshot().theme')=='dark';run(p,'return api.applyPreset("Equator")');assert run(p,'return api.snapshot().parameters.height')==0;static_xml(p);p.close()
        report['checks'].append('Native 3D dark preset and camera-pole fallback')
        # A plain image loads the approved static poster without script execution.
        p=new_page();p.set_content('<img id="image" style="width:100%;height:auto">');p.evaluate("s=>image.src=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))",(out/'triangle-light.svg').read_text());p.locator('#image').evaluate('(img)=>img.decode()');assert p.locator('#image').evaluate('(img)=>img.naturalWidth===520&&img.naturalHeight>300');p.close();report['checks'].append('Plain img fallback loads as a non-interactive SVG image')
        # Two standard sandboxed iframes, separate state, no same-origin access.
        p=new_page();p.set_content('<div id="a" style="width:46%;display:inline-block"></div><div id="b" style="width:46%;display:inline-block"></div>')
        host=(root/'host.mjs').read_text().replace('export function mountDiagram','function mountDiagram')+'\nwindow.mountDiagram=mountDiagram;'
        p.add_script_tag(content=host)
        p.evaluate("([a,b])=>{window.A=mountDiagram(document.getElementById('a'),a);window.B=mountDiagram(document.getElementById('b'),b)}",[(out/'turn-light.svg').read_text(),(out/'turn-dark.svg').read_text()])
        init=p.evaluate('Promise.all([A.ready,B.ready])');assert init[0]['theme']=='light' and init[1]['theme']=='dark'
        p.evaluate('A.applyPreset("Right angle")');a,b=p.evaluate('Promise.all([A.snapshot(),B.snapshot()])');assert abs(a['parameters']['a']-math.pi/2)<1e-10;assert b==init[1]
        p.evaluate('A.zoomIn()');assert p.evaluate('A.snapshot()')['viewport']['zoom']>1
        before,history=p.evaluate('Promise.all([A.snapshot(),A.historyState()])')
        assert p.evaluate("A.setTheme('dark')")=={**before,'theme':'dark'}
        assert p.evaluate('A.historyState()')==history and p.evaluate('B.snapshot()')==init[1]
        assert p.evaluate("A.setTheme('auto').then(()=>false,()=>true)")
        assert p.evaluate("A.snapshot().then(s=>s.theme)")=='dark'
        assert p.evaluate("A.undo()")=={**a,'theme':'dark'}
        assert p.evaluate("A.redo()")=={**before,'theme':'dark'}
        assert p.evaluate("A.setTheme('light')")==before
        report['checks'].append('Theme via sandbox bridge preserves parameters, viewport and undo/redo')
        assert p.evaluate("A.element.getAttribute('sandbox')==='allow-scripts'&&A.element.contentDocument===null")
        svg=p.evaluate('A.exportSVG()');assert '<script' not in svg;etree.fromstring(svg.encode());p.evaluate('A.destroy()');assert p.locator('#a iframe').count()==0;assert p.evaluate('B.snapshot()')==init[1]
        p.evaluate('B.destroy()');assert p.locator('iframe').count()==0;p.close();report['checks'].append('Framework-free sandbox mounting, message handshake, independent state, zoom, static export, destroy')
        for file in ['turn-uncompressed.svg','escape.svg']:
            p=new_page();load(p,file);assert not run(p,'return r.ownerDocument.defaultView.injected===true');static_xml(p);p.close()
        report['checks'].append('Uncompressed SVG script mode and hostile-looking text remains escaped data')
    else: raise ValueError(phase)
    browser.close()
assert not report['errors'] and not report['network'],report
(out/('browser-'+phase+('-'+theme if phase=='matrix' else '')+'.json')).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
