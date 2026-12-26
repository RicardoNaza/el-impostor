"""Lo común de las pruebas: un servidor local de docs/, el navegador y cómo se juega una partida."""
import base64
import http.server
import json
import os
import re
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[1]
DOCS = RAIZ / 'docs'
CLAVE = 'impostor-v4'
NOMBRES = ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fer']
fallas = []


def ok(bien, texto):
    print(('bien  ' if bien else 'MAL   ') + texto, flush=True)
    if not bien:
        fallas.append(texto)


class Sitio(http.server.SimpleHTTPRequestHandler):
    """Sirve docs/ en /el-impostor/, igual que GitHub Pages."""
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2'}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(DOCS), **k)

    def translate_path(self, ruta):
        return super().translate_path(ruta.replace('/el-impostor', '', 1) or '/')

    def log_message(self, *a):
        pass


def servidor():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Sitio)
    s.handle_error = lambda *a: None  # el navegador que cuelga a media descarga no es una falla
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f'http://127.0.0.1:{s.server_address[1]}/el-impostor/'


def navegador(p, tres_d=False):
    """En la nube de Claude Code ya viene un Chrome y su ruta está en CHROME_PATH."""
    args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if tres_d else ['--disable-gpu']
    chrome = os.environ.get('CHROME_PATH')
    return p.chromium.launch(args=args, **({'executable_path': chrome} if chrome and os.path.exists(chrome) else {}))


empaca = lambda o: base64.b64encode(json.dumps(o, ensure_ascii=False).encode()).decode()
estado = lambda g: json.loads(base64.b64decode(g.evaluate(f"localStorage.getItem('{CLAVE}')")).decode())
texto = lambda g: g.locator('main').inner_text().replace('\n', ' | ')
desborde = lambda g: g.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')


def pagina(b, url, w=360, h=640, tres_d=False, espera=500, **k):
    """Abre el juego. g.errores junta lo que truene; window.__off adelanta el reloj."""
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, **k)
    g = c.new_page()
    g.errores = []
    g.on('pageerror', lambda e: g.errores.append(str(e)[:160]))
    g.on('console', lambda m: g.errores.append(m.text[:200]) if m.type == 'error' and 'Content Security Policy' in m.text else None)
    if not tres_d:
        g.route('**/three.min.js', lambda r: r.abort())
    g.add_init_script("window.__off=0;const D=Date.now.bind(Date);Date.now=()=>D()+window.__off")
    g.goto(url, wait_until='load')
    g.wait_for_timeout(espera)
    return g


def listo(g, que='main'):
    """Espera a que se abra la cortina y exista lo que se va a tocar. (La página no permite eval, por eso no se usa wait_for_function.)"""
    for _ in range(300):
        if g.evaluate("s=>document.getElementById('telon').hidden&&!!document.querySelector(s)", que):
            return
        g.wait_for_timeout(40)
    raise TimeoutError(f'nunca apareció {que}: {texto(g)[:200]}')


def toca(g, que):
    """El juego ignora toques muy seguidos a propósito, por eso la espera."""
    g.wait_for_timeout(640)
    listo(g)
    g.locator(que).first.click()


def aprieta(g, ms=520, que='#hold'):
    listo(g, que)
    c = g.locator(que).bounding_box()
    g.mouse.move(c['x'] + c['width'] / 2, c['y'] + c['height'] / 2)
    g.mouse.down()
    g.wait_for_timeout(ms)


def pon_nombres(g, nombres=NOMBRES):
    for i, n in enumerate(nombres):
        g.locator('.pl input').nth(i).fill(n)


def reparte(g, n=6, candado=False):
    for _ in range(n):
        if candado:
            toca(g, '[data-a=fig] >> nth=0')
            toca(g, '[data-a=fig] >> nth=1')
        aprieta(g)
        g.mouse.up()
        toca(g, '[data-a=next]')


def senala(g, quien):
    toca(g, f'[data-a=pick][data-v="{quien}"]')
    g.wait_for_timeout(300)
    aprieta(g, 2500, '#press')
    g.mouse.up()
    g.wait_for_timeout(700)


def adelanta(g, segundos):
    g.evaluate(f'window.__off+={segundos}*1000')
    g.wait_for_timeout(260)


def reloj(g):
    for s in ('#clock', '#mini', '.reloj'):
        if g.locator(s).count():
            m = re.search(r'(\d+):(\d\d)', g.locator(s).first.inner_text())
            return int(m[1]) * 60 + int(m[2]) if m else None
    return None


def partida(g, atrapan, inicio='#go'):
    """Juega una partida completa en modo sencillo. Regresa el id del impostor."""
    toca(g, inicio)
    reparte(g)
    toca(g, '[data-a=begin]')
    p = estado(g)['g']
    malo = p['imps'][0]
    buenos = [i for i in p['order'] if i != malo]
    toca(g, '[data-a=tovote]')
    if atrapan:
        senala(g, malo)
        toca(g, '[data-a=win]')
    else:
        senala(g, buenos[1])
        toca(g, '[data-a=giveup]')
        g.click('[data-a=giveup]')
    g.wait_for_timeout(1600)
    return malo
