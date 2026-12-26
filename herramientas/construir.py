#!/usr/bin/env python3
"""Arma la página completa en docs/ a partir de fuente/. Solo usa Python, sin paquetes.

    python3 herramientas/construir.py             arma docs/
    python3 herramientas/construir.py --revisar   avisa si docs/ no corresponde a fuente/

Salen dos versiones del mismo juego (fuente/juego.html):
  web     docs/index.html, la página: se instala, funciona sin internet y trae el apartado para donar.
  suelto  docs/el-impostor-sin-internet.html, un solo archivo con todo adentro, para pasarlo por WhatsApp.
Lo que es de una sola versión va entre marcas: <!--solo-web-->…<!--/solo-web--> o /*solo-suelto*/…/*/solo-suelto*/.
"""
import base64
import filecmp
import hashlib
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

from donativos import lista as datos_para_donar

RAIZ = Path(__file__).resolve().parents[1]
FUENTE = RAIZ / 'fuente'
DOCS = RAIZ / 'docs'
SITIO = 'https://ricardonaza.github.io/el-impostor/'
RESUMEN = 'Juego gratis para jugar en persona, de 3 a 20 personas, pasando un solo celular. Todos saben la palabra, menos uno. Se instala y funciona sin internet.'
LETRAS = (('Lilita One', 400, 'lilita-one'), ('Nunito', 600, 'nunito-600'), ('Nunito', 800, 'nunito-800'))
# Lo que el celular guarda para jugar sin internet. Lo que no esté aquí se baja solo si se usa.
SIN_INTERNET = ['./', 'index.html', 'manifest.webmanifest', 'sonidos.mp3', 'three.min.js', 'modelos.json',
                *(f'letras/{a}.woff2' for _, _, a in LETRAS), 'iconos/icono-192.png', 'iconos/icono-48.png']


def lee(nombre):
    return (FUENTE / nombre).read_text('utf8')


def b64(nombre):
    return base64.b64encode((FUENTE / nombre).read_bytes()).decode()


def temas():
    """Las palabras son datos, no código: solo letras, números y poca puntuación. Sin esto, una palabra con </script> adentro
    metía un programa en la página y las reglas de seguridad lo daban por bueno, porque la huella se saca de lo ya armado."""
    todo = json.loads(lee('palabras.json'))
    for grupo, tema, palabras in todo:
        for t in (grupo, tema, *palabras):
            assert re.fullmatch(r'[\wÁÉÍÓÚÜÑáéíóúüñ (),.-]{1,60}', t), f'palabras.json: «{t}» trae signos que no van en una palabra'
        assert not any(',' in p for p in palabras), f'palabras.json: en «{tema}» hay una palabra con coma'
    return ',\n'.join(json.dumps([grupo, tema, ','.join(palabras)], ensure_ascii=False) for grupo, tema, palabras in todo)


def indice():
    """Dónde empieza y cuánto dura cada sonido: nombre y dos números, nada más."""
    todo = json.loads(lee('sonidos.json'))
    assert all(re.fullmatch(r'[a-z0-9]{1,12}', k) and len(v) == 2 and all(type(x) in (int, float) for x in v) for k, v in todo.items()), 'sonidos.json solo lleva nombres y números'
    return json.dumps(todo)


def modelos():
    """Las formas 3D son números y texto en base64, nada que el navegador pueda ejecutar ni que cierre la etiqueta donde van."""
    texto = lee('copiar/modelos.json').strip()
    assert re.fullmatch(r'[\w\[\]{}":,.+/=-]+', texto, flags=re.A), 'modelos.json trae signos que no van: se saca con herramientas/modelos/ligero.py'

    def sano(x):
        return (type(x) in (int, float) or isinstance(x, str) and bool(re.fullmatch(r'[A-Za-z0-9+/]*={0,2}', x)) or isinstance(x, list) and all(map(sano, x))
                or isinstance(x, dict) and all(re.fullmatch(r'[A-Za-z0-9]{1,9}', k) for k in x) and all(map(sano, x.values())))
    todo = json.loads(texto)
    assert set(todo) == {'gallina', 'zorro'} and sano(todo), 'modelos.json solo lleva la gallina y el zorro, con números y base64'
    return texto


def variante(texto, cual):
    otra = {'web': 'suelto', 'suelto': 'web'}[cual]
    marca = r'(?:<!--|/\*)%ssolo-%s(?:-->|\*/)'
    texto = re.sub(marca % ('', otra) + '.*?' + marca % ('/', otra), '', texto, flags=re.S)
    return re.sub(marca % ('/?', cual), '', texto)


def pon(texto, marca, valor):
    assert marca in texto, f'falta {marca} en la fuente'
    return texto.replace(marca, valor)


def reglas(html, cual, tres):
    """Reglas de seguridad de la página (CSP). Solo corren los programas que salen de aquí, reconocidos por su huella:
    si alguien logra meter código en la pantalla, el navegador no lo ejecuta ni lo deja mandar datos a otro lado."""
    huella = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
    propios = [huella(t) for t in re.findall(r'<script>(.*?)</script>', html, flags=re.S)]
    web = cual == 'web'
    propio = "'self' " if web else ''
    if not web:
        propios.append(huella(tres))
    return '; '.join(filter(None, [
        "default-src 'none'", f"script-src {propio}{' '.join(propios)}", f"style-src {propio}'unsafe-inline'", f'img-src {propio}data:',
        f'media-src {propio}data:', f'font-src {propio or "data:"}'.strip(), "connect-src " + ("'self'" if web else "'none'"),
        "manifest-src 'self'; worker-src 'self'" if web else '', "base-uri 'none'", "form-action 'none'"]))


def juego(cual):
    s = lee('juego.html')
    s = pon(pon(s, '/*PERSONAJES*/', lee('personajes.js').strip()), '/*GALLINERO*/', lee('gallinero.js').strip())
    s = pon(s, '/*SONIDO*/', pon(lee('sonido.js').strip(), '/*INDICE*/', indice()))
    s = variante(s, cual)
    s = pon(pon(pon(s, '/*TEMAS*/', temas()), '/*WEBM*/', b64('despierto.webm')), '/*MP4*/', b64('despierto.mp4'))
    donde = (lambda a: f'letras/{a}.woff2') if cual == 'web' else (lambda a: 'data:font/woff2;base64,' + b64(f'copiar/letras/{a}.woff2'))
    s = pon(s, '/*LETRAS*/', '\n'.join(f"@font-face{{font-family:'{f}';font-weight:{p};font-display:swap;src:url({donde(a)}) format('woff2')}}" for f, p, a in LETRAS))
    # En la página van los datos para donar. En el archivo suelto no: ya repartido no se podría corregir.
    donar = lee('donativos.txt').strip() if datos_para_donar() else ''
    s = pon(s, '/*DONATIVOS*/', donar if cual == 'web' else ('si' if donar else ''))
    if cual == 'web':
        s = pon(s, '{{RESUMEN}}', RESUMEN)
    s = pon(pon(s, '{{SITIO_CORTO}}', SITIO.split('//')[1].strip('/')), '{{SITIO}}', SITIO)
    tres, formas = lee('copiar/three.min.js'), modelos()
    r = reglas(s, cual, tres)
    partes = len(re.findall(r'<script\b', s, flags=re.I))
    assert partes == {'web': 4, 'suelto': 6}[cual], f'la página trae {partes} programas y no los que lleva: algo se coló'
    if cual == 'suelto':
        assert '</script' not in tres.lower()
        s = pon(pon(pon(s, '{{TRES}}', tres), '{{MP3}}', b64('copiar/sonidos.mp3')), '{{MODELOS}}', formas)
    s = pon(s, '{{REGLAS}}', r)
    propio = s.replace(tres, '').replace(formas, '')
    sobra = re.findall(r'\{\{[A-Z_]+\}\}|solo-(?:web|suelto)', propio)
    assert not sobra, f'quedaron marcas sin llenar: {sobra[:3]}'
    fuera = {u for u in re.findall(r'(?:https?:|(?<=["\'(=`]))//[^\s"\'`)<]+', propio) if not u.startswith(SITIO)}
    assert not fuera, f'la página no debe apuntar a otros sitios: {fuera}'
    return s


def manifiesto():
    icono = lambda n, uso: {'src': f'iconos/{n}.png', 'sizes': '{0}x{0}'.format(n.split('-')[-1]), 'type': 'image/png', 'purpose': uso}
    captura = lambda n, t: {'src': f'iconos/captura-{n}.png', 'sizes': '720x1280', 'type': 'image/png', 'form_factor': 'narrow', 'label': t}
    return json.dumps({
        'id': '/el-impostor/', 'name': 'El impostor', 'short_name': 'El impostor', 'description': RESUMEN, 'lang': 'es-MX',
        'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait', 'background_color': '#3a1050', 'theme_color': '#3a1050',
        'categories': ['games', 'entertainment'],
        'icons': [icono('icono-192', 'any'), icono('icono-512', 'any'), icono('icono-maskable-512', 'maskable')],
        'screenshots': [captura(1, 'Pongan sus nombres'), captura(2, 'El reloj de la partida'), captura(3, 'Quién ganó')]}, ensure_ascii=False, indent=1)


def trabajador(carpeta):
    h = hashlib.sha256()
    for f in SIN_INTERNET[1:]:
        h.update((carpeta / f).read_bytes())
    return '''/* Guarda el juego completo en el celular la primera vez, para que después abra sin internet.
   Cada versión lleva su propia clave: al cambiar, se baja la nueva y se borra la anterior. */
const VERSION='impostor-%s';
const ARCHIVOS=%s;
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ARCHIVOS.map(u=>new Request(u,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('impostor-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 /* Solo de su propia clave: los demás proyectos de la misma cuenta comparten el guardado, y otro podría dejar ahí una página falsa. */
 e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
''' % (h.hexdigest()[:10], json.dumps(SIN_INTERNET))


def arma(destino):
    if destino.exists():
        shutil.rmtree(destino)
    shutil.copytree(FUENTE / 'copiar', destino)
    (destino / '.nojekyll').write_text('')
    (destino / 'index.html').write_text(juego('web'), 'utf8')
    (destino / 'el-impostor-sin-internet.html').write_text(juego('suelto'), 'utf8')
    (destino / 'manifest.webmanifest').write_text(manifiesto(), 'utf8')
    (destino / 'sw.js').write_text(trabajador(destino), 'utf8')


def archivos(carpeta):
    return {str(f.relative_to(carpeta)) for f in carpeta.rglob('*') if f.is_file()}


if __name__ == '__main__':
    if '--revisar' in sys.argv:
        with tempfile.TemporaryDirectory() as t:
            t = Path(t) / 'docs'
            arma(t)
            a, b = archivos(t), archivos(DOCS) if DOCS.exists() else set()
            mal = sorted((a ^ b) | {f for f in a & b if not filecmp.cmp(t / f, DOCS / f, shallow=False)})
        if mal:
            sys.exit('docs/ no corresponde a fuente/. Corre: python3 herramientas/construir.py\n  ' + '\n  '.join(mal[:12]))
        print('docs/ corresponde a fuente/.')
    else:
        arma(DOCS)
        print('Listo:', ', '.join(f'{f.name} {f.stat().st_size // 1024} KB' for f in sorted(DOCS.glob('*.*')) if f.suffix in ('.html', '.js', '.mp3', '.json')))
