"""Build the standalone camp observatory from a byte-checked game source tree."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from make import HERE, ROOT, WORK, overlay, check_space

REVIEW = HERE / 'review'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def build():
    from make import destination
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--trial', default='')
    target = destination(parser.parse_args().trial)
    check_space()
    dest = target / 'dist'
    metadata = target / 'build.json'
    info = json.loads(metadata.read_text(encoding='utf8'))
    baseline = digest((dest / 'river.html').read_bytes())
    if info['hash'] != baseline:
        raise ValueError('Rebuild the R7 game before observing it')
    with tempfile.TemporaryDirectory(prefix='camp-observe-', dir=WORK) as work:
        overlay(Path(work))
        sys.path.insert(0, str(Path(work) / 'game'))
        import buildsx

        normal = buildsx.candidate(bank=True).replace('双溪河的第一夜 · 晒谷院', '归途 · 双溪河两岸 | D2.4-TPS')
        if digest(normal.encode()) != baseline:
            raise ValueError('Source tree changed after river.html was built')
        read = buildsx.read

        def asset(name):
            return (REVIEW / name).read_text(encoding='utf8')

        def watch(name):
            value = read(name)

            def swap(old, new):
                nonlocal value
                if value.count(old) != 1:
                    raise ValueError(f'Missing or ambiguous observation seam in {name}: {old}')
                value = value.replace(old, new)

            if name == 'play.html':
                start = value.index('<title>')
                stop = value.index('</title>', start)
                value = value[:start] + '<title>归途 · 双溪河驻地观察' + value[stop:]
            elif name == 'sx.html':
                value += '\n' + asset('watch.html')
            elif name == 'sx.css':
                rule = 'body>*:not(#field):not(#sx):not(#loading)'
                swap(rule, rule + ':not(#campWatch)')
                value += '\n' + asset('watch.css')
            elif name == 'sx-view.js':
                # Leave the normal camera and its pose-dependent queries alone.
                # Only the final paint uses our separate, stationary lens.
                swap(' const undo=r6NearActors();\n'
                     ' try{if(SX_GOODS)renderGoodsSX();else renderer.render(scene,camera)}\n'
                     ' finally{if(undo)undo()}', ' paintCamp7();')
                swap(' tpsPanelInput(which);', ' // No pointer lock or movement controls in the observatory.')
            elif name == 'sx-input.js':
                swap('function launchSX()', asset('watch.js') + '\nfunction launchSX()')
                swap("bindSX();panelSX('start');sxRender(.016);", 'mountCamp7();')
                start = value.index(' // Populate the fade program cache')
                end = value.index('\n}\nlaunchSX()', start)
                value = value[:start] + " $('#loading').hidden=true; /* MOTION ENTRY */" + value[end:]
            if name in ('sx-input.js', 'sx-play.js'):
                # buildsx already encloses the script in an in-memory storage scope.
                value = value.replace('window.localStorage', 'localStorage')
                value = value.replace('animwar.shuangxi.d24.r71.', 'animwar.shuangxi.d24.watch71.')
            return value

        buildsx.read = watch
        page = buildsx.candidate(bank=True)
        if 'window.localStorage' in page or 'animwar.shuangxi.d24.r71.' in page or 'window.watch7' not in page:
            raise ValueError('Unexpected storage or missing observation controls')
    if digest((dest / 'river.html').read_bytes()) != baseline:
        raise ValueError('Game changed during build')
    data = page.encode()
    (dest / 'camp.html').write_bytes(data)
    info['observe'] = digest(data)
    metadata.write_bytes((json.dumps(info, indent=2) + '\n').encode())
    print('camp.html', info['observe'])


if __name__ == '__main__':
    build()
