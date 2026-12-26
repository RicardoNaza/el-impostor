#!/usr/bin/env python3
"""Corre todas las pruebas y dice en una línea si se puede publicar.

    python3 pruebas/todo.py           todo (unos 13 minutos)
    python3 pruebas/todo.py rapido    lo indispensable (unos 6 minutos)
"""
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

AQUI = Path(__file__).resolve().parent
rapido = 'rapido' in sys.argv
# Por tandas: lo de una misma tanda corre a la vez. La parte 1 de los ataques va sola porque ya usa varios navegadores
# y las demás miden tiempos: con la máquina ahogada fallarían sin motivo.
TANDAS = [[('ataque.py', ['1', *(['rapido'] if rapido else [])])],
          [('ataque.py', [str(n) for n in range(2, 9)]), ('partida.py', [str(n) for n in range(1, 6)]), ('partida.py', [str(n) for n in range(6, 10)]), ('golpes.py', ['3', '800'] if rapido else [])]]


def corre(paso):
    nombre, args = paso
    t = time.time()
    try:
        r = subprocess.run([sys.executable, str(AQUI / nombre), *args], cwd=AQUI, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=1500)
        sale, mal = r.stdout, r.returncode
    except subprocess.TimeoutExpired as e:
        sale, mal = (e.stdout or b'').decode('utf8', 'replace') + '\nSE COLGÓ: el juego se quedó pensando para siempre en lo último que se probó.\n', 1
    print(f'===== {nombre} {" ".join(args)}\n{sale}({time.time() - t:.0f} s)\n', flush=True)
    return f'{nombre} {" ".join(args)}' if mal else ''


mal = []
for tanda in TANDAS:
    with ThreadPoolExecutor(len(tanda)) as e:
        mal += [x for x in e.map(corre, tanda) if x]
print('SE PUEDE PUBLICAR' if not mal else 'NO PUBLICAR. Fallaron: ' + ', '.join(mal))
sys.exit(bool(mal))
