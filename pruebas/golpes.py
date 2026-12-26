#!/usr/bin/env python3
"""Toques al azar: miles de botones en cualquier orden, revisando las reglas en cada pantalla (golpes.js).

    python3 pruebas/golpes.py            6 corridas de 1500 toques
    python3 pruebas/golpes.py 20 3000    20 corridas de 3000
"""
import json
import sys

from comun import RAIZ, fallas, navegador, ok, servidor, sync_playwright

# Reloj acelerado: cada lectura avanza un segundo, para no esperar las pausas del juego.
PRISA = """let k=0;performance.now=()=>k+=1000;window.__off=0;Object.defineProperty(Event.prototype,'timeStamp',{get(){return performance.now()}});const D=Date.now.bind(Date);Date.now=()=>D()+window.__off;
const T=window.setTimeout;window.setTimeout=(f,t,...a)=>{if(t===300){f();return 0}return T(f,t===2200?2:t,...a)};"""

if __name__ == '__main__':
    corridas, toques = (int(x) for x in (sys.argv[1:3] + ['6', '1500'][len(sys.argv) - 1:]))
    codigo = (RAIZ / 'pruebas/golpes.js').read_text('utf8')
    sv, URL = servidor()
    with sync_playwright() as p:
        b = navegador(p)
        for n in range(corridas):
            modo = '1' if n % 3 == 0 else ''
            c = b.new_context(viewport={'width': 360, 'height': 640}, reduced_motion='reduce')
            c.route('**/{three.min.js,sonidos.mp3}', lambda r: r.abort())
            g = c.new_page()
            errores = []
            g.on('pageerror', lambda e: errores.append(str(e)[:160]))
            g.on('console', lambda m: errores.append(m.text[:160]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
            g.add_init_script(PRISA)
            g.goto(URL, wait_until='domcontentloaded')
            g.wait_for_timeout(300)
            r = g.evaluate(f'{codigo.strip()}([{toques},{(n + 1) * 7919},{json.dumps(modo)}])')
            ok(not r['bad'] and not errores, f"corrida {n + 1}, {'contra tramposos' if modo else 'sencillo'}: {r['cnt']['rounds']} partidas {json.dumps(r['bad'][:3], ensure_ascii=False) if r['bad'] else ''} {errores[:2] or ''}")
            c.close()
    print('\n' + ('TODO BIEN' if not fallas else f'{len(fallas)} FALLAS'))
    sys.exit(bool(fallas))
