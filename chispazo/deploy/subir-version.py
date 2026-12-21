#!/usr/bin/env python3
"""Sube el número de versión del juego en todos los enlaces internos (js/css/sw).

Así los móviles descargan los archivos nuevos aunque tengan guardados los antiguos.
Uso: python3 deploy/subir-version.py        (suma 1)
     python3 deploy/subir-version.py 7      (pone la versión 7)
"""
import pathlib, re, sys

PUB = pathlib.Path(__file__).resolve().parent.parent / 'public'
sw = (PUB / 'sw.js').read_text()
actual = int(re.search(r"chispazo-v(\d+)", sw).group(1))
nueva = int(sys.argv[1]) if len(sys.argv) > 1 else actual + 1
q = f'?v={nueva}'

def poner(ruta, patron, repl):
    p = PUB / ruta
    t = p.read_text()
    t2 = re.sub(patron, repl, t)
    if t2 != t:
        p.write_text(t2)

for js in (PUB / 'js').glob('*.js'):
    poner(js.relative_to(PUB), r"(from '\./[a-z0-9]+\.js)(\?v=\d+)?'", lambda m: f"{m.group(1)}{q}'")
    poner(js.relative_to(PUB), r"const V = '\?v=\d+'", f"const V = '{q}'")
poner('index.html', r'(href="css/estilo\.css)(\?v=\d+)?"', lambda m: f'{m.group(1)}{q}"')
poner('index.html', r'(src="js/app\.js)(\?v=\d+)?"', lambda m: f'{m.group(1)}{q}"')
poner('sw.js', r"chispazo-v\d+", f"chispazo-v{nueva}")
poner('sw.js', r"'((?:js|css)/[a-z0-9/.]+?\.(?:js|css))(\?v=\d+)?'", lambda m: f"'{m.group(1)}{q}'")
print(f'Versión {actual} -> {nueva}')
