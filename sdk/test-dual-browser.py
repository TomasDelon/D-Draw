"""Exercise the generated SVG documents and the actual inline demo offline."""
from pathlib import Path
import json, math, os, shutil
from lxml import etree
from playwright.sync_api import sync_playwright
from browser_fixture import application_page
root=Path(__file__).parent
out=root/'output'/'dual'
report={'checks':[], 'svgDocuments':0, 'profileRenders':0, 'errors':[], 'network':[]}

def close(a,b,eps=1e-8):
    assert abs(a-b)<eps,(a,b)

def state(page):
    return page.evaluate("document.querySelector('object').contentDocument.documentElement.mathDiagram.snapshot()")

with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    report['browser']=browser.version
    def new_page(width=960,height=650,js=True,reduced='reduce'):
        p=application_page(browser.new_page(viewport={'width':width,'height':height},offline=True,java_script_enabled=js,reduced_motion=reduced))
        p.set_default_timeout(6000)
        p.on('pageerror',lambda e:report['errors'].append(str(e)))
        p.on('request',lambda r:report['network'].append(r.url) if r.url.startswith(('http:','https:')) else None)
        return p
    def load(filename,direct=False):
        p=new_page();p.set_content('<!doctype html><body style="margin:0"><object type="image/svg+xml" style="width:100vw;height:100vh;display:block"></object></body>')
        p.evaluate("s=>{document.querySelector('object').data=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))}",(out/filename).read_text())
        ready='data-md-direct-ready' if direct else 'data-md-portable'
        p.wait_for_function("attr=>document.querySelector('object').contentDocument?.documentElement?.hasAttribute(attr)",arg=ready)
        assert p.evaluate("document.querySelector('object').contentDocument.contentType")=="image/svg+xml"
        report['svgDocuments']+=1
        return p
    def run(p,code,arg=None):
        return p.evaluate("([code,arg])=>{const r=document.querySelector('object').contentDocument.documentElement;return (new Function('r','api','arg',code))(r,r.mathDiagram,arg)}",[code,arg])
    def drag(p,selector,dx,dy,steps=16):
        x,y=run(p,"const n=r.querySelector(arg),p=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());return [p.x,p.y]",selector)
        p.mouse.move(x,y);p.mouse.down();samples=[]
        for i in range(1,steps+1):
            p.mouse.move(x+dx*i/steps,y+dy*i/steps);p.wait_for_timeout(18);samples.append(state(p))
        p.mouse.up();p.wait_for_timeout(50)
        return samples
    initial=None
    for theme in ['light','dark']:
        for name in ['default','technical','monochrome','compact']:
            p=load(f'projection-{name}-{theme}.svg')
            s=state(p);assert s['theme']==theme
            if initial is None:initial=s['parameters']
            assert s['parameters']==initial
            # Verify actual rendered semantic colors, grid, arrowheads, and font.
            q=run(p,"const a=r.querySelector('line[data-link=vector]'),d=r.querySelector('[data-md-static]');return {stroke:a.getAttribute('stroke'),width:+a.getAttribute('stroke-width'),grid:[...d.querySelectorAll('line')].length,filled:r.querySelectorAll('polygon[data-link=vector]').length,head:r.querySelectorAll('polyline[data-link=vector]:not(.hot)').length,text:r.querySelector('#md-readout').textContent,font:r.querySelector('#md-readout').getAttribute('font-family')}")
            if name=='technical':assert q['grid']>2 and q['filled']==1 and q['stroke']==('#315b91' if theme=='light' else '#83b1ed'),q
            if name=='monochrome':assert q['grid']==0 and q['head']==1,q
            if name=='compact':assert q['grid']==0 and q['filled']==0 and q['head']==0 and q['font']=='ui-monospace, Courier New, Liberation Mono, monospace' and abs(q['width']-2.64)<1e-8,q;assert '.' not in q['text'],q
            run(p,"r._static=r.querySelector('[data-md-static]');r._staticFirst=r._static.firstElementChild")
            samples=drag(p,'#canvas .halo',-49,31)
            assert len({json.dumps(x['parameters']) for x in samples})>=12,(name,theme)
            # Equal scale and the mathematical projection are invariant under style.
            result=run(p,"const seg=k=>{const n=r.querySelector('line[data-link='+k+']');return [+n.getAttribute('x2')-+n.getAttribute('x1'),+n.getAttribute('y2')-+n.getAttribute('y1')]};const d=seg('direction'),r0=seg('residual');return {dot:Math.abs(d[0]*r0[0]+d[1]*r0[1])/(Math.hypot(...d)*Math.hypot(...r0)),retained:r._static===r.querySelector('[data-md-static]')&&r._staticFirst===r._static.firstElementChild,dim:r.querySelectorAll('#canvas .subdued').length}")
            close(result['dot'],0);assert result['retained']
            # Undo/redo, disabled zoom, and unchanged geometry on view changes.
            run(p,'return api.undo()');assert state(p)['parameters']==initial
            run(p,'return api.zoomIn()');assert (state(p)['viewport']['zoom']==1)==(name=='compact')
            run(p,'return api.fit()');assert state(p)['viewport']['zoom']==1
            xml=run(p,'return api.exportSVG()');node=etree.fromstring(xml.encode());assert not node.xpath('//*[local-name()="script"]');assert 'NaN' not in xml and 'Infinity' not in xml
            p.screenshot(path=str(out/f'projection-{name}-{theme}.png'));p.close();report['profileRenders']+=1
    report['checks'].append('Eight profile/theme combinations: actual SVG documents, fixed mathematical state, semantic palette, grid, arrows, precision, font, continuous drag, perpendicularity, retained static nodes, undo, zoom policy, static export')
    for theme in ['light','dark']:
        p=load(f'inversion-{theme}.svg',True)
        old=state(p);close(old['product'],4)
        samples=drag(p,'#inv-P',-55,45,20)
        assert len({json.dumps(x['p']) for x in samples})>=17
        for s in samples:
            close(s['product'],4);close(s['p'][0]*s['q'][1]-s['p'][1]*s['q'][0],0)
        s=state(p);assert s['p']!=old['p']
        run(p,'api.undo()');assert state(p)['p']==old['p']
        samples=drag(p,'#inv-Q',-25,-20,16)
        assert state(p)['p']!=old['p']
        for s in samples:close(s['product'],4)
        run(p,'api.reset()');assert state(p)['p']==old['p']
        xml=run(p,'return api.exportSVG()');assert not etree.fromstring(xml.encode()).xpath('//*[local-name()="script"]')
        p.screenshot(path=str(out/f'inversion-{theme}.png'));p.close()
    report['checks'].append('Direct inversion in real SVG documents, both points draggable, circle inversion invariant, undo/reset, script-free current-state export')
    for name in ['technical','compact']:
        p=new_page();p.set_content((out/f'curve-{name}.html').read_text());p.wait_for_function("window.diagrams?.[0]?.mode==='interactive'")
        count=p.evaluate("diagrams[0].element.querySelectorAll('[data-md-static] line').length");assert (count==0 if name=='compact' else count>2),count
        if name=='compact':assert '.' not in p.evaluate("diagrams[0].element.querySelector('#md-readout').textContent")
        p.close()
    report['checks'].append('Curve profiles: grid and axes disabled, zero-decimal numeric output, compiled inline integration')
    policy="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src 'none'; object-src 'none'; connect-src 'none'; img-src 'none'\">"
    html=(out/'comparison.html').read_text().replace('<head>','<head>'+policy,1)
    p=new_page(width=970,height=840);p.set_content(html)
    p.wait_for_function("window.diagrams?.length===3 && diagrams.every(d=>d.mode==='interactive') && document.querySelector('#md-inversion').hasAttribute('data-md-direct-ready')")
    states=p.evaluate('diagrams.map(d=>d.api.snapshot())');assert all(s['parameters']==states[0]['parameters'] for s in states)
    p.evaluate('diagrams[0].api.zoomIn()');assert p.evaluate('diagrams[1].api.snapshot()')==states[1]
    p.set_viewport_size({'width':390,'height':800});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=str(out/'comparison-mobile.png'),full_page=True);p.close()
    p=new_page(js=False);p.set_content(html);assert p.locator('.diagram>svg').count()==4;assert all(el.is_visible() for el in p.locator('.diagram>svg').all());p.close()
    report['checks'].append('Restricted inline host: three compiled profiles and independent authored direct SVG, mobile width, no nested frames, visible fallback without JavaScript')
    browser.close()
assert not report['errors'] and not report['network'],report
(out/'browser-report.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
