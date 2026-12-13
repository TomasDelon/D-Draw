"""Probe the actual exported controls and sample SMIL geometry in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path('output/cycle').resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(offline=True, viewport=dict(width=800, height=600))
    for src in ['old-sol/first/R02','new-sol/first/R02','new-sol/first/R09','old-sol/fix/R09',
                'new-sol/first/R16','old-sol/fix/R10','new-terra/fix/R26','old-terra/first/R31']:
        page.goto((root/(src+'.svg')).as_uri())
        if page.locator('animate').count():
            frames = page.evaluate("""() => {
             const svg=document.documentElement;
             svg.pauseAnimations();
             return [0,.75,1.5,2.25,3,4.5,5.99].map(t=>{
              svg.setCurrentTime(t);
              return Array.from(document.querySelectorAll('animate'),a=>{
               const b=a.parentNode.getBBox();
               return [b.x,b.y,b.width,b.height].map(n=>Math.round(n*100)/100)
              })
             })
            }""")
            assert frames[0]!=frames[2]!=frames[4],src
            print(src,frames)
            continue
        plane = page.locator('[data-plane]').count()
        controls=page.locator('[data-plane]' if plane else '.halo')
        assert controls.count(),src
        for control in controls.all():
            box = control.bounding_box()
            x,y = box['x']+box['width']/2,box['y']+box['height']/2
            if plane:
                x,y=page.evaluate("""()=>{for(let x=10;x<790;x+=4)for(let y=10;y<590;y+=4)
                    if(document.elementFromPoint(x,y)?.hasAttribute('data-plane'))return [x,y]}""")
            def geometry():
                return page.evaluate("""()=>Array.from(document.querySelectorAll('[data-plane],.halo,#canvas line'),e=>
                  ['cx','cy','x1','y1','x2','y2','points'].map(k=>e.getAttribute(k)).filter(Boolean))""")
            samples=[geometry()]
            page.mouse.move(x,y)
            page.mouse.down()
            for dx,dy in [(90,-140),(-120,120),(30,-40)]:
                page.mouse.move(x+dx,y+dy,steps=6)
                samples.append(geometry())
            page.mouse.up()
            print(src,samples)
            assert len(set(map(str,samples)))>=2,src
    browser.close()
