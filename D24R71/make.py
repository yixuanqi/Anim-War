"""Build the garrison from fresh source layers. Never write in a previous release."""
from pathlib import Path
import argparse
import hashlib
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = ROOT / '.m9-work'
PREVIOUS_SHA = '6fe08a5c1f584a311ffad22e5fb79589dea84e3874bab92451f4e27ed3bbca0e'
A_SHA = '9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe'


def overlay(dst, candidate=True):
    for base in [ROOT / 'D24TPS', ROOT / 'D24W', ROOT / 'D24R'] + ([ROOT / 'D24R68', ROOT / 'D24R69', HERE] if candidate else []):
        for name in ('game', 'motion'):
            if (base / name).is_dir():
                shutil.copytree(base / name, dst / name, dirs_exist_ok=True)
    shutil.copy2(ROOT / 'D24TPS/make.py', dst)
    if candidate:
        for name in ('sx-play.js', 'r6-settings.js','sx-view.js'):
            src = dst / 'game' / name
            text = src.read_text(encoding='utf8').replace('animwar.shuangxi.d24.r6.', 'animwar.shuangxi.d24.r71.').replace("sxVersion='D2.4-R6'", "sxVersion='D2.4-R7.1'")
            src.write_bytes(text.encode('utf8'))
        preview = dst / 'game/buildsx.py'
        preview.write_bytes(preview.read_bytes().replace(b'animwar.shuangxi.d24.tps.', b'animwar.shuangxi.d24.r71.'))
        duty = dst / 'game/sx-duty.js'
        duty.write_bytes(b'\n'.join((dst / 'game' / name).read_bytes()
                                   for name in ('platoon71.js','camp7.js','camp-art7.js','sx-duty.js')))
        settings = dst / 'game/r6-settings.js'
        if settings.exists():
            inputs = dst / 'game/sx-input.js'
            inputs.write_bytes(settings.read_bytes() + b'\n' + inputs.read_bytes())
        html = dst / 'game/play.html'
        title = '<title>归途 · 回家的路 P3.5.3</title>'
        src = html.read_text(encoding='utf8')
        if src.count(title) != 1:
            raise ValueError('Unexpected game title source')
        html.write_bytes(src.replace(title, '<title>归途 · 双溪河两岸 | D2.4-R7.1</title>').encode())


def check_space():
    if hashlib.sha256((ROOT / 'D24R69/dist/river.html').read_bytes()).hexdigest() != PREVIOUS_SHA:
        raise ValueError('D24R69 hash mismatch')
    WORK.mkdir(exist_ok=True)
    for drive, gb in ((HERE, 5), (Path(tempfile.gettempdir()), 3)):
        if shutil.disk_usage(drive).free < gb * 1024 ** 3:
            raise OSError('Low disk space ' + str(drive))
    if hashlib.sha256((ROOT / 'D24R/dist/river.html').read_bytes()).hexdigest() != A_SHA:
        raise ValueError('D24R hash mismatch')


def destination(trial):
    if trial and not trial.isalnum():
        raise ValueError('Invalid trial label')
    return WORK / ('r71-' + trial) if trial else HERE


def build(baseline=False, trial=''):
    target = destination(trial)
    check_space()
    with tempfile.TemporaryDirectory(prefix='r7-plain-', dir=WORK) as work:
        dst = Path(work)
        overlay(dst, candidate=not baseline)
        subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', 'make.py'], cwd=dst, check=True)
        page = dst / 'dist/river.html'
        data = page.read_bytes()
        if baseline:
            if data != (ROOT / 'D24R/dist/river.html').read_bytes():
                raise ValueError('Empty overlay is not byte-identical to A')
            print('A baseline reproduced byte for byte')
        else:
            if b'animwar.shuangxi.d24.r6.' in data or b'animwar.shuangxi.d24.tps.' in data or b'animwar.shuangxi.d24.r71.' not in data:
                raise ValueError('R7 storage migration missing')
            (target / 'dist').mkdir(parents=True, exist_ok=True)
            page.replace(target / 'dist/river.html')
            import json
            manifest = {'hash':hashlib.sha256(data).hexdigest(), 'baseline':PREVIOUS_SHA}
            (target/'build.json').write_bytes((json.dumps(manifest,indent=2)+'\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', action='store_true', help='rebuild and compare frozen A, no dist write')
    parser.add_argument('--trial', default='')
    opts = parser.parse_args()
    build(opts.baseline, opts.trial)
