#!/usr/bin/env python3
"""Partidas completas: que el juego siga las reglas que pidió Ricardo, que se instale y que funcione sin internet.

    python3 pruebas/partida.py          todo
    python3 pruebas/partida.py 3 7      solo esas partes
"""
import sys

from comun import DOCS, adelanta, desborde, estado, fallas, navegador, ok, pagina, partida, pon_nombres, reloj, reparte, senala, servidor, sync_playwright, texto, toca


def arranca(g, limite=True, impostores=1):
    pon_nombres(g)
    if impostores > 1:
        g.click(f'[data-a=imp][data-v="{impostores}"]')
    if not limite:
        g.click('[data-a=lim][data-v=""]')
    toca(g, '#go')
    reparte(g)
    toca(g, '[data-a=begin]')
    g.wait_for_timeout(300)
    p = estado(g)['g']
    return p['imps'], [i for i in p['order'] if i not in p['imps']]


def completas(b):
    print('\n1. Dos partidas seguidas y marcador final')
    g = pagina(b, URL)
    pon_nombres(g)
    malo = partida(g, True)
    s = estado(g)
    ok(s['g']['won'] and all(p['p'] == (0 if p['id'] == malo else 1) for p in s['players']), 'si lo atrapan, 1 punto a cada inocente')
    antes = {p['id']: p['p'] for p in s['players']}
    malo = partida(g, False, '[data-a=start]')
    s = estado(g)
    ok(not s['g']['won'] and all(p['p'] - antes[p['id']] == (2 if p['id'] == malo else 0) for p in s['players']), 'si se rinden, 2 puntos al impostor y los puntos se suman')
    toca(g, '[data-a=cerrar]')
    g.wait_for_timeout(500)
    ok(s['v'] == 'end' and 'Quien más engañó' in texto(g), 'Terminar partida enseña el marcador final')
    toca(g, '[data-a=menu]')
    g.wait_for_timeout(300)
    s = estado(g)
    ok(s['v'] == 'setup' and not any(p['p'] for p in s['players']) and s['players'][0]['n'] == 'Ana', 'volver al menú deja los puntos en cero y conserva los nombres')
    ok(not g.errores, f'sin errores {g.errores[:2] or ""}')
    g.context.close()


def un_reloj(b):
    print('\n2. Un solo reloj para toda la partida')
    g = pagina(b, URL)
    im, inn = arranca(g)
    ok(reloj(g) in (299, 300), 'arranca en 5:00')
    adelanta(g, 60)
    toca(g, '[data-a=tovote]')
    a = reloj(g)
    adelanta(g, 100)
    ok(reloj(g) == a, 'se pausa al votar')
    senala(g, inn[1])
    c = reloj(g)
    ok(a - 2 <= c <= a, 'si fallan, sigue donde se quedó')
    toca(g, '[data-a=lap]')
    adelanta(g, 400)
    ok(g.locator('[data-a=more],[data-a=lap]').count() == 0, 'al llegar a cero ya no hay otra vuelta ni más minutos')
    toca(g, '[data-a=tovote]')
    ok(g.locator('[data-a=empate]').count() == 0, 'queda una última votación')
    senala(g, inn[2])
    toca(g, '[data-a=nomore]')
    s = estado(g)['g']
    ok(s['why'] == 'time' and not s['won'], 'si fallan la última, gana el impostor')
    g.context.close()
    g = pagina(b, URL)
    im, inn = arranca(g)
    adelanta(g, 301)
    toca(g, '[data-a=tovote]')
    senala(g, im[0])
    toca(g, '[data-a=win]')
    ok(estado(g)['g']['won'], 'si le atinan en la última, ganan los inocentes')
    g.context.close()


def votaciones(b):
    print('\n3. Votaciones con y sin límite')
    g = pagina(b, URL)
    im, inn = arranca(g)
    for k in range(3):
        toca(g, '[data-a=tovote]')
        senala(g, inn[k])
        if k < 2:
            toca(g, '[data-a=lap]')
    toca(g, '[data-a=nomore]')
    ok(estado(g)['g']['why'] == 'votes', 'tres fallas y gana el impostor')
    g.context.close()
    g = pagina(b, URL)
    im, inn = arranca(g, limite=False)
    for k in range(5):
        toca(g, '[data-a=tovote]')
        senala(g, inn[k])
        if k < 4:
            toca(g, '[data-a=lap]')
    toca(g, '[data-a=nomore]')
    ok(estado(g)['g']['why'] == 'todos', 'sin límite se puede votar hasta por todos')
    g.context.close()


def empate(b):
    print('\n4. Voto secreto con empate')
    g = pagina(b, URL)
    pon_nombres(g)
    g.click('[data-a=lock][data-v="1"]')
    toca(g, '#go')
    reparte(g, candado=True)
    toca(g, '[data-a=begin]')
    p = estado(g)['g']
    o, inn = p['order'], [i for i in p['order'] if i not in p['imps']]
    x, y = inn[1], inn[2]
    plan = {i: (x if n % 2 else y) for n, i in enumerate(i for i in o if i not in (x, y))}
    plan[x], plan[y] = y, x

    def votan():
        for _ in range(len(estado(g)['g']['vs'])):
            s = estado(g)
            q = s['g']
            i = q['vs'][q['vi']]
            for f in next(j for j in s['players'] if j['id'] == i)['k']:
                toca(g, f'[data-a=fig][data-v="{f}"]')
            toca(g, f'[data-a=pick][data-v="{plan[i]}"]')
            toca(g, '[data-a=cast]')
        toca(g, '[data-a=open]')

    toca(g, '[data-a=tovote]')
    votan()
    ok(g.locator('[data-a=tiebreak]').count() == 1 and g.locator('[data-a=empate]').count() == 1, 'ofrece desempate o seguir en empate')
    toca(g, '[data-a=empate]')
    s = estado(g)
    ok(s['v'] == 'talk' and s['g']['tried'] == 0, 'seguir en empate da otra vuelta y no gasta votación')
    ok(not g.errores, f'sin errores {g.errores[:2] or ""}')
    g.context.close()


def primero(b):
    print('\n5. El impostor nunca recibe primero el celular ni empieza las pistas')
    c = b.new_context(viewport={'width': 360, 'height': 640})
    c.route('**/*.{js,json,mp3,png,woff2,webmanifest}', lambda r: r.abort())
    c.add_init_script('localStorage.clear()')
    g = c.new_page()
    malas = 0
    for _ in range(25):
        g.goto(URL, wait_until='domcontentloaded')
        toca(g, '#go')
        g.wait_for_timeout(150)
        p = estado(g)['g']
        malas += p['order'][0] in p['imps']
    ok(not malas, '25 repartos')
    g.context.close()


def a_medias(b):
    print('\n6. Si se cierra a media partida, sigue donde iba')
    g = pagina(b, URL)
    im, inn = arranca(g)
    adelanta(g, 45)
    a = reloj(g)
    toca(g, '[data-a=tovote]')
    g.reload(wait_until='load')
    g.wait_for_timeout(500)
    s = estado(g)
    ok(s['v'] == 'point' and s['g']['w'] and abs(reloj(g) - a) <= 2, 'misma pantalla, misma palabra y mismo reloj')
    toca(g, '[data-a=back]')
    ok(estado(g)['v'] == 'talk', 'y se puede seguir jugando')
    g.context.close()


def sin_internet(b3):
    print('\n7. Instalada y sin internet')
    g = pagina(b3, URL, tres_d=True, espera=300)
    c = g.context
    g.evaluate('navigator.serviceWorker.ready.then(()=>1)')
    g.wait_for_timeout(4500)
    cd = c.new_cdp_session(g)
    falta = [e['errorId'] for e in cd.send('Page.getInstallabilityErrors').get('installabilityErrors') if e['errorId'] != 'in-incognito']  # la prueba corre en modo incógnito
    ok(not cd.send('Page.getAppManifest').get('errors') and not falta, f'el navegador la acepta como app {falta or ""}')
    ok(not g.errores, f'nada bloqueado por las reglas de seguridad, con 3D y sonidos {g.errores[:2] or ""}')
    c.set_offline(True)
    g.close()
    g = c.new_page()
    g.errores = []
    g.on('pageerror', lambda e: g.errores.append(str(e)[:160]))
    g.goto(URL + '?algo=1', wait_until='load')
    g.wait_for_timeout(5000)
    e = g.evaluate("({red:navigator.onLine,sonidos:SFX.listo,tresD:!!G3.on,letras:[...document.fonts].filter(f=>f.status==='loaded').length})")
    ok(e == {'red': False, 'sonidos': True, 'tresD': True, 'letras': 3}, f'abre de cero sin internet: {e}')
    pon_nombres(g)
    partida(g, True)
    ok(estado(g)['g']['won'] and not g.errores, 'y se juega una partida completa')
    c.close()


def archivo(b3):
    print('\n8. El archivo suelto')
    c = b3.new_context(viewport={'width': 360, 'height': 640}, offline=True)
    g = c.new_page()
    g.errores, red = [], []
    g.on('pageerror', lambda e: g.errores.append(str(e)[:160]))
    g.on('console', lambda m: g.errores.append(m.text[:200]) if m.type == 'error' else None)
    g.on('request', lambda q: red.append(q.url) if q.url.startswith('http') else None)
    g.goto((DOCS / 'el-impostor-sin-internet.html').as_uri(), wait_until='load')
    g.wait_for_timeout(4500)
    e = g.evaluate("({sonidos:SFX.listo,tresD:!!G3.on,letras:[...document.fonts].filter(f=>f.status==='loaded').length})")
    ok(e == {'sonidos': True, 'tresD': True, 'letras': 3}, f'trae todo adentro: {e}')
    pon_nombres(g)
    partida(g, False)
    ok(not red and not g.errores, f'una partida completa sin pedir nada a internet {g.errores[:2] or ""}')
    c.close()


def tamanos(b):
    print('\n9. Que quepa en pantallas chicas')
    for w, modo in ((320, 'light'), (320, 'dark'), (390, 'light')):
        g = pagina(b, URL, w=w, h=600, color_scheme=modo)
        d = [desborde(g)]
        if g.locator('.dona').count():
            g.locator('.dona summary').click()
            g.wait_for_timeout(200)
            d.append(desborde(g))
        g.evaluate('scrollTo(0,0)')
        pon_nombres(g, ['WWWWWWWWWWWWWWWWWW'] * 6)
        d.append(desborde(g))
        partida(g, False)
        d.append(desborde(g))
        toca(g, '[data-a=cerrar]')
        g.wait_for_timeout(500)
        d.append(desborde(g))
        ok(not any(x > 0 for x in d) and not g.errores, f'{w} px, {"claro" if modo == "light" else "oscuro"}')
        g.context.close()


def personajes(b3):
    print('\n10. Los personajes 3D')
    for que, sirve in (('no llegan', lambda r: r.abort()), ('llegan rotas', lambda r: r.fulfill(json={'gallina': {}, 'zorro': {}}))):
        c = b3.new_context(viewport={'width': 360, 'height': 640}, service_workers='block')
        c.route('**/modelos.json', sirve)
        g = c.new_page()
        g.errores = []
        g.on('pageerror', lambda e: g.errores.append(str(e)[:160]))
        g.goto(URL, wait_until='load')
        g.wait_for_timeout(1500)
        plano = g.locator('#scene .flat').first.is_visible()
        pon_nombres(g)
        partida(g, True)
        ok(plano and estado(g)['g']['won'] and not g.errores, f'si las formas {que}, se juega con los dibujos planos {g.errores[:2] or ""}')
        c.close()
    g = pagina(b3, URL, tres_d=True, espera=4000)
    e = g.evaluate('''()=>{const n=(k,t)=>{G3.frame('coop',k,0,t,300,140);return G3.info().triangulos},r=[];
        for(const k of['prisa','fin','win']){G3.enter=false;n('',1);const a=n(k,4);G3.enter=true;n('',.5);r.push([k,a,n(k,4)])}G3.enter=false;return{r,portada:n('',1)}}''')
    ok(all(a == d for _, a, d in e['r']), f'el zorro sale aunque el reloj corte la entrada de los personajes {e["r"]}')
    ok(e['portada'] < 45000, f'la portada no se hizo pesada para los celulares: {e["portada"]} triángulos')
    ok(not g.errores, f'sin errores {g.errores[:2] or ""}')
    g.context.close()


if __name__ == '__main__':
    sv, URL = servidor()
    with sync_playwright() as p:
        b, b3 = navegador(p), navegador(p, tres_d=True)
        partes = [(completas, b), (un_reloj, b), (votaciones, b), (empate, b), (primero, b), (a_medias, b), (sin_internet, b3), (archivo, b3), (tamanos, b), (personajes, b3)]
        for n in [int(x) for x in sys.argv[1:] if x.isdigit()] or range(1, len(partes) + 1):
            f, nav = partes[n - 1]
            f(nav)
    print('\n' + ('TODO BIEN' if not fallas else f'{len(fallas)} FALLAS:\n  ' + '\n  '.join(fallas)))
    sys.exit(bool(fallas))
