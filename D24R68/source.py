"""Package and rebuild the four source layers in an isolated directory."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import tempfile
import zipfile

here = Path(__file__).resolve().parent
root = here.parent
archive = here / 'dist/AnimWar-R6.8-source.zip'
cfg = json.loads((here/'build.json').read_text(encoding='utf-8'))
def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

files = [root/'D24W/review/field.jpg',root/'D24TPS/make.py', root/'D24R/dist/river.html',root/'D24R6/dist/river.html',root/'D24R6/make.py']
files += [here/name for name in ('build.json','make.py','compare.py','source.py','README.md','dist/river.html','dist/compare.html','dist/classic.html')]
files.extend(here/'review'/n for n in ['index.html','switch.js','README.md'])
for layer in ('D24TPS','D24W','D24R','D24R6','D24R68'):
    for sub in ('game','motion'):
        for item in sorted((root/layer/sub).rglob('*')):
            if item.is_file() and item.suffix not in {'.pyc','.pyo'} and '__pycache__' not in item.parts:
                assert not item.is_symlink() and item.resolve().is_relative_to(root/layer)
                files.append(item)
with tempfile.TemporaryDirectory(prefix='r6-source-',dir=root/'.m9-work') as tmp:
    tmp = Path(tmp)
    bundle = tmp/'source.zip'
    with zipfile.ZipFile(bundle,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as out:
        for item in files:
            out.write(item,item.relative_to(root).as_posix())
        out.writestr('SHA256SUMS.txt',''.join(digest(p)+'  '+p.relative_to(root).as_posix()+'\n' for p in files))
    with zipfile.ZipFile(bundle) as test:
        test.extractall(tmp)
    for cmd in (['make.py','--baseline'],['make.py'],['compare.py']):
        subprocess.run([sys.executable,'-I','-B','-X','utf8',*cmd],cwd=tmp/'D24R68',check=True)
    assert digest(tmp/'D24R68/dist/river.html')==cfg['hash']
    assert digest(tmp/'D24R68/dist/compare.html')==cfg['compare']
    assert digest(tmp/'D24R68/dist/classic.html')==cfg['classic']
    if archive.exists():
        raise FileExistsError(archive)
    bundle.rename(archive)
    print(len(files),archive,digest(archive))
