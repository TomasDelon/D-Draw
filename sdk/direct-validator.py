"""Structural checks for authored, trusted SVG. Never executes its JavaScript.
This is not a sanitizer or a proof of mathematical correctness or code safety.
"""
import base64
import json
import math
import re
import sys
import xml.etree.ElementTree as ET

SVG = '{http://www.w3.org/2000/svg}'
MAX_BYTES = 5 * 1024 * 1024

def require(ok, message):
    if not ok:
        raise ValueError(message)

def check_css(css, refs):
    # Reject escapes rather than attempting to normalize arbitrary CSS grammars.
    # XML entities have already been decoded by ElementTree.
    require('\\' not in css, 'CSS escapes are outside the portable offline subset')
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    require(not re.search(r'@(?:import|font-face|namespace)\b|(?:image-set|cross-fade|src)\s*\(', css, re.I), 'External or ambiguous CSS resources are not allowed')
    for value in re.findall(r'url\s*\(\s*([^)]+)\)', css, re.I):
        value = value.strip().strip('"\'')
        require(value.startswith('#') and len(value) > 1, 'Expected a local SVG CSS reference')
        refs.add(value[1:])

def validate(source, fmt):
    require(len(source) <= MAX_BYTES, 'Direct SVG exceeds 5 MiB validation limit')
    require(not re.search(rb'<!\s*(?:DOCTYPE|ENTITY)\b|<\?\s*xml-stylesheet\b', source, re.I), 'DTD, entities and external stylesheets are not allowed')
    root = ET.fromstring(source)
    require(root.tag == SVG + 'svg', 'Expected an SVG document root')
    view_box = root.get('viewBox', '')
    nums = [float(v) for v in re.split(r'[\s,]+', view_box.strip()) if v]
    require(len(nums) == 4 and all(math.isfinite(v) for v in nums) and nums[2] > 0 and nums[3] > 0, 'Invalid SVG viewBox')
    title = root.findtext(SVG+'title') or root.get('aria-label') or ''
    require(bool(title.strip()), 'Provide an accessible title or aria-label')
    ids, refs, scripts, artwork = set(), set(), [], 0
    safe = fmt == 'static-subset'
    max_elements = 25000 if safe else 100000
    elements = list(root.iter())
    require(len(elements) <= max_elements, 'SVG exceeds element budget')
    nonvisible = {'defs', 'metadata', 'script', 'style', 'title', 'desc', 'clipPath', 'mask', 'marker', 'pattern', 'symbol', 'filter'}
    drawing = {'path','line','polyline','polygon','rect','circle','ellipse','text','image','use'}
    blocked = {'foreignObject','iframe','object','embed','audio','video','a','animate','animateMotion','animateTransform','set','discard','mpath','handler','listener'}
    allowed_static = {'svg','g','title','desc','defs','rect','circle','ellipse','line','polygon','polyline','path','text','tspan','use','clipPath','mask','marker','pattern','linearGradient','radialGradient','stop','symbol','image'}
    allowed_attrs = {'id','viewBox','width','height','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','transform','fill','fill-opacity','fill-rule','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-dashoffset','stroke-linecap','stroke-linejoin','stroke-miterlimit','opacity','color','display','visibility','font-family','font-size','font-weight','font-style','text-anchor','dominant-baseline','alignment-baseline','textLength','lengthAdjust','dx','dy','rotate','preserveAspectRatio','clip-path','clip-rule','mask','marker-start','marker-mid','marker-end','markerWidth','markerHeight','markerUnits','refX','refY','orient','gradientUnits','gradientTransform','spreadMethod','fx','fy','fr','offset','stop-color','stop-opacity','patternUnits','patternContentUnits','patternTransform','clipPathUnits','maskUnits','maskContentUnits','href','role','aria-label','aria-hidden','focusable','overflow','vector-effect','shape-rendering','style'}
    def walk(el, visible=True, depth=0):
        require(depth <= 100, 'SVG nesting exceeds limit')
        nonlocal artwork
        require(isinstance(el.tag, str) and el.tag.startswith(SVG), 'Foreign elements are not allowed')
        tag=el.tag[len(SVG):]
        require(tag not in blocked, 'Unsupported active element: '+tag)
        if safe:
            require(tag in allowed_static, 'Element outside static subset: '+tag)
        visible = visible and tag not in nonvisible and el.get('display')!='none' and el.get('visibility')!='hidden' and el.get('opacity')!='0'
        if tag in drawing and visible:
            artwork += 1
        id_ = el.get('id')
        if id_ is not None:
            require(id_ and id_ not in ids, 'Duplicate/empty SVG ID: '+id_)
            ids.add(id_)
        for name, value in el.attrib.items():
            if name.startswith('{'):
                require(name in ('{http://www.w3.org/1999/xlink}href','{http://www.w3.org/XML/1998/namespace}space'), 'Unsupported attribute namespace')
            name=name.split('}')[-1]
            if safe:
                require(name in allowed_attrs or name == 'space', 'Attribute outside static subset: '+name)
                if name == 'style':
                    require(not re.search(r'[\\@{}]|url\s*\(',value,re.I), 'CSS outside static subset')
                    for declaration in value.split(';'):
                        if declaration.strip():
                            key,sep,val=declaration.partition(':')
                            require(sep and key.strip() in {'font-variant-numeric','font-feature-settings','white-space','font-family','font-size','font-weight','font-style','fill','stroke','stroke-width','opacity','fill-opacity','stroke-opacity'}, 'CSS property outside static subset')
            require(not name.lower().startswith('on'), 'Use event listeners rather than inline event attributes')
            require(name not in ('base','src'), 'External resource attribute: '+name)
            if name == 'href':
                if value.startswith('#') and len(value)>1:
                    refs.add(value[1:])
                elif not safe and tag == 'image' and re.fullmatch(r'data:image/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+',value):
                    base64.b64decode(value.split(',',1)[1],validate=True)
                else:
                    raise ValueError('Only local fragments or embedded raster images are allowed')
            if name in ('style','fill','stroke','filter','clip-path','mask','marker-start','marker-mid','marker-end'):
                check_css(value,refs)
            if safe and re.search(r'url\s*\(', value, re.I):
                check_css(value,refs)
            if name in ('x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','d','points','transform','opacity','stroke-width'):
                require(not re.search(r'(?<![A-Za-z])(?:NaN|Infinity)(?![A-Za-z])',value), 'Nonfinite geometry')
        if tag=='style':
            check_css(''.join(el.itertext()),refs)
        if tag=='script':
            require(fmt=='interactive-svg','Static SVG must not contain scripts')
            require(el.get('type','application/ecmascript') in ('application/ecmascript','text/ecmascript','text/javascript','application/javascript'),'Expected classic inline JavaScript')
            require(len(el)==0,'Script must contain text only')
            scripts.append(el.text or '')
        for child in el:
            walk(child,visible,depth+1)
    walk(root)
    require(artwork>0,'Missing literal SVG artwork for the static fallback')
    require(not refs-ids,'Unresolved SVG references: '+', '.join(sorted(refs-ids)))
    if fmt=='interactive-svg':
        require(bool(scripts) and all(s.strip() for s in scripts),'Interactive SVG requires a nonempty inline script')
    return {'title':title, 'viewBox':nums, 'elementCount':sum(1 for _ in root.iter()), 'artworkCandidates':artwork, 'scripts':scripts}

if __name__=='__main__':
    try:
        fmt=sys.argv[1]
        require(fmt in ('interactive-svg','static-svg','static-subset'),'Unsupported direct format')
        data=sys.stdin.buffer.read(MAX_BYTES+1)
        print(json.dumps(validate(data,fmt),ensure_ascii=False))
    except (ValueError,TypeError,ET.ParseError,OverflowError,RecursionError) as err:
        print(json.dumps({'error':str(err)}))
        sys.exit(1)
