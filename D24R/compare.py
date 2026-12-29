"""Build the offline W/R comparison from unmodified source overlays."""
import base64
import gzip
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
sys.path.insert(0, str(HERE))
from make import overlay

def instrument(src, version):
    sys.path.insert(0, str(src / 'game'))
    import buildsx
    normal = buildsx.candidate(bank=True).replace('双溪河的第一夜 · 晒谷院', '归途 · 双溪河两岸 | D2.4-TPS')
    digest = hashlib.sha256(normal.encode()).hexdigest()
    if version == 'W':
        assert digest == 'ce75d205967f62fcf82576d24af0e38648769877926d7ea08d5c39f9b58e75bf'
    else:
        assert digest == hashlib.sha256((HERE/'dist/river.html').read_bytes()).hexdigest(), 'Rebuild D24R first'
    print(version, 'unmodified', digest, file=sys.stderr)
    read = buildsx.read

    def review(name):
        value = read(name)
        def sub(before, after, count=1):
            nonlocal value
            assert value.count(before) == count, (name, before)
            value = value.replace(before, after)
        if name == 'sx-play.js':
            sub('animwar.shuangxi.d24.tps.',
                "animwar.shuangxi.d24.qr5."+version+".'+window.frameElement.dataset.scene+'.")
        if name == 'river24.js':
            sub("['#shore','#ford'].includes(location.hash)?location.hash.slice(1):'chapter'",
                "window.frameElement.dataset.bank")
        if name == 'travel24.js':
            # about:srcdoc cannot reload into a different chapter itself.
            sub("location.replace(location.href.split('#')[0]+'#'+id);location.reload()",
                "window.frameElement.openChapter(id)")
        if name == 'tps-input.js':
            # A switch can still carry the click's browser activation. Never lock
            # until the player actually clicks in the newly displayed scene.
            sub("else if(navigator.userActivation?.isActive!==false)tpsTakeMouse()",
                "else if(!abPreparing&&navigator.userActivation?.isActive!==false)tpsTakeMouse()")
        if name == 'sx-input.js':
            sub("if(!sxPage)panelSX('pause');sxDrag=null", "if(!sxPage&&!abHeld)panelSX('pause');sxDrag=null")
            sub("document.hidden&&!sxPage", "document.hidden&&!sxPage&&!abHeld")
            sub("if(a==='new')beginSX(freshSX());", "if(a==='new')abNew();")
            sub("bindSX();panelSX", "abBind();bindSX();panelSX")
            sub('requestAnimationFrame(frameSX)', 'requestAnimationFrame(abFrame)', 2)
            sub('/* SX QA SEAM */', 'abReady();')
            sub('function launchSX()', (REVIEW/'switch.js').read_text(encoding='utf8')+'\nfunction launchSX()')
        return value
    buildsx.read = review
    page = buildsx.candidate(bank=True)
    assert 'animwar.shuangxi.d24.tps.' not in page
    assert page.count('animwar.shuangxi.d24.qr5.'+version+'.') == 1
    return page.encode()

def encode(payload):
    return base64.b64encode(payload).decode('ascii')

def build():
    for drive, gb in [(HERE,5), (Path(tempfile.gettempdir()),3)]:
        if shutil.disk_usage(drive).free < gb*1024**3:
            raise OSError('Low disk space '+str(drive))
    pages = {}
    for version in ('W','R'):
        with tempfile.TemporaryDirectory(prefix='qr-ab-',dir=REVIEW) as work:
            overlay(Path(work),version=='R')
            data = subprocess.check_output([sys.executable, '-I', '-B', '-X', 'utf8', __file__, work, version])
            pages[version] = encode(gzip.compress(data, compresslevel=7, mtime=0))
    layout = (REVIEW/'index.html').read_text(encoding='utf8')
    field = (HERE.parent/'D24W/review/field.jpg').read_bytes()
    data = layout.replace('@FIELD@',encode(field)).replace('/*PACKED*/',json.dumps(pages,separators=(',',':'))).encode()
    (HERE/'dist/compare.html').write_bytes(data)
    print('compare',len(data),hashlib.sha256(data).hexdigest())

if __name__ == '__main__':
    if len(sys.argv)==1:
        build()
    else:
        sys.stdout.buffer.write(instrument(Path(sys.argv[1]),sys.argv[2]))
