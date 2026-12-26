#!/usr/bin/env python3
"""Vuelve a sacar las imágenes que presentan el juego: íconos, portada (la que se ve al compartir el enlace) y capturas.

    python3 herramientas/imagenes.py                 todo
    python3 herramientas/imagenes.py iconos          solo eso (también: portada, capturas)

Solo hace falta si cambian los personajes o la pantalla de inicio. Quedan en fuente/copiar/; luego corre herramientas/construir.py.
Los íconos y la portada usan los mismos modelos con muchos más triángulos (herramientas/modelos/ligero.py --fino). Las capturas
salen del juego tal cual está en docs/, así que ármalo antes. Pide lo de ligero.py, Pillow y lo de pruebas/requirements.txt.
"""
import base64
import io
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / 'pruebas'))
from comun import estado, navegador, pagina, pon_nombres, reparte, senala, servidor, sync_playwright, toca  # noqa: E402

FUENTE, SALE = RAIZ / 'fuente', RAIZ / 'fuente' / 'copiar'
NOCHE, SOL, LUZ = '#3a1050', '#ffd23f', '#ffd9ee'
BANCO = '''<!doctype html><meta charset="utf-8"><script src="three.min.js"></script><script src="personajes.js"></script><script src="gallinero.js"></script>
<script>fetch('modelos.json').then(r=>r.json()).then(J=>{G3.start(J);document.title='listo'})</script>'''


def foto(b, fino, escena, momento, t, w, h):
    """Un cuadro suelto del 3D, con fondo transparente. Se dibuja al doble y se reduce para que las orillas salgan limpias."""
    g = b.new_page()
    da = {'': ('text/html', BANCO.encode()), 'modelos.json': ('application/json', fino.read_bytes()), 'three.min.js': ('text/javascript', (SALE / 'three.min.js').read_bytes()),
          **{n: ('text/javascript', (FUENTE / n).read_bytes()) for n in ('personajes.js', 'gallinero.js')}}

    def sirve(r):
        tipo, cuerpo = da.get(r.request.url.rsplit('/', 1)[1], ('text/plain', b''))
        r.fulfill(content_type=tipo, body=cuerpo)
    g.route('**/*', sirve)
    g.goto('http://banco.test/')
    g.wait_for_function("document.title==='listo'")
    d = g.evaluate('a=>G3.frame(a[0],a[1],0,a[2],a[3],a[4])', [escena, momento, t, w * 2, h * 2])
    g.close()
    return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA').resize((w, h), Image.LANCZOS)


def iconos(b, fino):
    w = 2048
    zorro = foto(b, fino, 'solo', 'icono', 0, w, w)
    izq, arr, der, _ = zorro.getbbox()

    def arte(ancho, sube):
        """El zorro delante del sol. ancho: cuánto ocupa la cabeza; lo de abajo se sale del cuadro a propósito."""
        im = Image.new('RGBA', (w, w), NOCHE)
        d = ImageDraw.Draw(im)
        for x, y, r in ((250, 300, 14), (1790, 420, 16), (300, 860, 10), (1700, 240, 10), (1830, 1050, 11), (190, 1230, 12)):
            d.ellipse([x - r, y - r, x + r, y + r], fill=LUZ)
        cx, cy, q = w // 2, int(w * .47), int(w * .375)
        d.ellipse([cx - q, cy - q, cx + q, cy + q], fill=SOL)
        k = w * ancho / (der - izq)
        z = zorro.resize((int(w * k), int(w * k)), Image.LANCZOS)
        im.paste(z, (int(cx - (izq + der) / 2 * k), int(w * sube - arr * k)), z)
        return im.convert('RGB')
    a = arte(.80, .085)
    borde = Image.new('L', (w, w), 0)
    ImageDraw.Draw(borde).rounded_rectangle([0, 0, w - 1, w - 1], int(w * .22), fill=255)
    redondo = a.convert('RGBA')
    redondo.putalpha(borde)
    a.resize((180, 180), Image.LANCZOS).save(SALE / 'iconos' / 'apple-touch-icon.png')
    arte(.66, .16).resize((512, 512), Image.LANCZOS).save(SALE / 'iconos' / 'icono-maskable-512.png')
    for n in (512, 192, 48):
        redondo.resize((n, n), Image.LANCZOS).save(SALE / 'iconos' / f'icono-{n}.png')


def portada(b, fino, url):
    """La pantalla de inicio a lo ancho, con el momento en que todas voltean a ver al zorro."""
    w, h, alto = 1200, 630, 430
    im = foto(b, fino, 'coop', '', 6.0, w, alto)
    d = io.BytesIO()
    im.save(d, 'PNG')
    g = b.new_context(viewport={'width': w, 'height': h}, bypass_csp=True, color_scheme='light').new_page()
    g.route('**/three.min.js', lambda r: r.abort())
    g.goto(url)
    g.add_style_tag(content=f'main,#instalar{{display:none!important}}header{{--u:1.55!important;height:{h}px;padding-top:44px!important}}h1{{font-size:128px!important}}header p{{font-size:34px!important}}#scene{{height:{alto}px!important;margin-top:-18px}}#scene>svg{{width:100%!important;max-width:none!important}}')
    g.evaluate("a=>{const s=document.getElementById('scene');s.classList.add('on3d');s.append(Object.assign(new Image(),{src:a,className:'g3'}))}", 'data:image/png;base64,' + base64.b64encode(d.getvalue()).decode())
    g.wait_for_timeout(1500)
    Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(SALE / 'portada.jpg', quality=90, optimize=True, progressive=True)


def capturas(b, url):
    """Tres pantallas del juego jugándose de verdad, con nombres inventados."""
    g = pagina(b, url, tres_d=True, espera=4500, color_scheme='light')

    def guarda(n, t):
        """Sin tarjeta gráfica el juego baja solo la resolución del 3D. Aquí se pone encima el mismo cuadro, el del segundo t, a la que usa un celular."""
        g.evaluate('''t=>{const c=document.querySelector('canvas.g3'),s=c.closest('.spot'),r=c.getBoundingClientRect(),d=s.dataset;
            s.append(Object.assign(new Image(),{id:'nitida',className:'g3',src:G3.frame(d.s,d.k||'',+d.c||0,t,Math.round(r.width*2),Math.round(r.height*2))}));c.style.opacity=0}''', t)
        g.wait_for_timeout(300)
        g.screenshot(path=str(SALE / 'iconos' / f'captura-{n}.png'))
        g.evaluate("document.getElementById('nitida').remove();document.querySelector('canvas.g3').style.opacity=''")
    pon_nombres(g)
    g.evaluate('document.activeElement.blur();scrollTo(0,0)')
    g.wait_for_timeout(1500)
    guarda(1, 3.65)
    toca(g, '#go')
    reparte(g)
    toca(g, '[data-a=begin]')
    g.wait_for_timeout(3600)
    guarda(2, 5.6)
    p = estado(g)['g']
    toca(g, '[data-a=tovote]')
    senala(g, [i for i in p['order'] if i not in p['imps']][1])
    toca(g, '[data-a=giveup]')
    g.locator('[data-a=giveup]').click()
    g.wait_for_timeout(1700)
    toca(g, '[data-a=cerrar]')
    g.wait_for_timeout(5200)
    guarda(3, 3.0)
    if g.errores:
        raise SystemExit(f'El juego tronó: {g.errores[:3]}')


def main():
    que = sys.argv[1:] or ['iconos', 'portada', 'capturas']
    with tempfile.TemporaryDirectory() as t, sync_playwright() as p:
        fino = Path(t) / 'fino.json'
        if {'iconos', 'portada'} & set(que):
            subprocess.run([sys.executable, str(RAIZ / 'herramientas' / 'modelos' / 'ligero.py'), '--fino', str(fino)], check=True, stdout=subprocess.DEVNULL)
        s, url = servidor()
        b = navegador(p, tres_d=True)
        if 'iconos' in que:
            iconos(b, fino)
        if 'portada' in que:
            portada(b, fino, url)
        if 'capturas' in que:
            capturas(b, url)
        b.close()
        s.shutdown()
    print('Listo:', ', '.join(que))


if __name__ == '__main__':
    main()
