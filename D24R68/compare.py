"""Build R6.5/R6.8 and R/R6.8 from verified overlays. Only the comparison copies receive a bridge."""
import base64
import gzip
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
sys.path.insert(0, str(HERE))
from make import A_SHA, PREVIOUS_SHA, ROOT, WORK, overlay, check_space

def instrument(src, version):
    sys.path.insert(0, str(src / 'game'))
    import buildsx
    normal = buildsx.candidate(bank=True).replace('双溪河的第一夜 · 晒谷院', '归途 · 双溪河两岸 | D2.4-TPS')
    digest = hashlib.sha256(normal.encode()).hexdigest()
    if version not in ('R', 'R65', 'R6'):
        raise ValueError(version)
    expected = A_SHA if version == 'R' else PREVIOUS_SHA if version == 'R65' else hashlib.sha256((HERE/'dist/river.html').read_bytes()).hexdigest()
    if digest != expected:
        raise ValueError('Rebuild D24' + version + ' first')
    print(version, 'unmodified', digest, file=sys.stderr)
    read = buildsx.read
    key = "animwar.shuangxi.d24." + {'R':'tps.','R65':'r6.','R6':'r68.'}[version]
    isolated = "animwar.shuangxi.d24.qr68." + version + ".'+window.frameElement.dataset.scene+'."

    def review(name):
        value = read(name)
        def sub(before, after, count=1):
            nonlocal value
            assert value.count(before) == count, (name, before)
            value = value.replace(before, after)
        if name in ('sx-play.js', 'sx-input.js') and key in value:
            sub("'" + key, "'" + isolated, value.count(key))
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
    page = buildsx.candidate(bank=True).replace('双溪河的第一夜 · 晒谷院', '归途 · 双溪河两岸 | D2.4-R')
    assert 'animwar.shuangxi.d24.tps.' not in page and 'animwar.shuangxi.d24.r6.' not in page and 'animwar.shuangxi.d24.r68.' not in page
    assert page.count(isolated) == normal.count(key) >= 1
    return page.encode()

def encode(payload):
    return base64.b64encode(payload).decode('ascii')

def build():
    check_space()
    pages = {}
    for version in ('R','R65','R6'):
        with tempfile.TemporaryDirectory(prefix='qr6-ab-',dir=WORK) as work:
            if version=='R65':
                import runpy
                runpy.run_path(str(ROOT/'D24R6/make.py'))['overlay'](Path(work))
            else:
                overlay(Path(work),version=='R6')
            data = subprocess.check_output([sys.executable, '-I', '-B', '-X', 'utf8', __file__, work, version])
            pages[version] = encode(gzip.compress(data, compresslevel=7, mtime=0))
    layout = (REVIEW/'index.html').read_text(encoding='utf8')
    field = (ROOT/'D24W/review/field.jpg').read_bytes()
    def digest(name):
        return hashlib.sha256((HERE/'dist'/name).read_bytes()).hexdigest()
    for v,name in (('R65','compare.html'), ('R','classic.html')):
        packed = {'R':pages[v], 'R6':pages['R6']}
        text = layout.replace('@FIELD@',encode(field)).replace('/*PACKED*/',json.dumps(packed,separators=(',',':')))
        text = text.replace('@OLD@', 'R6.5' if v=='R65' else 'R')
        (HERE/'dist'/name).write_bytes(text.encode())
        print(name, digest(name))
    cfg={'hash':digest('river.html'),'compare':digest('compare.html'),'classic':digest('classic.html'),
         'previous':PREVIOUS_SHA,'baseline':A_SHA}
    (HERE/'build.json').write_bytes((json.dumps(cfg,indent=2)+'\n').encode())

if __name__ == '__main__':
    if len(sys.argv)==1:
        build()
    else:
        sys.stdout.buffer.write(instrument(Path(sys.argv[1]),sys.argv[2]))
