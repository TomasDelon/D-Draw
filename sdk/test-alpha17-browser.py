"""Exercise actual SVG documents, retained geometry, and restricted inline hosts."""
from pathlib import Path
import json, math, os, shutil, sys
from playwright.sync_api import sync_playwright
from browser_fixture import application_page
from xml.etree import ElementTree as ET
root=Path(__file__).parent;out=root/'output'/'alpha17';compiler=json.loads((out/'compiler-report.json').read_text());report={'documents':0,'presetTransitions':0,'gestures':0,'stateSamples':0,'checks':[],'errors':[],'network':[]}
def close(a,b,tol=1e-8):assert abs(a-b)<=tol,(a,b)
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return [x-y for x,y in zip(a,b)]
def norm(a):return math.hypot(*a)
def verify(s):
    p=s['parameters'];o=s['observations'];id=s['id']
    if id=='circle-inversion':
        P,Q=o['points']['P'],o['points']['Q'];close(norm(P)*norm(Q),4);close(P[0]*Q[1]-P[1]*Q[0],0);close(o['quantities']['quantity-2'],4)
    elif id=='triangle-altitudes-configured':
        v=o['points']
        for a,b,c,d in [('A','Ha','B','C'),('B','Hb','C','A'),('C','Hc','A','B')]:close(dot(sub(v[a],v[b]),sub(v[c],v[d])),0)
        close(o['quantities']['quantity-3'],2*p['CY'])
    elif id=='affine-map-configured':
        x,y=o['points']['U'];u,v=o['points']['V'];close(u,1.2*x+.5*y);close(v,-.4*x+1.1*y)
    elif id=='sphere-section-configured':close(o['radius']**2+p['height']**2,o['sphereRadius']**2);close(o['area'],math.pi*o['radius']**2)
    elif id=='orthogonal-projection-configured':close(dot(o['u'],o['residual']),0);close(dot(o['v'],o['v']),dot(o['projection'],o['projection'])+dot(o['residual'],o['residual']))
    elif id=='secant-configured':
        for k,(x,y) in o['points'].items():close(y,x*x);close(o['slopes'][k],2*x)
    else:raise AssertionError(id)
    report['stateSamples']+=1
with sync_playwright() as pw:
    name=os.environ.get('MD_BROWSER','chromium');opts={'headless':True}
    if name=='chromium':opts.update(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox'])
    browser=getattr(pw,name).launch(**opts);report.update(browser=name,browserVersion=browser.version)
    def page(js=True,width=960,height=650):
        p=application_page(browser.new_page(viewport={'width':width,'height':height},offline=True,java_script_enabled=js,reduced_motion='reduce'));p.set_default_timeout(6000);p.on('pageerror',lambda e:report['errors'].append(str(e)));p.on('request',lambda r:report['network'].append(r.url) if r.url.startswith(('http:','https:')) else None);return p
    def run(p,code,arg=None):return p.evaluate("([code,arg])=>{const r=document.querySelector('object').contentDocument.documentElement;return (new Function('r','api','arg',code))(r,r.mathDiagram,arg)}",[code,arg])
    def state(p):return run(p,'return api.snapshot()')
    def load(f):
        p=page();p.set_content('<!doctype html><body style="margin:0"><object type="image/svg+xml" style="width:100vw;height:100vh;display:block"></object>');p.evaluate("s=>{document.querySelector('object').data=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))}",f.read_text());p.wait_for_function("document.querySelector('object').contentDocument?.documentElement?.hasAttribute('data-md-portable')");assert p.evaluate("document.querySelector('object').contentDocument.contentType")=="image/svg+xml";report['documents']+=1;return p
    def drag(p,key,dx,dy):
        before=state(p);xy=run(p,"const n=r.querySelector('#canvas .halo[data-link=\"'+arg+'\"]');if(!n)throw Error('Missing target '+arg);const q=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());return [q.x,q.y]",key);p.mouse.move(*xy);p.mouse.down();samples=[]
        for i in range(1,13):
            p.mouse.move(xy[0]+dx*i/12,xy[1]+dy*i/12);p.wait_for_timeout(18);s=state(p);verify(s);samples.append(s['parameters']);assert run(p,"return r.querySelectorAll('#canvas .subdued').length")==0
        p.mouse.up();p.wait_for_timeout(50);assert state(p)['parameters']!=before['parameters'],(key,before,state(p));assert len({json.dumps(x,sort_keys=True) for x in samples})>=6,(key,samples);report['gestures']+=1
    baseline={};targets={'construction-inversion':('P',-33,31),'construction-altitudes':('C',-30,-26),'construction-affine':('U',-35,25),'sphere-section':('height',0,38),'secant-configured':('Q',-30,18),'projection-configured':('vector',-36,29)}
    for f in compiler['files']:
        k,profile,theme=f['name'],f['profile'],f['theme'];p=load(out/f'{k}-{profile}-{theme}.svg');s=state(p);verify(s);assert s['theme']==theme;baseline.setdefault(k,s['parameters']);assert s['parameters']==baseline[k]
        # Every profile has the same mathematical preset behavior.
        spec=json.loads((root/'examples'/f'{k}.json').read_text())
        for preset in spec.get('presets',[]):run(p,'return api.applyPreset(arg)',preset['name']);verify(state(p));report['presetTransitions']+=1
        run(p,'return api.reset()');assert state(p)['parameters']==baseline[k]
        if profile=='default':
            # Static geometry does not move with the variable point.
            run(p,"r._static=r.querySelector('[data-md-static]');r._first=r._static.firstElementChild")
            drag(p,*targets[k]);assert run(p,"return r._static===r.querySelector('[data-md-static]')&&r._first===r._static.firstElementChild")
            run(p,'return api.undo()');assert state(p)['parameters']==baseline[k]
            # Invalid updates leave the state intact. Use a same-realm patch.
            assert run(p,"try{api.setParameters(JSON.parse(arg));return false}catch{return true}",json.dumps({'notAParameter':0}));assert state(p)['parameters']==baseline[k]
            param=next(iter(baseline[k]));assert run(p,"return api.setParameters(JSON.parse(arg))!=null",json.dumps({param:baseline[k][param]}));verify(state(p))
            if k=='sphere-section':
                run(p,"api.applyPreset('Top view')");run(p,"r._static=r.querySelector('[data-md-static]');r._first=r._static.firstElementChild");drag(p,'height',0,31);assert run(p,"return r._first===r._static.firstElementChild")
            xml=run(p,'return api.exportSVG()');assert not any(n.tag.endswith('}script') for n in ET.fromstring(xml).iter());assert 'NaN' not in xml and 'Infinity' not in xml
            p.screenshot(path=str(out/f'{k}-{theme}.png'))
        p.close()
    report['checks'].append('All profile/theme SVG documents, mathematical invariants, presets, real drags, no dimming, retained static nodes, invalid parameter rejection, undo and clean SVG export.')
    html=(out/'comparison.html').read_text().replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; frame-src \'none\'; object-src \'none\'; connect-src \'none\'; img-src \'none\'">',1)
    p=page(width=390,height=800);p.set_content(html);p.wait_for_function('window.diagrams?.length===6 && diagrams.every(d=>d.mode===\'interactive\')');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');initial=p.evaluate('diagrams.map(d=>d.api.snapshot())');p.evaluate('diagrams[0].api.zoomIn()');assert p.evaluate('diagrams[1].api.snapshot()')==initial[1];p.close()
    p=page(js=False,width=390,height=800);p.set_content(html);assert p.locator('.diagram>svg').count()==6;assert all(n.is_visible() for n in p.locator('.diagram>svg').all());p.close();report['checks'].append('Restricted inline integration, independent state, phone viewport and static fallback without scripting.')
    # Host explicitly refuses nested documents. The adapter keeps the poster
    # visible when a permitted document attempt fails to initialize.
    p=page();p.set_content('<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; frame-src \'none\'"><div id="slot"></div>')
    script=(root/'host.mjs').read_text().replace('export function mountDiagram','function mountDiagram')+'\n'+(root/'inline-host.mjs').read_text().replace('export function mountInline','function mountInline')+'\n'+(root/'compatible-host.mjs').read_text().split('\n',3)[3].replace('export function mountCompatible','function mountCompatible')
    p.add_script_tag(content=script);p.evaluate("a=>window.integration=mountCompatible(document.querySelector('#slot'),a,{trusted:true,allowDocument:true,timeout:300})",{'interactiveSVG':(out/'construction-inversion-default-light.svg').read_text(),'staticSVG':(out/'construction-inversion-default-light-static.svg').read_text()});p.evaluate('integration.ready.then(()=>null)');assert p.evaluate('integration.mode')=='static';assert p.locator('#slot svg').is_visible();assert p.locator('#slot iframe').count()==0;p.close();report['checks'].append('Blocked nested document returns a visible static SVG, without changing CSP.')
    browser.close()
assert not report['errors'] and not report['network'],report
(out/'browser-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
