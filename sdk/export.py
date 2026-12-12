"""Optional headless adapter. Export actual engine geometry, not an imitation."""
import sys, os, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

def export(source, output, theme='light'):
    source,output=Path(source),Path(output)
    exe=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
    with sync_playwright() as pw:
        opts={'headless':True,'args':['--no-sandbox']}
        if exe: opts['executable_path']=exe
        browser=pw.chromium.launch(**opts)
        context=browser.new_context(offline=True,viewport={'width':1360,'height':920},color_scheme=theme,reduced_motion='reduce')
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(source.read_text(),wait_until='load')
        page.wait_for_function("(window.MathDiagram && MathDiagram.snapshot() && document.querySelector('#stage svg, #stage iframe')) || window.diagrams?.[0]?.mode === 'interactive'",timeout=15000)
        # The native bridge posts its initial state asynchronously. The export
        # API flushes the current state and uses the original full geometry.
        svg=page.evaluate('window.MathDiagram ? MathDiagram.exportSVG() : diagrams[0].api.exportSVG()')
        if '<script' in svg or errors: raise RuntimeError('Invalid static export: '+str(errors))
        if output.suffix=='.svg':output.write_text(svg)
        elif output.suffix=='.png':
            import base64
            page.set_content('<!doctype html><style>html,body{margin:0}img{display:block;width:1200px;height:auto}</style><img id="image" src="data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()+'">')
            page.locator('#image').evaluate('(img)=>img.decode()');page.locator('#image').screenshot(path=str(output))
        else: raise ValueError('Expected .svg or .png')
        browser.close()

if __name__=='__main__':export(*sys.argv[1:])
