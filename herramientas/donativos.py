#!/usr/bin/env python3
"""Ver o cambiar los datos para donar (fuente/donativos.txt).

    python3 herramientas/donativos.py
    python3 herramientas/donativos.py --nombre "..." --banco "..." --clabe 000000000000000000 --codigo 0000000000000000
    python3 herramientas/donativos.py --quitar

Van codificados para que los robots que juntan números de cuenta no los lean de paso. No es un secreto: cualquiera los ve en la página.
Solo se cambian si Ricardo lo pide directamente. Después hay que construir, revisar la página y poner la huella nueva en
pruebas/donativos.sha256: si no, la prueba se queja a propósito, para que nadie cambie la cuenta sin que se note.
"""
import argparse
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

ARCHIVO = Path(__file__).resolve().parents[1] / 'fuente' / 'donativos.txt'


def clabe_bien(c):
    """El último dígito de una CLABE se calcula con los otros 17: así se detecta un dedazo."""
    suma = sum(int(a) * b % 10 for a, b in zip(c[:17], [3, 7, 1] * 6)) if c.isdigit() else 0
    return len(c) == 18 and c.isdigit() and (10 - suma % 10) % 10 == int(c[17])


def lista(t=None):
    """[nombre, banco, CLABE, código]. Truena si el archivo trae otra cosa: se pega tal cual en la página y no debe llevar código."""
    t = (ARCHIVO.read_text('utf8') if ARCHIVO.exists() else '').strip() if t is None else t.strip()
    if not t:
        return []
    assert re.fullmatch(r'[A-Za-z0-9+/]+={0,2}', t), 'donativos.txt no es lo que guarda donativos.py'
    d = json.loads(base64.b64decode(t, validate=True))
    assert len(d) == 4 and all(isinstance(x, str) for x in d) and clabe_bien(d[2]) and re.fullmatch(r'(\d{16})?', d[3]), 'donativos.txt trae datos mal formados'
    assert all(re.fullmatch(r'[\w (),.-]{1,60}', x) for x in d[:2]), 'el nombre o el banco traen signos raros'
    return d


def huella(t=None):
    """Lo que se compara con pruebas/donativos.sha256: cambia si cambia cualquier letra o número."""
    return hashlib.sha256(json.dumps(lista(t), ensure_ascii=False).encode()).hexdigest()


def datos():
    return dict(zip(('nombre', 'banco', 'clabe', 'codigo'), lista()))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description='Datos para donar')
    for k in ('nombre', 'banco', 'clabe', 'codigo'):
        p.add_argument('--' + k)
    p.add_argument('--quitar', action='store_true')
    a = p.parse_args()
    d = datos()
    if a.quitar:
        ARCHIVO.write_text('')
        sys.exit('Listo: el apartado para donar ya no sale. Falta construir.')
    nuevos = {k: ''.join(v.split()) if k in ('clabe', 'codigo') else v.strip() for k, v in vars(a).items() if k != 'quitar' and v is not None}
    if nuevos:
        d = {'nombre': '', 'banco': '', 'clabe': '', 'codigo': '', **d, **nuevos}
        if not clabe_bien(d['clabe']):
            sys.exit('La CLABE está mal escrita: son 18 números y el último no cuadra.')
        if d['codigo'] and not (d['codigo'].isdigit() and len(d['codigo']) == 16):
            sys.exit('El código para tiendas son 16 números.')
        ARCHIVO.write_text(base64.b64encode(json.dumps([d['nombre'], d['banco'], d['clabe'], d['codigo']], ensure_ascii=False).encode()).decode() + '\n')
        print('Guardado. Ahora: python3 herramientas/construir.py\nHuella nueva para pruebas/donativos.sha256, solo si Ricardo pidió el cambio:', huella())
    print(json.dumps(d, ensure_ascii=False, indent=1) if d else 'No hay datos para donar.')
