"""Build P4.1-D1.5 using only checked-in sources and the Python standard library."""
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
PARTS = {
    '/*LICENSE*/': 'THREE-LICENSE.txt',
    '/*CLOSET*/': 'closet.css',
    '/*SURVIVAL_CSS*/': 'p2.css',
    '/*RANGE_CSS*/': 'rangehud.css',
    '/*ENDING_CSS*/': 'ending32.css',
    '/*ESCAPE_CSS*/': 'escape32.css',
    '<!--ESCAPE_HUD-->': 'escape32.html',
    '<!--ENDING_HUD-->': 'ending32.html',
    '/*FIELD_CSS*/': 'field31.css',
    '<!--FIELD_HUD-->': 'field31.html',
    '<!--WARDROBE-->': 'ui.html',
    '<!--PANELS-->': 'panels.html',
    '<!--RANGE_HUD-->': 'rangehud.html',
    '/*SCOPE33*/': 'scope33.css',
    '/*ATLAS33*/': 'atlas33.css',
    '/*CLIMATE34*/': 'climate34.css',
    '/*CRAFT33*/': 'fieldcraft33.css',
    '<!--ATLAS33-->': 'atlas33.html',
    '<!--CRAFT33-->': 'fieldcraft33.html',
    '/*RETURN35*/': 'return35.css',
    '<!--RETURN35-->': 'return35.html',
    '/*RIDGE_CSS*/': 'ridge41.css',
    '/*MAP414_CSS*/': 'map414.css',
    '<!--RIDGE_HUD-->': 'ridge41.html',
    '/*STUDIO351*/': 'studio351.css',
    '<!--STUDIO351-->': 'studio351.html',
    '/*THREE*/': 'three.js',
}


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def build():
    scripts = json.loads(read('sources.json'))
    if not scripts or len(set(scripts)) != len(scripts):
        raise SystemExit('Empty or duplicate entries in sources.json')
    inputs = ['play.html', *PARTS.values(), *scripts]
    missing = [name for name in inputs if not (ROOT / name).is_file()]
    if missing:
        raise SystemExit('Missing source files: ' + ', '.join(missing))

    # Each module uses the same script scope. Preserve order and LF on Windows.
    game = '\n'.join(read(name) for name in scripts)
    html = read('play.html')
    for token in [*PARTS, '/*GAME*/']:
        if html.count(token) != 1:
            raise SystemExit('Expected exactly one ' + token + ' in play.html')
    for token, filename in PARTS.items():
        payload = read(filename)
        html = html.replace(token, payload)
    html = html.replace('/*GAME*/', game)

    out = ROOT / 'dist' / 'index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(html.encode('utf-8'))
    (out.parent / 'ridge-build.json').write_text(json.dumps({'version':'P4.1-D1.5','size':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}),encoding='utf-8')
    (ROOT / 'testp3.cjs').write_bytes(game.encode('utf-8'))
    print(f'Built {out} ({out.stat().st_size} bytes, {len(scripts)} game scripts)')


if __name__ == '__main__':
    build()
