#!/usr/bin/env python3
"""Vuelve a sacar los personajes 3D del juego: fuente/copiar/modelos.json.

    python3 herramientas/modelos/ligero.py
    python3 herramientas/modelos/ligero.py --fino otro.json     con muchos triángulos, para íconos y portada

Solo hace falta si se cambia la forma de la gallina o del zorro (gallina.py, zorro.py). Pide gcc y los paquetes
numpy, scipy, scikit-image, pymeshlab y potpourri3d. El juego no los necesita: ya trae el resultado.
Los cuerpos se modelan finos y se aligeran cuidando lo que se nota (cara, cresta, orillas de color, cuello) y se guarda en números chicos.
"""
import base64
import json
import sys
from pathlib import Path

import numpy as np
import pymeshlab as ml
from scipy.spatial import cKDTree

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import gallina as G  # noqa: E402
import zorro as Z  # noqa: E402

FINO = '--fino' in sys.argv
SALE = Path(sys.argv[-1]) if FINO else AQUI.parents[1] / 'fuente' / 'copiar' / 'modelos.json'
N = lambda ligera, fina: fina if FINO else ligera
TOPE = .12  # hasta dónde se guarda la distancia a cada color


def aligera(m, v, t, meta, peso=None):
    """Quita triángulos donde no se notan, regresa los puntos a la superficie y saca ahí la normal exacta."""
    peso = np.ones(len(v)) if peso is None else peso
    s = ml.MeshSet()
    s.add_mesh(ml.Mesh(v.astype(np.float64), t.astype(np.int32), v_scalar_array=peso.astype(np.float64)))
    s.meshing_decimation_quadric_edge_collapse(targetfacenum=meta, qualitythr=.45, preservenormal=True, optimalplacement=True, planarquadric=True, planarweight=.002, qualityweight=True)
    w, f = s.current_mesh().vertex_matrix().copy(), s.current_mesh().face_matrix().astype(np.int64)
    for _ in range(3):
        w = w - np.clip(m.d(w), -.02, .02)[:, None] * m.grad(w) * .8
    n = m.grad(w)
    c = np.cross(w[f[:, 1]] - w[f[:, 0]], w[f[:, 2]] - w[f[:, 0]])
    if (c * n[f].mean(1)).sum() < 0:
        f = f[:, [0, 2, 1]]
        c = -c
    print(f'   {len(t)} -> {len(f)} triángulos, {len(w)} puntos, volteados {int(((c * n[f].mean(1)).sum(1) < 0).sum())}')
    return w, f, n


def ordena(v, t):
    """Acomoda triángulos vecinos juntos y los puntos en el orden en que se usan: pesa menos comprimido y dibuja más rápido."""
    de = [[] for _ in range(len(v))]
    for i, f in enumerate(t):
        for a in f:
            de[a].append(i)
    listo, orden = np.zeros(len(t), bool), []
    for i0 in range(len(t)):
        pila = [i0]
        while pila:
            i = pila.pop()
            if listo[i]:
                continue
            listo[i] = True
            orden.append(i)
            pila += [k for a in t[i] for k in de[a] if not listo[k]]
    t = t[orden]
    nuevo, uso = -np.ones(len(v), int), []
    for a in t.ravel():
        if nuevo[a] < 0:
            nuevo[a] = len(uso)
            uso.append(a)
    return np.array(uso), nuevo[t]


def guarda(v, t, n, D=None, ao=None, F=None, h=None):
    """p posición, n normal, d distancias a cada color, a sombra propia, f plumas (fila y vuelta), h huesos y pesos, i triángulos."""
    u, t = ordena(v, t)
    v, n = v[u], n[u]
    lo, e = v.min(0), (v.max(0) - v.min(0)).max() / 65534
    q = np.round((v - lo) / e).astype(np.int64)
    dif = lambda x, k: (np.diff(x, axis=0, prepend=0) + 2**(k - 1)) % 2**k - 2**(k - 1)
    b = [('p', dif(q, 16).astype('<i2').T), ('n', np.round(n * 127).astype(np.int8).T)]
    if D is not None:
        X = np.stack([D[c] for c in 'ncorb'], 1)[u]
        X = np.clip(X - X.min(1, keepdims=True), 0, TOPE)
        b.append(('d', np.round(X / TOPE * 255).astype(np.uint8).T))
    if ao is not None:
        b.append(('a', np.round(np.clip(ao[u], 0, 1) * 255).astype(np.uint8)))
    if F is not None:
        b.append(('f', np.round(np.stack([np.clip(F[0][u], -8, 24) * 1000, F[1][u] / np.pi * 32767])).astype('<i2')))
    if h is not None:
        o, w = h[0][u], np.round(h[1][u] * 255).astype(np.int64)
        w[:, 0] += 255 - w.sum(1)
        b.append(('h', np.vstack([o.astype(np.uint8).T, w.astype(np.uint8).T])))
    b.append(('i', dif(t.astype(np.int64).ravel()[:, None], 16).astype('<i2')))
    j = {'v': len(v), 't': len(t), 'o': [round(float(x), 5) for x in lo], 'e': float(f'{e:.6g}')}
    for k, a in b:
        j[k] = base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
    return j


def colores_de(m, v):
    d = m.cada(v)
    D = {c: np.full(len(v), 9.) for c in 'ncorb'}
    for i, q in enumerate(m.P):
        if q['op'] == 0:
            D[q['col']] = np.minimum(D[q['col']], d[:, i])
    return D


def orillas(D, a=.03):
    X = np.sort(np.stack(list(D.values()), 1), 1)
    return np.exp(-((X[:, 1] - X[:, 0]) / a)**2)


def gallina():
    J = {}
    m = G.ojos(G.cresta(G.barbas(G.pico(G.cabeza(G.cuerpo(G.Modelo()))))))
    base = G.Modelo()
    base.P = [q for q in m.P if q['op'] == 0]
    v, t, n = G.una_pieza(*m.malla((-.68, .24, -1.0), (.68, 2.42, 1.02), .0105, .0165))
    q, th, _ = G.corriente(v, t.astype(np.int64))
    cara = np.exp(-(np.maximum(0, 1.66 - v[:, 1]) / .05)**2)
    cuello = np.exp(-((v[:, 1] - 1.38) / .22)**2) * (v[:, 2] > -.1)
    w, f, n2 = aligera(m, v, t, N(2700, 40000), 1 + 5 * orillas(G.colores(m, v, base)) * cara + 2.2 * cara + 1.6 * cuello)
    k, i = cKDTree(v).query(w, k=3)
    g = 1 / (k + 1e-5)
    g /= g.sum(1, keepdims=True)
    F = ((q[i] * g).sum(1), np.arctan2((np.sin(th)[i] * g).sum(1), (np.cos(th)[i] * g).sum(1)))
    J['cuerpo'] = guarda(w, f, n2, G.colores(m, w, base), m.ao(w, n2), F, G.pesos(m, w))
    a, b, _ = G.quijada()
    w, f, n2 = a.malla(G.h(-.12, -.24, .06), G.h(.12, -.03, .47), .005, N(.030, .011))  # completa: lo de arriba queda dentro del pico
    D = {x: np.full(len(w), 9.) for x in 'ncorb'}
    D['b'], D['o'] = np.zeros(len(w)), b.d(w) - .012
    J['quijada'] = guarda(w, f, n2, D)
    a = G.pata()
    v, t, n = a.malla((.0, -.03, -.24), (.40, .44, .36), .0055, .0115)
    w, f, n2 = aligera(a, v, t, N(300, 3000), 1 + 2 * orillas(colores_de(a, v), .012))
    J['pata'] = guarda(w, f, n2, colores_de(a, w), a.ao(w, n2, (.02, .05)))
    a = G.ala()
    w, f, n2 = a.malla((-.2, -.32, -.12), (.60, .28, .12), .007, N(.080, .025))
    J['ala'] = guarda(w, f, n2)
    J['rig'] = {'hu': G.HU, 'ojo': [*(G.OJ - G.HC).round(4).tolist(), G.AZ, G.RO, G.KY], **{k: x.round(4).tolist() for k, x in dict(HC=G.HC, HOM=G.HOM, CAD=G.CAD, TOB=G.TOB, PIE=G.PIE).items()}}
    return J


def zorro():
    J, h, HC = {}, Z.h, Z.HC
    m = Z.ojos(Z.brazos(Z.cuerpo(Z.cabeza(Z.Modelo()))))
    base = Z.Modelo()
    base.P = [q for q in m.P if q['op'] == 0]
    v, t, n = m.malla((-.62, -.03, -.56), (.62, 2.22, 1.18), .0095, .0135)
    cabeza = np.exp(-(np.maximum(0, 1.16 - v[:, 1]) / .05)**2)
    s = (v * np.where(v[:, :1] < 0, [-1, 1, 1], [1, 1, 1]) - Z.S0) @ Z.D0
    codo = np.exp(-((s - Z.SE) / .10)**2) + np.exp(-((s - Z.SW) / .07)**2)
    w, f, n2 = aligera(m, v, t, N(5600, 60000), 1 + 4 * orillas(Z.colores(m, v, base), .02) + 1.2 * cabeza + 1.6 * codo * (m.cada(v)[:, [i for i, q in enumerate(m.P) if q['g'] == 'bra']].min(1) < .01))
    J['cuerpo'] = guarda(w, f, n2, Z.colores(m, w, base), m.ao(w, n2), None, Z.pesos(m, w))
    a, b, c = Z.mandibula()
    w, f, n2 = G.una_pieza(*c.malla(h(-.17, -.36, .03), h(.17, -.08, .60), .006, N(.038, .010)))
    D = {x: np.full(len(w), 9.) for x in 'ncorb'}
    D['c'], D['b'] = np.zeros(len(w)), b.d(w) - .0125
    J['mand'] = guarda(w, f, n2, D)
    for nombre, lado in (('nariz', N(.025, .009)), ('ceja', N(.022, .009)), ('guante', N(.042, .013))):
        a, caja, paso, _ = Z.suelta(nombre)
        J[nombre] = guarda(*a.malla(*caja, paso, lado))
    J['rig'] = {'hu': Z.HU, 'sb': Z.SB, 'to': Z.TO, 'com': Z.COM.tolist(), 'SE': Z.SE, 'SW': Z.SW, 'ore': [(q - HC).round(4).tolist() for q in Z.ORE], 'ojo': [*(Z.OJ - HC).round(4).tolist(), 0, Z.RO, Z.KY],
                'hilo': np.round(Z.hilo(base), 4)[::N(3, 1)].tolist(), 'frente': Z.frente(base).round(4)[::N(2, 1)].tolist(), **{k: x.round(5).tolist() for k, x in dict(S0=Z.S0, D0=Z.D0, X0=Z.X0, B0=Z.B0).items()}}
    return J


if __name__ == '__main__':
    todo = {'gallina': gallina(), 'zorro': zorro(), **({'fino': 1} if FINO else {})}
    SALE.write_text(json.dumps(todo, separators=(',', ':')) + '\n', 'utf8')
    import gzip
    print({a: {k: len(json.dumps(x)) // 1024 for k, x in b.items()} for a, b in todo.items() if a != 'fino'}, SALE.stat().st_size // 1024, 'KB; comprimido', len(gzip.compress(SALE.read_bytes())) // 1024, 'KB')
