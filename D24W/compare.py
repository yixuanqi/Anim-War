"""Package two offline versions from source. No instrumentation in the normal game."""
import base64
import gzip
import hashlib
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / 'D24TPS'


def load(folder, version):
    sys.path.insert(0, str(folder / 'game'))
    import buildsx
    read = buildsx.read

    def review(name):
        text = read(name)
        if name == 'sx-view.js' and version == 'new':
            text = text.replace('D2.4-TPS　·　西桥暮色', 'D2.4-W　·　狼兵与坡地')
        if name == 'sx-play.js':
            key = 'animwar.shuangxi.d24.tps.'
            assert text.count(key) == 1
            text = text.replace(key, "animwar.shuangxi.d24.wolf." + version + ".'+(window.frameElement.dataset.scene)+'.")
        if name == 'sx-input.js':
            seam = '/* SX QA SEAM */'
            assert text.count(seam) == 1
            # The fixed-camera viewer must not acquire pointer lock, pause the
            # simulation on blur, or save on exit. Interactive starts bind as usual.
            assert text.count('bindSX();panelSX') == 1
            text = text.replace('bindSX();panelSX', "if(['yard','story'].includes(window.frameElement.dataset.scene))bindSX();panelSX")
            script = (HERE / 'review/watch.js').read_text(encoding='utf8')
            text = text.replace(seam, script + '\nif(watchWolves())return;')
            text = text.replace("if(a==='new')beginSX(freshSX());",
                                "if(a==='new'){if(window.frameElement.dataset.scene==='yard')watchWolves();else beginSX(freshSX());}")
        return text

    buildsx.read = review
    return buildsx.candidate(bank=True).encode('utf8')


def package(stage):
    def encode(b):
        return base64.b64encode(b).decode('ascii')

    pages = {}
    for tag, folder in [('old', BASE), ('new', stage)]:
        data = subprocess.check_output([sys.executable, '-I', '-B', '-X', 'utf8', __file__, str(folder), tag])
        pages[tag] = encode(gzip.compress(data, compresslevel=7, mtime=0))
    text = (HERE / 'review/tps-compare.html').read_text(encoding='utf8')
    text = text.replace('@FIELD@', encode((HERE / 'review/field.jpg').read_bytes()))
    return text.replace('/*PACKED*/', json.dumps(pages, separators=(',', ':'))).encode('utf8')


def build(stage):
    output = package(stage)
    dest = HERE / 'dist'
    dest.mkdir(exist_ok=True)
    (dest / 'compare.html').write_bytes(output)
    print('compare', len(output), hashlib.sha256(output).hexdigest())


if __name__ == '__main__':
    sys.stdout.buffer.write(load(Path(sys.argv[1]), sys.argv[2]))
