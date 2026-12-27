"""Assemble the P3.0 development sources into one offline HTML file."""
from pathlib import Path as P

files='toon pack rifle hat satchel rabbit pose3 armory closet3 flora mill houses world village air controls3 survival3 gestures daylight room camps3 journey3 itemicons menus3 rangeprops shotfx marksman combat3 travel3'
root = P(__file__).resolve().parent
inputs = [f + '.js' for f in files.split()] + [
    'ui.html', 'closet.css', 'play.html', 'panels.html', 'rangehud.html',
    'p2.css', 'rangehud.css', 'three.js', 'template',
]


def read(name):
    return (root / name).read_text(encoding='utf-8')


def build():
    missing = [s for s in inputs if not (root / s).is_file()]
    if missing:
        raise SystemExit('Missing source files: ' + ', '.join(missing)
                         + '\nFor an existing P3.0 release, run node p3-release.cjs instead.')
    js = '\n'.join(read(f+'.js') for f in files.split())
    ui = read('ui.html').split('\n', 1)[1].replace(
        '<div id="sizes" aria-label="身形"></div>', '')
    css = read('closet.css').replace('#fold,#wardrobe','#wardrobe').replace('#fold{','#offold{')
    html = (read('play.html')
            .replace('归途 · 麦田里的第一夜 P2','归途 · 麦田靶场 P3.0')
            .replace('归途 · 麦田里的第一夜','归途 · 麦田靶场')
            .replace('<!--WARDROBE-->', ui+read('panels.html')+read('rangehud.html'))
            .replace('/*CLOSET*/',css)
            .replace('</style>',read('p2.css')+read('rangehud.css')+'\n</style>')
            .replace('/*THREE*/',read('three.js'))
            .replace('/*GAME*/',js))
    license_text = read('template').split('<!--\nThree.js')[1].split('-->')[0]
    html = html.replace('<head>','<head><!--\nThree.js'+license_text+'-->')
    if js not in html or read('three.js') not in html:
        raise SystemExit('Unexpected play.html structure')
    (root / 'dist').mkdir(exist_ok=True)
    (root / 'testp3.cjs').write_bytes(js.encode('utf-8'))
    out = root / 'dist' / 'index.html'
    out.write_bytes(html.encode('utf-8'))
    print(out)


if __name__ == '__main__':
    build()
