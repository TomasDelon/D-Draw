from pathlib import Path
import json, math, statistics, os, shutil, sys, xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
from browser_fixture import application_page
r=Path(__file__).parent; out=r/'output'; phase=sys.argv[1] if len(sys.argv)>1 else 'single'
report={'phase':phase,'checks':[],'errors':[],'network':[],'renders':0}
def canonical(xml):
    n=ET.fromstring(xml)
    def visit(e):return (e.tag,tuple(sorted((k,v) for k,v in e.attrib.items() if not k.startswith('data-') and k not in ('class','style'))),e.text or '',tuple(visit(c) for c in e))
    return visit(n)
with sync_playwright() as pw:
    opts={'headless':True,'args':['--no-sandbox']};exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium');
    if exe:opts['executable_path']=exe
    b=pw.chromium.launch(**opts);report['browser']=b.version
    def page():
        p=application_page(b.new_page(viewport={'width':1360,'height':920},offline=True,color_scheme='light'));p.set_default_timeout(10000);p.on('pageerror',lambda e:report['errors'].append(str(e)));p.on('request',lambda q:report['network'].append(q.url) if q.url.startswith(('http:','https:')) else None);return p
    def wait(p):p.wait_for_function("!!player.snapshot() && !!eq.textContent && (!demo.native || stage.querySelector('iframe')?.contentDocument?.documentElement?.hasAttribute('data-md-ready'))")
    def open_id(p,i):p.evaluate('id=>go(cases.findIndex(c=>c.id===id))',i);wait(p);assert p.evaluate('demo.id')==i
    def theme(p,t):p.locator('#theme').select_option(t);p.wait_for_function('t=>document.documentElement.dataset.theme===t && (!demo.native || player.snapshot()?.theme===t)',arg=t);wait(p)
    def native(p):return p.frame_locator('iframe').locator('svg[data-md-ready]')
    def art(p):return p.evaluate("demo.native?stage.querySelector('iframe').contentDocument.documentElement.mathDiagrams.exportSVG({view:false}):(()=>{let s;const previous=download;download=x=>s=x;try{player.action('save')}finally{download=previous}return s})()")
    def check(p):
        assert p.locator('#explain').is_hidden(),p.locator('#explain').text_content()
        assert p.evaluate("!(/NaN|Infinity|undefined/.test(eq.textContent))")
        assert p.locator('#tools,#presets,#progress,#group,#index,aside').count()==0
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if phase=='matrix':
        p=page();baseline=page();p.set_content((out/'gallery.html').read_text());baseline.set_content(((r/'evidence/alpha13.html') if (r/'evidence/alpha13.html').exists() else (r.parent/'Math-Diagrams-alpha13.html')).read_text());wait(p);wait(baseline)
        ids=p.evaluate('cases.map(c=>c.id)');assert ids==baseline.evaluate('cases.map(c=>c.id)') and len(ids)==28
        report['baselineComparisons']=0
        for t in ['light','dark']:
            theme(p,t);theme(baseline,t)
            for i in ids:
                open_id(p,i);open_id(baseline,i);p.evaluate("player.action('reset')");baseline.evaluate("player.action('reset')")
                if p.evaluate('demo.native'):p.wait_for_timeout(120);baseline.wait_for_timeout(120)
                a=art(p);v=art(baseline)
                if p.evaluate('demo.native'):assert a==v,(i,t,'native artwork mismatch')
                else:assert canonical(a)==canonical(v),(i,t,'inline artwork mismatch')
                report['baselineComparisons']+=1;check(p)
                for name,patch in p.evaluate('demo.presets'):
                    p.evaluate("patch=>player.action('preset',patch)",patch)
                    p.wait_for_function("patch=>{const s=player.snapshot();return !!s&&Object.entries(patch).every(([k,v])=>(s.p??s.params)[k]===v)}",arg=patch)
                    check(p);report['renders']+=1
                p.evaluate("player.action('reset')")
            print('Collection matrix',t,report['renders'],flush=True)
        report['checks'].append('Exact baseline artwork for every initial state in both themes and every preset')
        baseline.close();p.close()
    elif phase=='single':
        ids=json.loads((out/'compiler-report.json').read_text())['metrics'];ids=[i for i in ids if i not in ('gallery','cubic-tangent','sine-secant') and not i.endswith('-svg')]
        for i in ids:
            p=page();p.set_content((out/(i+'.html')).read_text());wait(p)
            assert p.evaluate('MathDiagram.list().length')==1;assert p.locator('#prev,#next').count()==0;check(p);report['renders']+=1
            theme(p,'dark');p.set_viewport_size({'width':390,'height':740});check(p);report['renders']+=1;p.close()
            print('PASS',i,flush=True)
        assert len(ids)==28;report['checks'].append('28 independent outputs in light and dark/mobile')
    elif phase=='gestures':
        p=page();p.set_content((out/'cubic-tangent.html').read_text());wait(p)
        p.evaluate("window.staticNodes=[...stage.querySelector('[data-md-static]').children];window.staticCurve=stage.querySelector('[data-md-static] polyline');window.staticShape=staticCurve.getAttribute('points')")
        h=p.locator('#canvas .halo').first.bounding_box();x=h['x']+h['width']/2;y=h['y']+h['height']/2
        p.mouse.move(x,y);p.mouse.down();unique=[]
        for i in range(1,31):
            p.mouse.move(x-i*3,y);p.wait_for_timeout(19);unique.append(p.evaluate('player.snapshot().p.P'))
        assert p.locator('#canvas .subdued,#canvas .context-dim').count()==0
        assert p.evaluate("staticNodes.every((n,i)=>n===stage.querySelector('[data-md-static]').children[i])&&staticCurve.getAttribute('points')===staticShape")
        p.mouse.up();p.wait_for_timeout(80);assert len(set(unique))>=25
        ortho=p.evaluate("()=>{const a=stage.querySelector('line[data-link=construction-0]'),b=stage.querySelector('line[data-link=construction-1]');const v=n=>[+n.getAttribute('x2')-+n.getAttribute('x1'),+n.getAttribute('y2')-+n.getAttribute('y1')];const u=v(a),w=v(b);return Math.abs(u[0]*w[0]+u[1]*w[1])/(Math.hypot(...u)*Math.hypot(...w))}");assert ortho<1e-8,ortho
        s=p.evaluate('player.snapshot().p.P');assert abs(s-1.9)>0.1
        p.keyboard.press('Control+z');p.wait_for_timeout(80);assert p.evaluate('player.snapshot().p.P')==1.9
        p.screenshot(path=str(out/'cubic-final.png'));theme(p,'dark');p.screenshot(path=str(out/'cubic-dark.png'));report['custom']={'uniquePositions':len(set(unique)),'normalizedDotProduct':ortho,'staticNodeIdentity':True,'undo':True};p.close()
        p=page();p.set_content((out/'sine-secant.html').read_text());wait(p)
        for a,c in [(0,0),(.5,.500000000001),(-1.5,2.1),(2.8,-2.8)]:
            p.evaluate('q=>player.action("preset",q)',{'P':a,'Q':c});assert p.evaluate("!(/NaN|Infinity/.test(eq.textContent))")
            values=p.evaluate("Array.from(eq.querySelectorAll('.term')).map(n=>n.textContent)");expected=math.cos(a) if a==c else math.cos((a+c)/2)*math.sin((c-a)/2)/((c-a)/2)
            assert any(abs(float(v.split('≈')[-1].strip().replace('−','-'))-expected)<=.0051 for v in values if v.startswith('m(PQ)')),values
        report['checks'].append('New declarative mathematical constraints, exact secant limit, static geometry retention and undo');p.close()
        p=page();p.set_content((out/'sphere.html').read_text());wait(p);n=native(p);n.evaluate('''r=>{window.initialStatic=[...r.querySelectorAll('#md-live-sphere-mesh > [data-polish-role=surface]')];window.shell=r.querySelector('#md-art').firstElementChild;window.mesh=r.querySelector('#md-live-sphere-mesh');window.frameTimes=[];window.running=true;let last=performance.now();function tick(t){if(running){frameTimes.push(t-last);last=t;requestAnimationFrame(tick)}}requestAnimationFrame(tick)}''')
        h=p.frame_locator('#sphere').locator('#md-handle-height').bounding_box();x=h['x']+h['width']/2;y=h['y']+h['height']/2;p.mouse.move(x,y);p.mouse.down();unique=[]
        for i in range(1,31):p.mouse.move(x,y+i*2.8);p.wait_for_timeout(15);unique.append(n.evaluate('r=>JSON.parse(r.getAttribute("data-md-state")).params.height'))
        assert n.evaluate("r=>r.querySelector('#md-viewport').hasAttribute('data-polish-dragging')");p.mouse.up();p.wait_for_timeout(70)
        result=n.evaluate('''r=>{running=false;return {shell:window.shell===r.querySelector('#md-art').firstElementChild,mesh:window.mesh===r.querySelector('#md-live-sphere-mesh'),allStatic:window.initialStatic.every(n=>n.isConnected&&n.parentNode===window.mesh),frames:frameTimes.slice(1)}}''');assert result['shell'] and result['mesh'] and result['allStatic'];frames=result.pop('frames');report['sphere']={**result,'distinctHeights':len(set(unique)),'medianFrameMs':statistics.median(frames),'maxFrameMs':max(frames)}
        assert n.evaluate('r=>r.mathDiagrams.set({elevation:1.55})');p.frame_locator('#sphere').locator('#md-slider').wait_for(state='visible');assert n.evaluate('r=>r.mathDiagrams.set({elevation:.35})');assert p.frame_locator('#sphere').locator('#md-slider').count()==0
        report['checks'].append('Retained native sphere mesh, continuous height, camera-pole fallback');p.close();print('Sphere checked',report['sphere'],flush=True)
        p=page();p.set_content((out/'intersections.html').read_text());wait(p);p.evaluate('window.caption=stage.querySelector("[data-label-id=circle-status]")');
        for d in [3.3,2.1,.5,1.9,3.8,1,3,2.1]:
            p.evaluate('d=>player.action("preset",{d})',d);p.wait_for_timeout(40);assert p.locator('[data-label-id=circle-status]').count()==1;assert p.evaluate('caption===stage.querySelector("[data-label-id=circle-status]")')
        p.wait_for_timeout(350);assert p.locator('[data-label-id=circle-status]').text_content()=='Two intersections';p.evaluate('player.action("preset",{d:4})');xml=p.evaluate('MathDiagram.exportSVG()');assert 'Disjoint circles' in xml and 'Two intersections' not in xml
        report['checks'].append('Rapid caption replacement, one node and current-state static export');p.close()
    else: raise ValueError(phase)
    b.close()
assert not report['errors'] and not report['network'],report
(out/('browser-'+phase+'.json')).write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
