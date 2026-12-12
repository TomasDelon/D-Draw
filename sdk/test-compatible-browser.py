"""Exercise the explicit host policy, including failure without a blank frame."""
from pathlib import Path
import json, shutil, os
from playwright.sync_api import sync_playwright
root=Path(__file__).parent;out=root/'output'/'alpha17';
script=(root/'host.mjs').read_text().replace('export function mountDiagram','function mountDiagram')+'\n'+(root/'inline-host.mjs').read_text().replace('export function mountInline','function mountInline')+'\n'+(root/'compatible-host.mjs').read_text().split('\n',3)[3].replace('export function mountCompatible','function mountCompatible')
fixture=(out/'compatible-inline-fixture.js').read_text();static=(out/'construction-inversion-default-light-static.svg').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),args=['--no-sandbox']);page=browser.new_page(offline=True,viewport={'width':960,'height':650});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content('<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; frame-src \'none\'; object-src \'none\'"><div id="slot"></div><div id="other"></div>');page.add_script_tag(content=script+'\n'+fixture)
    page.evaluate('s=>window.instance=mountCompatible(document.querySelector("#slot"),{staticSVG:s,inline:fixture},{trusted:true,allowInline:true})',static);page.evaluate('instance.ready.then(()=>null)');assert page.evaluate('instance.mode')=='inline';assert page.evaluate('instance.element.mathDiagram.snapshot().id')=='circle-inversion';assert page.evaluate('instance.element.getBoundingClientRect().width>0');page.evaluate('instance.destroy()');assert page.evaluate('instance.mode')=='static';assert page.locator('#slot svg').is_visible()
    page.evaluate('s=>window.other=mountCompatible(document.querySelector("#other"),{staticSVG:s,inline:fixture},{trusted:true})',static);assert page.evaluate('other.mode')=='static';assert page.locator('#other svg').is_visible();assert not errors,errors;print(json.dumps({'browser':browser.version,'checks':['Permitted trusted inline initializes in a no-frame host','Destroy restores the passive poster','Default policy remains static'],'errors':errors}));browser.close()
