"""Build the ordinary QA target, leaving the historical games untouched."""
from pathlib import Path
import hashlib, shutil, subprocess, sys, tempfile

here=Path(__file__).resolve().parent
root=here.parent

def overlay(dst, candidate=True):
    for base in [root/'D24TPS',root/'D24W']+([here] if candidate else []):
        for name in ('game','motion'):
            if (base/name).is_dir():
                shutil.copytree(base/name,dst/name,dirs_exist_ok=True)
    shutil.copy2(root/'D24TPS/make.py',dst)

if __name__=='__main__':
    tmp=root/'.m9-work'
    tmp.mkdir(exist_ok=True)
    dist=here/'dist'
    dist.mkdir(exist_ok=True)
    for path,gb in ((root,5),(Path(tempfile.gettempdir()),3)):
        if shutil.disk_usage(path).free < gb*1024**3:
            raise OSError('Low disk space '+str(path))
    with tempfile.TemporaryDirectory(prefix='qr-build-',dir=tmp) as work:
        dst=Path(work)
        overlay(dst)
        subprocess.run([sys.executable,'-B','-X','utf8','make.py'],cwd=dst,check=True,stdout=subprocess.DEVNULL)
        shutil.copy2(dst/'dist/river.html',dist)
        print(hashlib.sha256((dist/'river.html').read_bytes()).hexdigest())
