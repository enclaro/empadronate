"""Scale the Sol mark to tab size. Keep the hollow center and alternating rays."""
from pathlib import Path
from PIL import Image
from io import BytesIO
from subprocess import check_output
import json


def sol(square=False,compact=False,tiny=False):
    gold = "#bb7406" if tiny else "#ce850b" if compact else "#d29524"
    n=8 if tiny else 12 if compact else 24
    g=['<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">',
       f'<rect width="64" height="64" rx="{0 if square else 14}" fill="#ffffff"/>',
       f'<g transform="translate(32 32)" fill="{gold}">']
    for i in range(n):
        h=(29 if not i%2 else 25) if tiny else (28 if compact else 26) - (i%2)*4
        w=3.8 if tiny else 2.85 if compact else 1.15
        g.append(f'<path transform="rotate({i*360//n})" d="M-{w} -9 L-1.15 -{h} Q0 -{h+1} 1.15 -{h} L{w} -9Z"/>')
    return ''.join(g)+'<circle r="11"/><circle r="7.4" fill="#ffffff"/></g></svg>'


def render(svg,n):
    return Image.open(BytesIO(check_output(['rsvg-convert','-w','1024'],input=svg.encode()))).resize((n,n),Image.Resampling.LANCZOS)


def build(out):
    (out/'favicon.svg').write_text(sol(compact=True))
    icon=render(sol(compact=True),192)
    icon.save(out/'favicon.ico',sizes=[(16,16),(32,32),(48,48)],append_images=[render(sol(tiny=True),16)])
    icons=[]
    for size in [180,192,512]:
        path='apple-touch-icon.png' if size==180 else f'icon-{size}.png'
        render(sol(square=True),size).convert('RGB').save(out/path)
        if size!=180:icons.append(dict(src='/'+path,sizes=f'{size}x{size}',type='image/png'))
    (out/'site.webmanifest').write_text(json.dumps(dict(name='Empadronate',short_name='Empadronate',lang='es-AR',start_url='/',display='browser',background_color='#fbfaf7',theme_color='#fbfaf7',icons=icons)))